/**
 * The options object EVERY `matter()` call in this repo must pass, and the reason is
 * memory, not parsing.
 *
 * THE DEFECT. gray-matter keeps a MODULE-LEVEL cache keyed by the full file text and
 * stores the parsed file including its `orig`:
 *
 *     const cached = matter.cache[file.content]
 *     if (!options) {
 *       if (cached) { ...return it... }
 *       // only cache if there are no options passed.
 *       matter.cache[file.content] = file
 *     }
 *                                     — gray-matter 4.0.3, index.js:35-47
 *
 * Nothing ever evicts it. So every markdown file the process parses is retained for the
 * life of that process, and memory tracks TOTAL BYTES EVER PARSED no matter how little
 * the caller keeps. In a CLI that is a bounded cost; in the long-lived AI Maestro server
 * it is an unbounded leak, because the corpora it parses are unbounded — every skill in
 * every marketplace it browses, every element of every plugin it converts.
 *
 * THE FIX. gray-matter skips the cache whenever ANY options object is passed (its own
 * comment: caching with options would mean caching option values too, negating the
 * benefit), and `defaults()` is `Object.assign({}, options)` — so `{}` is behaviourally
 * identical to passing nothing. Passing an options object changes no YAML parsing; it only
 * declines to leak (the engine overrides of TRDD-COME41V8 below are a separate lock).
 *
 * MEASURED, on the pillar corpus reader where it was found (TRDD-BQC8NQSW). Retaining
 * nothing but the frontmatter of 20 000 documents cost 456 MB with 10 KB bodies and
 * 104 MB with 1 KB bodies — IDENTICAL frontmatter, 4.4x the memory, because the cache
 * held the bodies. With this constant the retained heap is 35 MB on both. End to end, a
 * lint over 100 000 documents went from an OOM crash at 4.45 GB to a clean run at
 * 2.43 GB.
 *
 * DO NOT call `matter()` anywhere else in this repo, and do not "simplify" the options
 * object away: `parseFrontmatter` (typed) and `parseFrontmatterUntyped` (show --json) below are the ONLY parse functions, and an options-less
 * call reopens the leak. tests/frontmatter-parse-contract.test.mjs pins the bypass (matter.cache stays empty after both
 * parses; a control call without options proves it would fill), so a one-character edit fails a test, not a server.
 */
import matter from 'gray-matter'
// js-yaml is gray-matter's own YAML parser (the same 3.15.2 in the lock), loaded here ONLY for the untyped read below.
// If @types/js-yaml ever arrives (a direct or transitive install), the directive below becomes UNUSED, tsc reports it, and the typecheck baseline count moves.
// @ts-expect-error js-yaml 3.15.2 ships no .d.ts; the two members used are typed on the next line, nothing else is.
import yamlUntyped from 'js-yaml'
const yaml = yamlUntyped as { safeLoad(text: string, opts: { schema: unknown }): unknown; FAILSAFE_SCHEMA: unknown }

/**
 * TRDD-COME41V8 — frontmatter must never EXECUTE code.
 *
 * gray-matter reads the text after the opening `---` as the frontmatter LANGUAGE and picks
 * an engine by it; its built-in `javascript` engine (alias `js`) runs the block through
 * `eval`. So a card, PRRD or spec opening with `---js`, `--- js`, `---javascript` or a
 * UTF-8 BOM then `---js` ran arbitrary code inside trddgrep board/show/lint/next, prrdgrep
 * and specgrep — measured with a marker-printing probe. `---coffee` resolves through the
 * same engine table (unregistered by default; a registered one would run).
 *
 * LOCK 1 (the fix): the opening fence must be exactly `---` after stripping a leading BOM
 * and trailing spaces/tabs/CR. Anything after the dashes is refused BEFORE gray-matter
 * runs, as an Error naming the path and the language; `readDocument` turns it into
 * `parseError`, so the file is reported, never silently dropped and never evaluated.
 * Measured before the change: 0 of 1824 card, PRRD and spec files across this repo,
 * ai-maestro and the janitor use a language fence. A line-1 `----` (four or more dashes)
 * is deliberately NOT refused: gray-matter does not treat it as a fence at all (no
 * frontmatter, no engine), so refusing it would add an error for no safety gain.
 *
 * LOCK 2 (if lock 1 is ever loosened): the executable engines are overridden with
 * functions that throw. `defaults()` merges `opts.engines` OVER the built-ins, and
 * `engine.js` resolves `js`/`javascript` to `javascript` and `coffee`/`coffeescript`/`cson`
 * to `coffee`, so all five names are covered. Passing an options object at all is also
 * what keeps the module-level cache above off.
 */
