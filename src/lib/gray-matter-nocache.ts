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
 * object away: `parseFrontmatter` below is the ONE parse function, and an options-less
 * call reopens the leak. No test pins the cache bypass today, so a one-character edit
 * would leak unnoticed until a long-running server ran out of heap.
 */
import matter from 'gray-matter'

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

/** The ONE frontmatter parse function. Throws on a language fence; the caller reports it. */
export function parseFrontmatter(raw: string, filePath: string): { data: Record<string, unknown>; content: string } {
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw
  if (text.startsWith('---') && text.charAt(3) !== '-') {
    const eol = text.search(/\r?\n/)
    const rest = text.slice(3, eol < 0 ? undefined : eol).replace(/[ \t\r]+$/, '')
    if (rest !== '') {
      // Language FIRST, path last: `trddgrep lint` clips a grouped message at 150 chars, and a long
      // absolute path in front would clip the language away. The path stays in the message because
      // `show <id> --json` prints only the id plus this text.
      // Control characters (\p{Cc}) are stripped from the echoed language BEFORE the trim (TRDD-7UVVT1Q8): the message reaches
      // terminals and JSON consumers, and a raw ESC or BEL in it would be interpreted there instead of printed.
      const language = rest.replace(/\p{Cc}/gu, '').trim()
      throw new Error(`frontmatter fence names a language (${language}); only a bare --- is allowed — ${filePath}`)
    }
  }
  const parsed = matter(raw, MATTER_OPTIONS)
  return { data: (parsed.data ?? {}) as Record<string, unknown>, content: parsed.content ?? '' }
}
