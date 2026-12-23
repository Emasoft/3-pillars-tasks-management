/**
 * true for every line inside a fenced code block, the fence lines included (CommonMark: up to 3 spaces of
 * indent, 3+ backticks or tildes; the closing fence uses the same character, at least as long, and carries
 * nothing else). WHY (TRDD-H4MWHRP0 follow-up): a PRRD that quotes the anatomy in a fence carries
 * `## GOLDEN` headings and `---` lines that are text, and `add` must not treat them as its section's
 * heading or end. Moved here from cli.ts (TRDD-GJDICB30) so the TRDD store can share it without importing the CLI.
 */
export function fencedLineMask(lines: readonly string[]): boolean[] {
  const mask: boolean[] = []
  let open: { ch: string; len: number } | null = null
  for (const l of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l)
    if (open === null) {
      if (m && !(m[1][0] === '`' && m[2].includes('`'))) open = { ch: m[1][0], len: m[1].length }
      mask.push(open !== null)
      continue
    }
    mask.push(true)
    if (m && m[1][0] === open.ch && m[1].length >= open.len && m[2].trim() === '') open = null
  }
  return mask
}