const refuseEngine = (language: string) => (): never => {
  throw new Error(`frontmatter engine "${language}" is disabled: frontmatter must never execute code (TRDD-COME41V8)`)
}
const MATTER_OPTIONS = {
  engines: {
    javascript: refuseEngine('javascript'),
    js: refuseEngine('js'),
    coffee: refuseEngine('coffee'),
    coffeescript: refuseEngine('coffeescript'),
    cson: refuseEngine('cson'),
  },
}

/**
 * The start of every language-fence refusal message. `isFenceRefusal` keys on it, so the pillar readers can tell a
 * refused fence (never serve that file) from an ordinary YAML error (TRDD-7UVVT1Q8).
 */
export const FENCE_REFUSAL = 'frontmatter fence names a language'

/** Was this parse error the language-fence refusal of `refuseLanguageFence`? */
export function isFenceRefusal(message: string | undefined): boolean {
  return typeof message === 'string' && message.startsWith(FENCE_REFUSAL)
}

// Control (\p{Cc}) AND format (\p{Cf}) characters are stripped from everything a refusal echoes (TRDD-7UVVT1Q8): the
// message reaches terminals and JSON consumers, where a raw ESC or BEL is interpreted instead of printed and a bidi
// override such as U+202E reorders the text a human reads.
const UNPRINTABLE = /[\p{Cc}\p{Cf}]/gu

/**
 * LOCK 1 of TRDD-COME41V8, shared by BOTH parses below so the typed and the untyped read can never disagree on which
 * files they refuse. Throws when the opening fence names a language. Exported for the pillar write verbs, which run it
 * on the first line of the document before and after the write (TRDD-7UVVT1Q8 S2).
 */
export function refuseLanguageFence(raw: string, filePath: string): void {
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  if (!text.startsWith('---') || text.charAt(3) === '-') return
  const eol = text.search(/\r?\n/)
  const rest = text.slice(3, eol < 0 ? undefined : eol).replace(/[ \t\r]+$/, '')
  if (rest === '') return
  // Language FIRST, path last: `trddgrep lint` clips a grouped message at 150 chars, and a long absolute path in front
  // would clip the language away. The path stays in the message because `show <id> --json` prints only the id plus
  // this text. The strip runs BEFORE the trim, so a stripped character cannot leave a trailing space behind.
  const language = rest.replace(UNPRINTABLE, '').trim()
  throw new Error(`${FENCE_REFUSAL} (${language}); only a bare --- is allowed — ${filePath.replace(UNPRINTABLE, '')}`)
}

/** True when a `title: <title>` line is read back as that same string. A title such as `123`, `true` or a date is read as
 *  another type, and a quote, a bracket, `@` or ` #` changes or breaks it (TRDD-BIARK6KN, TRDD-Z3M0IOWY). */
export function titleSurvivesHeader(title: string): boolean {
  try {
    return parseFrontmatter(`---\ntitle: ${title}\n---\n`, 'title').data.title === title
  } catch {
    return false
  }
}
/** The text to write after `title: `. `fix` takes the title from the heading and cannot refuse it, so one that would not be read
 *  back as the same string is quoted (TRDD-18WEQYQ4). */
export function headerTitle(title: string): string {
  return titleSurvivesHeader(title) ? title : JSON.stringify(title)
}
const isFenceLine = (line: string | undefined): boolean => line !== undefined && line.replace(/^\uFEFF/, '').trimEnd() === '---'

/**
 * The index of the `---` line that opens the header of a card when that is not the first line, or -1 (TRDD-8X7OY75N).
 *
 * Something stands above the header: a blank line, or the marker of a merge. The parser then finds NO header and reads the card as having
 * no field at all, which every guard took for a healthy card with nothing to protect. Only a block that names a card (`trdd-id:`) counts,
 * and only before the first heading and outside a code fence, so an example in the text of a card is not taken for its header.
 */
