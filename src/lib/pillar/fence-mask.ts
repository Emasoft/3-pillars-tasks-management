/**
 * true for every line inside a fenced code block, the fence lines included (CommonMark: up to 3 spaces of
 * indent, 3+ backticks or tildes; the closing fence uses the same character, at least as long, and carries
 * nothing else). WHY (TRDD-H4MWHRP0 follow-up): a PRRD that quotes the anatomy in a fence carries
 * `## GOLDEN` headings and `---` lines that are text, and `add` must not treat them as its section's
 * heading or end. Moved here from cli.ts (TRDD-GJDICB30) so the TRDD store can share it without importing the CLI.
 */
export function fencedLineMask(lines: readonly string[]): boolean[] {
  return scanFences(lines).mask
}

/**
 * The same mask for finding a SECTION of a card: a fence that is never closed covers its opening line only (TRDD-JEMBX02E). It runs to the
 * end of the text, so it hid the Approval log below it: each move added a second log, and `edit` could rewrite the first.
 */
export function sectionFenceMask(lines: readonly string[]): boolean[] {
  const { mask, openAt } = scanFences(lines)
  return openAt < 0 ? mask : mask.fill(false, openAt + 1)
}

/** The mask, and the line of the fence that is still open at the end, or -1. */
function scanFences(lines: readonly string[]): { mask: boolean[]; openAt: number } {
  const mask: boolean[] = []
  let open: { ch: string; len: number; at: number } | null = null
  for (const l of lines) {
    const m = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(l)
    if (open === null) {
      if (m && !(m[1][0] === '`' && m[2].includes('`'))) open = { ch: m[1][0], len: m[1].length, at: mask.length }
      mask.push(open !== null)
      continue
    }
    mask.push(true)
    if (m && m[1][0] === open.ch && m[1].length >= open.len && m[2].trim() === '') open = null
  }
  return { mask, openAt: open === null ? -1 : open.at }
}
