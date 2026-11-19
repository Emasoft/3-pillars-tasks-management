/**
 * The `highest-rule-number:` frontmatter line of a PRRD (TRDD-RY9I7EKB): the highest rule number ever declared in it.
 *
 * WHY it exists. `prrdgrep add` used max(declared)+1, so deleting the highest rule handed its number out again, against the
 * rule that a number is never reused. The record keeps the high-water mark inside the PRRD itself (not in git, not in a sidecar
 * file), so `add` (reads it), `edit` (raises it in the same locked write that removes a declaration), the pre-write guard (refuses
 * to lower or drop it) and `init --upgrade` (creates it) all read it through THESE two functions and cannot disagree on the grammar.
 *
 * WHY no import of GuardedEditError: edit-guard.ts imports this file, so importing the guard here would be a cycle. A malformed
 * record throws NumberRecordError instead, and each caller maps it (to GuardedEditError, to a guard violation, or to "kept").
 */

/** The frontmatter key, with its colon, as written in the file. */
export const HIGHEST_RULE_NUMBER_KEY = 'highest-rule-number:'

/** The record line exists but its value is not a non-negative integer. Never guessed around: the caller decides how to refuse. */
export class NumberRecordError extends Error {}

/** A document is split on \n only, so every line of a CRLF PRRD keeps its \r; a fence or key line may carry one. */
const withoutCr = (l: string): string => (l.endsWith('\r') ? l.slice(0, -1) : l)

/**
 * Index of the closing frontmatter fence, or -1. Line 0 must be a fence (`---` or `---\r`) and the FIRST later fence line closes it.
 * WHY `---\r` counts: rejecting it called a valid CRLF PRRD "frontmatter-less", which is false.
 */
export function frontmatterClose(lines: readonly string[]): number {
  if (withoutCr(lines[0] ?? '') !== '---') return -1
  return lines.findIndex((l, i) => i > 0 && withoutCr(l) === '---')
}

/**
 * The record line and its value, or null when there is no frontmatter or no such line inside it (a trailing \r is ignored).
 * Throws NumberRecordError when the line is there but its value is not `^\d+$` after the colon and spaces: a number we cannot read
 * must never be replaced by a guess, because a guess that is too low reuses a rule number.
 */
export function readNumberRecord(lines: readonly string[]): { index: number; value: number } | null {
  const close = frontmatterClose(lines)
  if (close < 0) return null
  for (let i = 1; i < close; i++) {
    const line = withoutCr(lines[i])
    if (!line.startsWith(HIGHEST_RULE_NUMBER_KEY)) continue
    const raw = line.slice(HIGHEST_RULE_NUMBER_KEY.length).replace(/^ +/, '')
    const value = Number(raw)
    if (!/^\d+$/.test(raw) || !Number.isSafeInteger(value)) {
      throw new NumberRecordError(
        `line ${i + 1} of the PRRD reads ${JSON.stringify(line)}: ${HIGHEST_RULE_NUMBER_KEY.slice(0, -1)} must be a non-negative integer. ` +
          `Fix that line first — nothing was changed`,
      )
    }
    return { index: i, value }
  }
  return null
}
