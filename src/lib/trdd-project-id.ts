import fs from 'fs'
import path from 'path'

/**
 * The PROJECT-ID source: the PRRD's own frontmatter. The ai-maestro overlay
 * (rules/aimaestro/aimaestro-trdd-approval.md, "Scope discriminators") makes
 * `project-id:` the field that binds a `scope: project` card to a project board,
 * and nothing on the mint path wrote it — so every card this function minted was
 * unbindable (TRDD-8D9ZYZX9).
 *
 * Returns the id, or a REASON why not. Never throws and never refuses the mint:
 * trddgrep is installed globally and serves repos with no PRRD at all, so a
 * fail-fast here would be a fleet-wide regression.
 *
 * Why the shapes are this strict, rather than `(\S+)`: a loose capture SUCCEEDS
 * SILENTLY with a WRONG value, which is strictly worse than the absence it
 * replaces — a missing field is detectable, a wrong one binds every future card
 * to a board that does not exist. `project-id: "ai maestro"` would yield `"ai`,
 * a list `[a, b]` would yield `[a,`, and `foo:bar` would write a second colon
 * into a grep-first frontmatter line. So an unparseable value is reported as
 * unparseable, which is a more useful message than "absent" anyway.
 */
export function readProjectId(designDir: string): { id: string } | { why: string } {
  const prrd = path.join(designDir, 'requirements', 'PRRD.md')
  let text: string
  try {
    text = fs.readFileSync(prrd, 'utf8')
  } catch {
    return { why: `no project-id: ${prrd} is unreadable or absent` }
  }
  // A UTF-8 BOM is invisible and would make the fence test below fail, minting
  // every card unbound against a PRRD that plainly carries the field.
  // Spelled by CODE POINT, never as a literal U+FEFF in this source. The reason that
  // holds on its own: an invisible character in source is UNREVIEWABLE — a reader
  // cannot see what this matches. (A whitespace-normalising pass deleting it from
  // both here and the fixture at once is a further risk, but a HYPOTHETICAL one: no
  // formatter in this repo has been shown to do it, so it is not the justification.)
  // The loop handles a doubled BOM (a file prefixed twice by tooling), which a single
  // strip would half-leave — pinned by the DOUBLED-BOM test, not decorative.
  const bom = String.fromCharCode(0xfeff)
  while (text.startsWith(bom)) text = text.slice(bom.length)
  // The fence must be `---` ALONE on its line. `indexOf('\n---')` also matches a
  // `----------` table border or an em-dash-led continuation INSIDE frontmatter,
  // truncating the search window and losing a field that is really there.
  const open = /^---[ \t]*\r?\n/.exec(text)
  // NOT a fixed slice(4): the opening fence is 4 chars only for a bare LF `---\n`.
  // `---\r\n` and `--- \n` are both legal and both shift every later index by one,
  // which would cut the first frontmatter line in half.
  if (!open) return { why: `no project-id: ${prrd} has no frontmatter` }
  const body = text.slice(open[0].length)
  const close = /^---[ \t]*$/m.exec(body)
  if (!close) return { why: `no project-id: ${prrd} frontmatter is unterminated` }
  const fm = body.slice(0, close.index)
  const all = [...fm.matchAll(/^project-id:[ \t]*(.*)$/gm)]
  if (all.length === 0) return { why: `no project-id: ${prrd} carries no project-id field` }
  // DUPLICATE KEY: refuse rather than pick one. A regex takes the FIRST; YAML
  // parsers disagree with each other (strict YAML 1.2 calls it an error, js-yaml
  // throws, permissive readers take the LAST), so any choice here binds cards on a
  // guess about which reader the author had in mind — and both values are
  // well-formed, so the value guard below cannot catch it. Same principle as the
  // unparseable branch: when the source is ambiguous, do not capture.
  if (all.length > 1) {
    return { why: `no project-id: ${prrd} carries ${all.length} project-id lines — ambiguous, so none is used` }
  }
  const raw = all[0][1].replace(/[ \t]+#.*$/, '').trim()
  // The same guard the frontmatter-injection review put on `author`/`assignee`: a
  // value with a colon or a control char breaks the grep-first `key: value` line.
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(raw)) {
    return { why: `no project-id: ${prrd} has project-id but its value is unparseable (${JSON.stringify(raw.slice(0, 40))})` }
  }
  return { id: raw }
}
