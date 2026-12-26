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
import path from 'node:path'
import matter from 'gray-matter'
// With its file ending, on purpose: tests/frontmatter-parse-contract.test.mjs loads this file with plain Node, which adds none.
import { TRDD_FIELDS, UNDECIDED_FIELDS } from './trdd-fields.ts'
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
/** The start of the refusal of a header whose line ends are bare CR (TRDD-UF83H9QG). It stands where a fence stands, so it counts as one. */
export const CR_REFUSAL = 'the header has bare CR line ends'

/** Was this parse error the language-fence refusal of `refuseLanguageFence`? */
export function isFenceRefusal(message: string | undefined): boolean {
  return typeof message === 'string' && (message.startsWith(FENCE_REFUSAL) || message.startsWith(CR_REFUSAL))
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
  // TRDD-UF83H9QG: a CR with no LF after it ends no line for the reader of a header, so the whole header read as the language
  // of the fence and was quoted run together. Only the first line that holds text is quoted, at most 40 characters of it.
  if (rest.includes('\r')) {
    const first = rest.split('\r').map((line) => line.replace(UNPRINTABLE, '').trim()).find(Boolean) ?? ''
    throw new Error(`${CR_REFUSAL}; write them as LF (its first line of text: ${Array.from(first).slice(0, 40).join('')}) — ${filePath.replace(UNPRINTABLE, '')}`)
  }
  // Language FIRST, path last: `trddgrep lint` clips a grouped message at 150 chars, and a long absolute path in front
  // would clip the language away. The path stays in the message because `show <id> --json` prints only the id plus
  // this text. The strip runs BEFORE the trim, so a stripped character cannot leave a trailing space behind.
  const language = rest.replace(UNPRINTABLE, '').trim()
  throw new Error(`${FENCE_REFUSAL} (${language}); only a bare --- is allowed — ${filePath.replace(UNPRINTABLE, '')}`)
}

/**
 * A parse error without the file at its end, for a message that names the file itself (TRDD-FPKNRX44). Two refusals carry the
 * file, because `show <id> --json` prints only the id and the text; every other printer would name it twice.
 */