export function displacedHeader(lines: readonly string[]): number {
  if (isFenceLine(lines[0])) return -1
  const at = lines.findIndex((l) => isFenceLine(l) || /^#{1,6}\s/.test(l) || /^ {0,3}(?:`{3,}|~{3,})/.test(l))
  if (at < 0 || !isFenceLine(lines[at])) return -1
  const rest = lines.slice(at + 1)
  const end = rest.findIndex((l) => l.startsWith('---'))
  return rest.slice(0, end < 0 ? undefined : end).some((l) => /^["']?trdd-id["']?\s*:/.test(l)) ? at : -1
}

export const DISPLACED_REFUSAL = 'the header does not start on line 1'
function refuseDisplacedHeader(raw: string): void {
  const at = displacedHeader(raw.split('\n'))
  if (at > 0) throw new Error(`${DISPLACED_REFUSAL} but on line ${at + 1}: take away what stands above it`)
}

/** The ONE typed frontmatter parse function. Throws on a language fence and on a non-mapping top level; the caller reports it. */
export function parseFrontmatter(raw: string, filePath: string): { data: Record<string, unknown>; content: string } {
  refuseLanguageFence(raw, filePath)
  refuseDisplacedHeader(raw)
  const parsed = matter(raw, MATTER_OPTIONS)
  // TRDD-7UVVT1Q8 S10: a top level that is a bare scalar or a list used to pass through cast as a Record (measured:
  // `---\nfoo\n---` gave data "foo", `---\n- a\n---` gave ["a"]), so every field read off it was undefined with no
  // error. Refused exactly like the untyped parse, so the two reads never disagree on which files they accept.
  const data: unknown = parsed.data
  if (data !== undefined && data !== null && (typeof data !== 'object' || Array.isArray(data))) {
    throw new Error(`frontmatter is not a mapping — ${filePath.replace(UNPRINTABLE, '')}`)
  }
  return { data: (data ?? {}) as Record<string, unknown>, content: parsed.content ?? '' }
}


/**
 * The frontmatter UNTYPED, for `show <id> --json` (TRDD-7UVVT1Q8, TRDD-E5TV4T47). The FROZEN result shape:
 *   - a scalar is the string it decodes to: `priority: 1` is "1", a date-shaped value stays its text, a quoted value
 *     arrives with its quotes DECODED (`"abc:123  x"` is the string abc:123  x), a block scalar keeps YAML block
 *     semantics (`|` keeps its line breaks and the final one);
 *   - a sequence is an array, a mapping an object, at any depth; comments are dropped;
 *   - the null forms, MEASURED on js-yaml 3.15.2: a bare `key:` (no value at all) is null, the ONE non-string scalar;
 *     `key: ~` is the string "~" and `key: null` the string "null" (FAILSAFE resolves no null tag);
 *   - a `__proto__:` key stays an own key of the result; the prototype is untouched (measured). ubs:ignore — comment text, nothing is assigned
 *
 * WHY js-yaml FAILSAFE_SCHEMA: it resolves only str, seq and map, so nothing is typed into a number, boolean, Date or
 * null. `safeLoad`, NEVER `load`: in js-yaml 3 `load` uses DEFAULT_FULL_SCHEMA, whose `!!js/function` tag is a
 * code-execution path; under FAILSAFE every such tag is an error.
 *
 * WHY through gray-matter: the block parsed is gray-matter's OWN slice (only its yaml engine is swapped), so this read and
 * `parseFrontmatter` agree on where the frontmatter starts and ends (BOM, CRLF, a trailing-space fence, a missing
 * closing fence, an empty block), and both run the SAME language-fence refusal first. Both go through js-yaml 3.15.2,
 * so a block the typed parse rejects (a duplicate key, a tab indent) this one rejects too. The reverse does NOT hold,
 * MEASURED on 3.15.2: FAILSAFE rejects an explicit tag the typed schema accepts (`!!int 1`, `!!timestamp 2026-01-01`,
 * `!!binary aGk=` all throw "unknown tag" here, typed they give 1, a Date, a Buffer), and it keeps `<<` as a literal
 * key (`<<: {a: 1}` is {"<<": {a: "1"}} here, merged into {a: 1} typed). Measured 2026-11-04: no `!!` and no `<<` key
 * in any frontmatter of this repo, ai-maestro or the janitor design/ corpora (0 of 1823 frontmatter blocks).
 * A top level that is not a mapping (a bare scalar or list) is thrown with the path — never flattened into `{}`.
 */
export function parseFrontmatterUntyped(raw: string, filePath: string): Record<string, unknown> {
  refuseLanguageFence(raw, filePath)
  refuseDisplacedHeader(raw)
  const data: unknown = matter(raw, UNTYPED_OPTIONS).data
  if (data === undefined || data === null) return {}
  if (typeof data !== 'object' || Array.isArray(data)) throw new Error(`frontmatter is not a mapping — ${filePath.replace(UNPRINTABLE, '')}`)
  return data as Record<string, unknown>
}
// The executable engines stay refused (LOCK 2); only the yaml engine changes. An options object also keeps the cache off.
const UNTYPED_OPTIONS = {
  // `as object`: gray-matter's types want an object back; a non-mapping result is caught by the caller above.
  engines: { ...MATTER_OPTIONS.engines, yaml: (block: string) => yaml.safeLoad(block, { schema: yaml.FAILSAFE_SCHEMA }) as object },
}

/**
 * Does this text parse as YAML by itself? A syntax question only, for the header guard (TRDD-BIARK6KN): the value is thrown away, so the
 * FAILSAFE schema, which types nothing and runs nothing, is enough.
 */
export function yamlFragmentParses(text: string): boolean {
  try {
    yaml.safeLoad(text, { schema: yaml.FAILSAFE_SCHEMA })
    return true
  } catch {
    return false
  }
}
