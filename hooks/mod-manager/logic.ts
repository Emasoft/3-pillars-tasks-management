// The three text helpers the ported mods share: printable, oneLine and fitLabel, with their comments, taken unchanged
// from the source mod's logic module (port card TRDD-SODNXZNY). The folder keeps the source's name, so the modules that
// import these helpers stay byte-identical to their source; nothing else of that mod is in this plugin.

/**
 * Each control character (C0, DEL, C1), each format character, each lone surrogate and each line or paragraph separator as
 * "?", so text from outside the pane (the list, the catalogs, claude's own error lines, a mod's notice) never moves the
 * terminal's cursor or colours, never reorders the text drawn beside it, and never hides text from the person that the
 * model still reads. The format characters (\p{Cf}) hold the bidirectional controls (U+061C, U+200E, U+200F, U+202A to
 * U+202E, U+2066 to U+2069), the zero-width characters (U+200B to U+200D, U+2060, U+FEFF) and the tag characters (U+E0001
 * to U+E007F), which can carry instructions the person does not see (orchestrator ruling on the review of d623b53). A '?',
 * not removal, so tampering stays visible; an emoji joined with U+200D shows as its parts with a '?' between them, an
 * accepted cost. So, mid-word, does a soft hyphen (U+00AD) and a zero-width non-joiner (U+200C, inside ordinary Persian
 * and Indic words), and a subdivision flag's tag sequence shows as '?' after its base flag: accepted costs too (orchestrator
 * on 181daee). The regex names the classes, so no invisible character sits in the source.
 */
export const printable = (text: string): string => text.replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu, '?')

/**
 * Text from outside shown on one line: every run of white space one space, every other control or direction mark a '?'
 * (printable), at most `max` code points, the last an ellipsis when cut. The cut counts code points, so a character
 * outside the BMP is kept whole or left out, never split into a lone surrogate. A mod's notice and a pause's reason are
 * shown through it (review of d623b53: a pause reason read from outside was shown whole).
 */
export function oneLine(raw: string, max: number): string {
  const line = printable(raw.replace(/\s+/g, ' ').trim())
  const points = Array.from(line)
  return points.length > max ? `${points.slice(0, max - 1).join('')}…` : line
}

/**
 * A label cut to `room` columns, the last one an ellipsis, so a narrow surface never draws past its column. The room is
 * counted in UTF-16 units, as before: a character outside the BMP is two units, which is also the two columns an emoji
 * takes. The cut falls between code points, so such a character is kept whole or left out, never split into a lone
 * surrogate (review of 3354881: counting code points let an emoji label run past its room).
 */
export function fitLabel(label: string, room: number): string {
  if (label.length <= room) return label
  if (room < 2) return ''
  let kept = ''
  for (const point of label) {
    if (kept.length + point.length > room - 1) break
    kept += point
  }
  return `${kept}…`
}