export function withoutFile(message: string, filePath: string): string {
  const end = ` — ${filePath.replace(UNPRINTABLE, '')}`
  return message.endsWith(end) ? message.slice(0, -end.length) : message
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

/** A line that only the header of a card holds, in any spelling of the key: every field of the spec, and the older names of the approval record. */
const CARD_LINE = new RegExp(`^["']?(?:${[...TRDD_FIELDS, ...UNDECIDED_FIELDS].join('|')}|approval-[a-z-]+)["']?\\s*:`)
/** Where the text of a card starts: a heading or a code block. */
const TEXT_START = /^(?:#{1,6}\s| {0,3}(?:`{3}|~{3}))/

/** A `---` line that closes a header which opens on `lines[0]` above other fields of the card, or -1 (R1 of the review of TRDD-BIARK6KN). */
function strayClosing(lines: readonly string[]): number {
  const close = lines.findIndex((l, i) => i > 0 && l.startsWith('---'))
  if (close < 0 || !isFenceLine(lines[close])) return -1
  const text = lines.findIndex((l, i) => i > close && TEXT_START.test(l))
  const below = lines.slice(close + 1, text < 0 ? undefined : text)
  // The LAST such line: with two strays only a harmless field may stand between them.
  const next = below.map(isFenceLine).lastIndexOf(true)
  return next >= 0 && below.slice(0, next).some((l) => CARD_LINE.test(l)) ? close : -1
}

/** The line that opens the header of a card when that is not the first line, or 0 (TRDD-8X7OY75N). */
function linesAbove(lines: readonly string[], filePath: string): number {
  if (isFenceLine(lines[0])) return 0
  const name = path.basename(filePath).toLowerCase()
  const text = lines.findIndex((l) => TEXT_START.test(l))
  const at = lines.findIndex((l, i) => {
    if (!isFenceLine(l)) return false
    const block = lines.slice(i + 1)
    const end = block.findIndex((x) => x.startsWith('---'))
    const rows = end < 0 ? block : block.slice(0, end)
    // The id in the file name tells the header of this card from an example, whatever stands above it.
    const id = rows.map((r) => /^["']?trdd-id["']?\s*:\s*["']?([A-Za-z0-9]{8})/.exec(r)?.[1].toLowerCase()).find((x) => x !== undefined)
    if (id !== undefined && name.includes(`-${id}`)) return true
    // Above the first heading and outside a code block, any line of a card will do.
    if (text >= 0 && i > text) return false
    // And only a line above the text: below the closing line of a header that lost its opening one, a sentence such as `status: ...` made
    // that closing line look like the opening one, and the advice was to take the real header away (TRDD-NG8SIGQ6).
    const start = rows.findIndex((r) => TEXT_START.test(r))
    const fields = start < 0 ? rows : rows.slice(0, start)
    return id !== undefined || (name.startsWith('trdd-') && (fields.some((r) => CARD_LINE.test(r)) || strayClosing(lines.slice(i)) >= 0))
  })
  return Math.max(at, 0)
}

/**
 * The first field of a header that no line opens, or -1 (TRDD-NG8SIGQ6): the card does not start with a `---`, `linesAbove` found none further
 * down that opens its header, and above the first heading or code block stands a line that only a header holds.
 */
function unopenedAt(lines: readonly string[]): number {
  const field = lines.findIndex((l) => CARD_LINE.test(l))
  const text = lines.findIndex((l) => TEXT_START.test(l))
  return text < 0 || field < text ? field : -1
}

/** The line that a header lost, or null when it has both. */
export type LostLine = 'opening' | 'closing' | null

/**
 * The WHOLE header of a card, also when something damaged it: `lines` starts at its opening line, and each `---` that closed it above other
 * fields of the card is a blank line there. `above` counts the lines that stood above it, `stray` is the first such `---` (an index in the
 * given lines), or -1. `lost` names the line that is missing. `opening`: fields stand on top with nothing that opens them; `lines` then starts
 * with a `---` that the document does not hold, so `above` can be -1. `closing`: none is left; or the text of the card (a blank line, then a
 * heading) starts above the first one, which is then a rule in the text; or a stray one stands above fields that nothing closes. A healthy
 * document comes back as it is.
 *
 * WHY: with a line above the header the reader finds no field at all, and with a stray `---` only those above it. Every guard then took the
 * card for a healthy one with nothing to protect, and its author, column and approval could be rewritten. With the closing line lost, a rule
 * in the text closed the header: headings are comments to YAML, so a line of the text could become a field or a record of an approval. Without
 * the opening line the card had no header at all, and nothing in it was protected until a person put the line back.
 */
export function mendHeader(document: readonly string[], filePath: string): { above: number; stray: number; lost: LostLine; lines: string[] } {
  const above = linesAbove(document, filePath)
  const lines = document.slice(above)
  let stray = -1
  let lost: LostLine = null
  const isCard = /^TRDD-/i.test(path.basename(filePath))
  const field = isCard && !isFenceLine(lines[0]) ? unopenedAt(lines) : -1
  if (field >= 0) return { above: field - 1, stray, lost: 'opening', lines: ['---', ...lines.slice(field)] }
  if (isCard && isFenceLine(lines[0])) {
    for (let at = strayClosing(lines); at > 0; at = strayClosing(lines)) {
      if (stray < 0) stray = above + at
      lines[at] = ''
    }
    const close = lines.findIndex((l, i) => i > 0 && l.startsWith('---'))
    if (close < 0 || lines.slice(0, close).some((l, i) => i > 0 && lines[i - 1].trim() === '' && /^#{1,6}\s/.test(l))) lost = 'closing'
    const text = lines.findIndex((l, i) => i > close && TEXT_START.test(l))
    if (close > 0 && isFenceLine(lines[close]) && lines.slice(close + 1, text < 0 ? undefined : text).some((l) => CARD_LINE.test(l))) {
      if (stray < 0) stray = above + close
      lines[close] = ''
      lost = 'closing'
    }
  }
  return { above, stray, lost, lines }
}

export const DISPLACED_REFUSAL = 'the header does not start on line 1'
export const STRAY_REFUSAL = 'the header is closed above some of its fields'
export const LOST_REFUSAL = 'the header has no closing --- right below its last field'
export const UNOPENED_REFUSAL = 'the header has no opening --- right above its first field'
const CARD_LINE_IN = new RegExp(CARD_LINE.source, 'm')
function refuseDamagedHeader(raw: string, filePath: string): void {
  // Nearly every header is on line 1 with one closing line: no need to split the text for those.
  const bare = raw.replace(/^\uFEFF/, '')
  const closed = /^---[ \t\r]*\n(?:(?!---)[^]*?\n)?---/.exec(bare)
  // A blank line with a heading right below it, inside the header, is where the text of the card starts.
  if (closed && !/\n[^\S\n]*\n#{1,6}\s/.test(closed[0])) {
    const below = bare.slice(closed[0].length)
    const text = below.search(/^(?:#{1,6}\s| {0,3}(?:`{3}|~{3}))/m)
    const between = (text < 0 ? below : below.slice(0, text)).replace(/^[^\n]*/, '')
    if (!/^---[ \t\r]*$/m.test(between) && !CARD_LINE_IN.test(between)) return
  }
  const { above, stray, lost, lines } = mendHeader(raw.split('\n'), filePath)
  if (lost === 'opening') throw new Error(`${UNOPENED_REFUSAL}: line ${above + 2} looks like a field`)
  if (above > 0) throw new Error(`${DISPLACED_REFUSAL} but on line ${above + 1}: take away what stands above it`)
  // Before the stray line: with the closing line lost, that one can be a rule in the text.
  if (lost) throw new Error(LOST_REFUSAL)
  if (stray > 0) {
    // The two readings cannot be told apart: a stray line in the header, or a line of the text that looks like a field, with a rule below it.
    const field = lines.findIndex((l, i) => i > stray - above && CARD_LINE.test(l))
    throw new Error(`${STRAY_REFUSAL}: line ${stray + 1} is a --- and line ${above + field + 1} below it looks like a field`)
  }
}

/** The ONE typed frontmatter parse function. Throws on a language fence and on a non-mapping top level; the caller reports it. */
export function parseFrontmatter(raw: string, filePath: string): { data: Record<string, unknown>; content: string } {
  refuseLanguageFence(raw, filePath)
  refuseDamagedHeader(raw, filePath)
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
  refuseDamagedHeader(raw, filePath)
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
