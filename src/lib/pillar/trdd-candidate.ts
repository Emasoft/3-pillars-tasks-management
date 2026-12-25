/**
 * TRDD-I8UC56GZ — the ONE predicate every TRDD write path judges a card by.
 *
 * `pillarPreWriteCheck` early-returned a no-op for per-document pillars, and TRDD is
 * the only per-document pillar — so `trddgrep edit` had the lock and the CAS staleness
 * guard and NO field validation at all: it wrote `column: banana` and exited 0. PRRD and
 * SPEC, both per-line, had a real gate the whole time.
 *
 * ONE predicate, three callers (the `edit` gate, `trddgrep new`, `trddgrep move`), for
 * the reason this repo has already been bitten by: a lint and a fixer keyed on drifted
 * predicates repaired a defect they never reported. Two validators over one document is
 * the same bug wearing a different hat.
 *
 * SCOPE — what belongs here and what does not. Only what ONE card's frontmatter plus its
 * ZONE can decide. Anything needing the corpus (id uniqueness, npt/eht back-links, the
 * derived-TRDD depth invariant) stays in `lib/trdd-doctor.ts`, which walks it. A gate
 * that had to load the corpus would put an O(N) walk inside the write lock.
 */
import { VALID_COLUMNS, AUTHORITY_RANK, isPipelineStateValue, expectedZone, TRDD_STATUSES, statusForZone, bodyClaimVerdict, decisionBlockerViolation, blockedWithoutBlockerViolation, DEFINITIVE_COLUMNS, isDefinitiveCard } from '../trdd-vocabulary'
import { isUnknownFieldRefusal, unknownFieldRefusal, unknownFields } from '../trdd-fields'
import { bodyStateClaimLines, parseBodyStateClaimLine } from '../trdd-body'
import { TRDD_ZONES, type TrddZone } from './kinds'
import { toolCommand } from './self-name'

/**
 * The ONE refusal every write verb gives an archived card (TRDD-MQE5D28T D8, owner ruling
 * 2026-09-24: archived cards "are like corpses: you cannot change them anymore … photographed
 * forever in the state it was when it was archived"). Keyed on the ZONE only, never on the
 * column: a finished card not yet archived keeps IND rule 12's carve-outs (`updated:`,
 * `superseded-by:`, the Approval log — D5), and an archived card has none at all. The
 * archiving transition's own closing write is not a verb that calls this.
 */
export function archivedWriteRefusal(zone: string | null | undefined, what: string): string | null {
  return zone === 'archived'
    ? `refusing ${what}: the card is in design/archived/ — archived cards are immutable, definitive history (TRDD-MQE5D28T D8); nothing may change one, not even \`updated:\` or the Approval log`
    : null
}


/**
 * The ONE refusal for a verb write to a finished card that is not archived yet (issue 62, TRDD-XTWFDBEX), shared by `set`, `edit`,
 * `append` and `check-box`; each caller keeps its own exception. WHY: a finished card is frozen after the transition that made it
 * terminal, and these verbs wrote it anyway. `move` and `fix` do not call this: closing, reopening and mechanical repair stay allowed.
 * `zone` is null when the file sits in no zone folder: the column alone then decides.
 */
export function finishedWriteRefusal(column: string, zone: TrddZone | null, what: string, fromBody = false): string | null {
  const finished = zone === null ? DEFINITIVE_COLUMNS.has(column) : isDefinitiveCard(column, zone)
  if (!finished) return null
  // A card with no column in its header is frozen by a finished `column:` line elsewhere in the file: say so, not "column: X" as if the header held it.
  const where = fromBody ? `the header has no column, and a finished \`column: ${column}\` line sits elsewhere in the file` : `column: ${column}`
  return `refusing ${what}: the card is finished (${where}) — new work needs a new card (or reopen this one with \`${toolCommand('trddgrep')} move <id> <column>\`)`
}


/** A raw header value without its trailing # comment and surrounding quotes. */
export function bareValue(raw: string): string {
  return raw.replace(/\s+#.*$/, '').trim().replace(/^(["'])(.*)\1$/, '$2')
}

/** Does this first line open a frontmatter header? The reader strips a byte order mark, so it is stripped here too. Shared by the edit
 * gate and the set/append/check-box verbs, so they agree on which card has no opening fence (issue 62 review, finding 4). */
export function opensHeader(firstLine: string | undefined): boolean {
  return firstLine?.replace(/^\uFEFF/, '').trimEnd() === '---'
}

/**
 * The finished values among ALL column: lines of the text. The judge of a card whose header cannot be delimited or parsed: the `edit`
 * gate, the unparsed-card messages and the set/append/check-box verbs (a card with a damaged opening fence) use it, so they cannot
 * disagree on which broken card is finished. The whole text is scanned, never a guessed header region: a stray --- above
 * `column: complete` must not hide the finished column. The price is a fail-closed false freeze of an open broken card whose body
 * shows `column: complete` in an example; that card is repaired by hand.
 * WHY THE SPELLINGS (issue 62 review, finding 3): no YAML parser reads a broken header, so every spelling a hand edit or YAML gives a
 * column key is matched: indented, a quoted key, a space before the colon, the value on the next line (empty or a block indicator), a
 * leading YAML tag or anchor (`!!str`, `&a`), a trailing # comment and a quote on either end on its own (an unterminated quote must not
 * hide a finished column). Each of these let a finished card take a body edit.
 */
export function finishedColumnsIn(text: string, zone: TrddZone | null): string[] {
  const lines = text.split(/\r\n|\r|\n/)
  const columnLine = /^\s*["']?column["']?\s*:(.*)$/
  const clean = (raw: string) => bareValue(raw.replace(/^\s*([!&]\S*(\s+|$))+/, '')).replace(/^["']|["']$/g, '').trim()
  const values: string[] = []
  lines.forEach((l, i) => {
    const m = columnLine.exec(l)
    if (!m) return
    const value = clean(m[1] ?? '')
    // The value may stand on a later line, after blank or comment lines (review): the next content line is read.
    const later = lines.slice(i + 1).find((n) => n.trim() !== '' && !n.trim().startsWith('#'))
    values.push(value === '' || /^[|>][-+0-9]*$/.test(value) ? clean(later ?? '') : value)
  })
  return values.filter((v) => finishedWriteRefusal(v, zone, '') !== null)
}


/**
 * The closing line above which `edit` may repair the broken header of a finished card, or -1: no later line starts with ---, or a
 * `# ` line stands before it (with the real closing --- lost, a later one in the body would make body text count as header). The
 * `edit` gate and the repair messages both use it, so a message never offers what the gate is sure to refuse.
 */
export function repairableHeaderEnd(lines: readonly string[]): number {
  const end = lines.findIndex((l, i) => i > 0 && l.startsWith('---'))
  return end > 0 && !lines.slice(1, end).some((l) => l.startsWith('# ')) ? end : -1
}

/**
 * May `edit` repair the broken header of this FINISHED card? No on an archived card, on one whose line 1 does not open the header (removing
 * the junk line changes the line count), and where no closing line may be repaired above. One test for every refusal message
 * (TRDD-IGH43G4R). The caller has already found the header broken: a header that parses gets no repair from the edit gate.
 */
export function finishedRepairable(text: string, zone: TrddZone | null): boolean {
  return zone !== 'archived' && opensHeader(text.split(/\r\n|\r|\n/)[0] ?? '') && repairableHeaderEnd(text.split('\n')) > 0
}


/**
 * The refusal of an `edit` that does not repair the broken header of a finished card. Its own function, because the step before the gate,
 * which stamps `updated:`, has to give this reason too: it advised --no-bump, and the gate then refused that as well (TRDD-GJDICB30).
 * A card whose line 1 does not open the header cannot be repaired by a one-line edit (removing the junk line changes the line count), so
 * its message offers only a hand repair (issue 62 review).
 */
export function finishedBrokenEditRefusal(firstLine: string | undefined, column: string): string {
  const refused = `refusing the edit: the card is finished (column: ${column}) and its`
  return opensHeader(firstLine)
    ? `${refused} header does not parse or is not closed. A single broken header line above an intact closing --- may be repairable with edit (same line count, same closing line, a finished column, a real updated: stamp, no "# " line in the header); otherwise repair the file by hand.`
    : `${refused} line 1 does not open the header (---): repair the file by hand.`
}

/** A card is found by its id, in every reference to it, so no write changes it. */
export const TRDD_ID_REFUSAL = 'refusing the write: trdd-id is written once, when the card is created'

/**
 * The ONE refusal for a write that would change a card's frontmatter `column:` outside `move`, shared by `set` and `edit`.
 * WHY (golden rule 82, TRDD-QY8C91GH): `set` refused `column` but `edit --at-line N --expect "column: x" --replace "column: dev"`
 * wrote it, skipping every move gate (npt gate, completion gate, zone `git mv`). One message, so the two verbs cannot drift.
 */
export function columnSetRefusal(): string {
  return `refusing to set \`column:\` directly — a column change is half of a transition, and writing it without the zone \`git mv\` is how a card ends terminal in the OPEN zone. Use \`${toolCommand('trddgrep')} move <id> <column>\``
}


/**
 * IND rule 12's ONE narrow exception to the terminal freeze, expressed as a check.
 *
 * The rule: "a FALSELY, MACHINE-VERIFIABLY contradicting body line MAY be removed". Two of
 * the rule's own clauses narrow it, and this check implements both:
 *  - "MACHINE-VERIFIABLY" — the tool must be able to PROVE the contradiction, not accept a
 *    human's word for it. The proof is `bodyClaimVerdict`: the claim's leading clause and the
 *    card's `column:` are both drawn from one vocabulary, so "not-started beside `column:
 *    complete`" is arithmetic. A claim that names no known position, or that merely disagrees
 *    in wording, proves nothing.
 *  - "a … body line" — the exception is about ONE LINE, and that line must BE the claim. An
 *    edit that touches any other line is a body edit, and the freeze covers it.
 *
 * The exception is REMOVAL OR CORRECTION of that one line — the rule says "MAY be removed",
 * and a caller who rewrites the line to the true value is making the same fact true by the
 * same proof. Both are one line, one claim, one proof.
 *
 * WHY IT IS NOT A GENERAL UNFREEZE. The freeze protects a terminal card's ASSERTIONS: a
 * reader who saw the card at close time must find the same words later. This check does not
 * touch a word of the card's prose except a line that was demonstrably FALSE about the card's
 * own state, and it cannot be reached by any environment variable: a card's immutability is
 * not a tool-level permission.
 *
 * THE VERDICT, and why it is not a boolean. `agrees` and `unprovable` are DIFFERENT refusals
 * with DIFFERENT remedies: an agreeing claim is a redundant second copy (rule 12 does not
 * permit removing it — the freeze protects the duplicate too, and the linter reports it as a
 * WARN, not a contradiction), and an unprovable claim is a line that ADDS CONTEXT and cannot
 * be proven false (the ruling's own exclusion clause). A caller who is told only "not
 * permitted" cannot tell which question to ask next, so the refusal names which.
 */
export type ArchivedCorrectionVerdict =
  | { ok: true; claim: string; lineIndex: number }
  | { ok: false; reason: 'not-a-claim' | 'agrees' | 'unprovable'; detail: string }

/**
 * Is this edit a PERMITTED correction of a machine-verifiably false body claim?
 *
 * `prevLines` is the document BEFORE the edit, `nextLines` AFTER it, and `changedLines` the
 * 1-based line numbers the edit touched.
 *
 * The check is on the DIFF, not on the whole document: the exception is about ONE line, so
 * an edit that touches two lines is not a permitted correction whatever the second line
 * says. A one-line edit whose line is a contradicting claim IS a permitted correction.
 *
 * An edit that changes NOTHING (`prev === next`) is not a correction — it is a no-op, and
 * `replaceAtLines` already refuses to write one.
 */
export function archivedCorrectionVerdict(
  prevLines: readonly string[],
  nextLines: readonly string[],
  changedLines: readonly number[],
  column: string,
): ArchivedCorrectionVerdict {
  if (changedLines.length !== 1) {
    return {
      ok: false,
      reason: 'not-a-claim',
      detail: `the exception covers exactly ONE body line, and this edit touches ${changedLines.length} (${changedLines.join(', ')})`,
    }
  }
  const lineNo = changedLines[0]
  if (lineNo === undefined) {
    return { ok: false, reason: 'not-a-claim', detail: 'the edit names no line' }
  }
  // 1-based line number → 0-based index. The line is read from the PREVIOUS text: the claim
  // is what the card SAID, and the correction is judged against what it said, not against
  // what the edit turned it into.
  const idx = lineNo - 1
  // A CRLF card keeps a trailing \r on every line, and the claim parser's (\S.*)$ cannot pass it, so a true correction of a CRLF
  // card was refused (issue 62 review, finding 6): judged without it.
  const prevLine = prevLines[idx]?.replace(/\r$/, '')
  const nextLine = nextLines[idx]?.replace(/\r$/, '')
  if (prevLine === undefined || nextLine === undefined) {
    return { ok: false, reason: 'not-a-claim', detail: `line ${lineNo} is not in the document` }
  }
  if (prevLine === nextLine) {
    return { ok: false, reason: 'not-a-claim', detail: `line ${lineNo} is unchanged — this is a no-op, not a correction` }
  }
  const claim = parseBodyStateClaimLine(prevLine)
  // TRDD-GJDICB30 gap 2b: only a line the claim walker itself reports is a claim. A claim-shaped line inside a fenced code block, a
  // blockquote or the header is an example, not a statement of the card's state, and the correction must not rewrite it.
  if (claim !== null && !bodyStateClaimLines(prevLines.map((l) => l.replace(/\r$/, ''))).some((c) => c.index === idx)) {
    return {
      ok: false,
      reason: 'not-a-claim',
      detail: `line ${lineNo} looks like a state claim but sits inside a code fence, a quote or the header, where it is an example and not a statement of the card's state`,
    }
  }
  if (claim === null) {
    return {
      ok: false,
      reason: 'not-a-claim',
      detail: `line ${lineNo} carries no pipeline-state claim (${JSON.stringify(prevLine.slice(0, 80))}) — the exception covers a body line that falsely states the card's own state, and this line states none`,
    }
  }
  const verdict = bodyClaimVerdict(claim, column)
  if (verdict === 'agrees') {
    return {
      ok: false,
      reason: 'agrees',
      detail: `the claim "${claim}" AGREES with \`column: ${column}\` — it is a redundant second copy, not a false one, and rule 12's exception is for a contradiction`,
    }
  }
  if (verdict === 'unprovable') {
    return {
      ok: false,
      reason: 'unprovable',
      detail: `the claim "${claim}" cannot be MACHINE-VERIFIABLY proven false against \`column: ${column}\` — it names no pipeline position the vocabulary knows, so a tool cannot prove the contradiction (a human's word is not a proof)`,
    }
  }
  // AND THE REPLACEMENT IS JUDGED TOO. The rule permits the line to be REMOVED, or — the
  // same fact made true by the same proof — CORRECTED. It does not permit a frozen card's
  // line to become ARBITRARY PROSE, and a check that looked only at the OLD line would let
  // `**Status:** Not started` become `# a heading`: the false claim would be gone, and so
  // would the sentence. So the new line must be EITHER empty (a removal) or a claim that
  // AGREES with the column (a correction). Anything else is a rewrite, and the freeze covers
  // it.
  // Blanks and tabs only: trim() also takes a byte order mark, a no-break space and a line separator for nothing (TRDD-3AL1R021).
  if (!/^[ \t]*$/.test(nextLine)) {
    const nextClaim = parseBodyStateClaimLine(nextLine)
    if (nextClaim === null) {
      return {
        ok: false,
        reason: 'not-a-claim',
        detail: `the replacement is arbitrary prose (${JSON.stringify(nextLine.slice(0, 80))}) — the exception permits REMOVING the false line or CORRECTING it to a claim that agrees with \`column: ${column}\`, and nothing else`,
      }
    }
    if (bodyClaimVerdict(nextClaim, column) !== 'agrees') {
      return {
        ok: false,
        reason: 'not-a-claim',
        detail: `the replacement claims "${nextClaim}", which does not AGREE with \`column: ${column}\` — the exception permits removing the false line or correcting it to the true position, and nothing else`,
      }
    }
    // TRDD-GJDICB30 gap 2a: the corrected claim is the bare position and nothing else. bodyClaimKey reads only the clause before a dash or a
    // parenthesis, so a replacement such as 'Status: complete — and then any prose' agreed with the column and carried the prose in.
    if (!/^[A-Za-z][A-Za-z_ -]*$/.test(nextClaim) || /\s[-—–]\s/.test(nextClaim)) {
      return {
        ok: false,
        reason: 'not-a-claim',
        detail: `the replacement claims ${JSON.stringify(nextClaim.slice(0, 80))}, which carries more than the position — the corrected claim is the bare position (for example \`complete\`) and nothing else`,
      }
    }
  }
  return { ok: true, claim, lineIndex: idx }
}


/**
 * The refusal an archived card gives when an edit is NOT a permitted correction.
 *
 * TWO MESSAGES, because they answer DIFFERENT questions and a caller who cannot tell them
 * apart cannot act. The issue (#179) is that the archive guard's refusal names neither the
 * rule's exception nor what the tool would need in order to allow the change — so an
 * operator concludes the escape hatch is broken rather than that the change does not
 * qualify.
 *
 *  - `not-a-claim` — the edit touches no pipeline-state claim at all. The card is simply
 *    frozen; there is no correction in play.
 *  - `agrees` / `unprovable` — the edit DOES target a claim, and it is a correction ATTEMPT
 *    that does not qualify. The message names what the tool would need to check, and what it
 *    found instead.
 */
export function archivedEditRefusal(
  verdict: { ok: false; reason: 'not-a-claim' | 'agrees' | 'unprovable'; detail: string },
  column: string,
): string {
  const frozen = 'the card is in design/archived/ — archived cards are immutable, definitive history (TRDD-MQE5D28T D8)'
  if (verdict.reason === 'not-a-claim') {
    return (
      `refusing the edit: ${frozen}. ` +
      'The ONE exception IND rule 12 allows is removing (or correcting) a body line that FALSELY and ' +
      'MACHINE-VERIFIABLY contradicts the card\'s `column:` — and this edit does not qualify: ' +
      `${verdict.detail}. ` +
      `To be permitted it would have to touch exactly ONE body line carrying a pipeline-state claim whose ` +
      `leading clause names a pipeline position that DIFFERS from \`column: ${column}\`, and replace it ` +
      'either with nothing (a removal) or with a claim that AGREES with that column.'
    )
  }
  return (
    `refusing the edit: ${frozen}, with ONE exception: a body line that FALSELY and MACHINE-VERIFIABLY ` +
    `contradicts \`column: ${column}\` may be removed or corrected. This edit targets a pipeline-state ` +
    `claim, but it does not qualify: ${verdict.detail}. ` +
    'The check the tool performs is mechanical: the claim\'s leading clause must name a pipeline position ' +
    'the TRDD vocabulary KNOWS (the ratified column set, or the v1 `status:` map), and that position must ' +
    'DIFFER from the card\'s `column:`. A claim that merely disagrees in wording, adds context, or names an ' +
    'action rather than a pipeline position cannot be proven false by a machine, so it is not removable.'
  )
}

/**
 * Identity fields (#168): set once at creation — or filled when missing, a repair — and never
 * changed afterwards. Authorization reads `created-by` to decide who owns and who authored a
 * card, so a generic field write that could rewrite it would let any writer make itself the
 * author. This stops honest mistakes through the tools; it is not a security boundary against a
 * writer that edits the file directly (that needs the server-side record tracked with #168).
 */
export const WRITE_ONCE_FIELDS = ['created-by', 'created'] as const

/**
 * The approval record (`approval-judge`, `approval-datetime`) and the mandate (`mandate`,
 * `mandated-by`) are written ONLY by the code paths that make those decisions — `createTrdd` at
 * mint, `promoteTrdd` at approval — never by a generic field write, where they would be a forged
 * approval the D4 watchdog then trusts. `verdict-token` and `approval-token` are record-only too: no verb of this plugin
 * writes them (TRDD-CEZSHEZI, TRDD-06G43RK2), and a hand-written id would be forged proof, so the tools refuse it. `mandate-token` is
 * minted by the create route (TRDD-ADYYHLIC) for the same reason.
 * `pre-block-column` and `pre-fail-column` are record-only too: a rewritten record lets a card skip columns.
 */
export const RECORD_ONLY_FIELDS = ['approval-judge', 'approval-datetime', 'mandate', 'mandated-by', 'verdict-token', 'approval-token', 'mandate-token', 'pre-block-column', 'pre-fail-column'] as const

/** The column a restore record names, or '' when it names none. The exception columns are not lifecycle columns, so a
 *  record naming one (earlier releases wrote them) is no record (TRDD-FMHX7E2W, TRDD-EVZ9QXF2). One function, so move and lint agree. */
export function restorableColumn(value: unknown): string {
  const column = String(value ?? '').trim()
  return ['blocked', 'failed', 'superseded', 'cancelled'].includes(column) ? '' : column
}

/**
 * One function words the refusal for a record-only field, and both write paths use it: `trddgrep set`
 * (via `protectedFieldViolations`) and the API's `editTrdd` (via `validateTrddFieldEdits`). It lives here, beside the
 * list, so the two gates cannot drift apart again in wording or in which fields they cover (TRDD-2G1AR7BB). The two
 * column fields name the move verb instead of the create/approve paths.
 */
export function recordOnlyRefusal(field: string): string {
  if (field === 'pre-block-column' || field === 'pre-fail-column') {
    return `${field}: is written only by the move verb, never by a generic field write`
  }
  return `${field}: is written only by the create/approve code paths, never by a generic field write`
}

export interface FieldWriteOpts {
  /**
   * #168 SEAM — the future owner-approved identity-migration verb (legacy session labels and
   * logins → the identity grammar) passes true to rewrite a legacy `created-by`. It is the ONLY
   * exemption from write-once, it never exempts `created` or a record-only field, and nothing
   * passes it today.
   */
  identityMigration?: boolean
}

/** Changes a generic write may not make to the identity and approval-record fields. */
export function protectedFieldViolations(
  prev: Record<string, string> | null,
  next: Record<string, string> | null,
  opts: FieldWriteOpts = {},
): string[] {
  const before = prev ?? {}
  const after = next ?? {}
  const bad: string[] = []
  for (const field of WRITE_ONCE_FIELDS) {
    const was = before[field] ?? ''
    if (!was || (after[field] ?? '') === was) continue
    if (field === 'created-by' && opts.identityMigration) continue
    bad.push(`${field}: is write-once — it was ${JSON.stringify(was)} and may not be changed or removed`)
  }
  for (const field of RECORD_ONLY_FIELDS) {
    if ((after[field] ?? '') !== (before[field] ?? '')) {
      bad.push(recordOnlyRefusal(field))
    }
  }
  return bad
}

/** ISO 8601 with a LOCAL offset — never bare, never `Z` (TRDD-ZRRDCQ52). */
export const ISO_OFFSET_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/
const ID_RE = /^[A-Z0-9]{8}$/

/**
 * The scalar frontmatter of a candidate document, from its LINES.
 *
 * Deliberately not a YAML parse: the gate runs inside the write lock on bytes that have
 * not landed, and every field it judges is a scalar on its own line (the grep-first
 * frontmatter rule is what makes that true). A flow list (`npt: [A, B]`) comes back as
 * its raw text, which is all this predicate needs — nothing here reads inside one.
 *
 * Returns null when the text carries no frontmatter block at all; the caller decides
 * whether that is a violation (it is, for a TRDD) or simply out of scope.
 */
export function candidateFrontmatter(lines: readonly string[]): Record<string, string> | null {
  // A replacement that carries a newline arrives as ONE element but lands as several file lines, so a closing `---` hidden
  // in such an element was never seen. Split every element first: the gate judges the lines the file will actually hold.
  const rows = lines.flatMap((l) => l.split('\n'))
  if ((rows[0] ?? '').trim() !== '---') return null
  const fm: Record<string, string> = {}
  for (let i = 1; i < rows.length; i++) {
    // WHY the CR strip (TRDD-BIARK6KN): `.` does not match a CR, so on a card with CR LF line ends no line matched below and every rule
    // judged an empty header.
    const line = (rows[i] ?? '').replace(/\r$/, '')
    if (line.trim() === '---') return fm
    const m = line.match(/^([A-Za-z][A-Za-z0-9_-]*):\s?(.*)$/)
    if (m) fm[m[1]] = m[2].trim()
  }
  // An UNCLOSED block is not an empty one. Returning the fields harvested so far would
  // let a truncated write pass a gate that never saw the rest of the document.
  return null
}

/**
 * Every violation this card's own frontmatter carries, as human sentences.
 *
 * `zone` is the zone the file WOULD sit in after the write — for `edit` that is where it
 * already is, which is exactly how a `column:` change to a terminal value gets caught
 * before it becomes the ZONE-MISMATCH this session shipped once already.
 */
export function validateTrddCandidate(
  fm: Record<string, string> | null,
  zone: TrddZone,
): string[] {
  if (fm === null) return ['no frontmatter block — a TRDD without frontmatter is invisible to every board query']
  const bad: string[] = []
  const has = (k: string) => typeof fm[k] === 'string' && fm[k] !== ''

  // One sentence per field, so a header that holds one already does not hide a second one that a write adds (3P-FLD-100).
  for (const name of unknownFields(Object.keys(fm))) {
    bad.push(unknownFieldRefusal(name))
  }

  const column = fm['column'] ?? ''
  if (!column) {
    bad.push('no `column:` — the board has no state to place this card in')
  } else if (!VALID_COLUMNS.includes(column)) {
    bad.push(
      `column ${JSON.stringify(column)} is not one of the ratified values ` +
        `(${VALID_COLUMNS.join(' ')})`,
    )
  } else {
    const want = expectedZone(column, fm)
    if (want && want !== zone) {
      bad.push(
        `column '${column}' belongs in design/${want}/ but this file is in design/${zone}/ — ` +
          'move it with `trddgrep move`, which does the column edit and the `git mv` as one operation',
      )
    }
  }

  // `status:` is a REAL field (the specs carry `status: normative`) — what it may never
  // hold is a pipeline value, which lives in `column:`. Keyed on the VALUE, never the
  // field name: keying on the name is what made `trdd:fix` delete a legitimate field.
  if (has('status') && isPipelineStateValue(fm['status'])) {
    bad.push(
      `status: may not hold the pipeline value ${JSON.stringify(fm['status'])} — ` +
        "pipeline state lives in a TRDD's column:, never in status:",
    )
  } else if (has('status')) {
    // The life stage (owner ruling 2026-09-24: "status. enforced to the 3 values"), judged with
    // the linter's own two rules (STATUS-INVALID, STATUS-ZONE-MISMATCH) so a write can no longer
    // land the ERROR the linter then reports. "belongs in design/" is the phrase the per-document
    // gate filters when the zone is unknown, exactly as it filters the column rule's.
    const status = fm['status']
    if (!(TRDD_STATUSES as readonly string[]).includes(status)) {
      bad.push(`status ${JSON.stringify(status)} is not a life stage (${TRDD_STATUSES.join(' ')})`)
    } else if (status !== statusForZone(zone)) {
      const home = TRDD_ZONES.find((z) => statusForZone(z) === status)
      bad.push(`status '${status}' belongs in design/${home}/ but this file is in design/${zone}/`)
    }
  }

  if (has('trdd-id') && !ID_RE.test(fm['trdd-id'])) {
    bad.push(
      `trdd-id ${JSON.stringify(fm['trdd-id'])} is not 8-char UPPERCASE base36 — uppercase is ` +
        'load-bearing: macOS and Windows filenames are case-insensitive, so a lowercase id can fold onto an existing one',
    )
  }

  if (has('title') && fm['title'].includes(':')) {
    bad.push('title contains a colon — it breaks grep-first flow-style frontmatter parsing')
  }

  for (const field of ['created', 'updated', 'approval-datetime']) {
    if (has(field) && !ISO_OFFSET_RE.test(fm[field])) {
      bad.push(
        `${field}: ${JSON.stringify(fm[field])} is not ISO 8601 with a local offset ` +
          '(YYYY-MM-DDTHH:MM:SS±HHMM) — a bare or `Z` stamp sorts the board wrong',
      )
    }
  }

  // A MALFORMED `decision:` blocker is refused here — the ONE predicate the `set` verb
  // and the `edit` gate both call, so the same ref cannot be written by one verb and
  // refused by the other (TRDD-YNZO5DX4). The violation is the shared
  // `decisionBlockerViolation`, so the two gates cannot drift.
  if (has('blocked-by')) {
    const decisionViolation = decisionBlockerViolation('blocked-by', fm['blocked-by'])
    if (decisionViolation) bad.push(decisionViolation)
  }

  // `column: blocked` with an EMPTY `blocked-by:` is refused here, NOT gated on `has()`
  // (an emptied field reads as ""), because `set <id> blocked-by ""` on a blocked card is
  // the write that produced it (TRDD-KHR08EBL). `introducedViolations` diffs this, so an
  // unrelated edit to a card already in that state still passes.
  {
    const blockedViolation = blockedWithoutBlockerViolation(column, fm['blocked-by'] ?? '')
    if (blockedViolation) bad.push(blockedViolation)
  }

  if (has('min-approval-requirement') && !Object.hasOwn(AUTHORITY_RANK, fm['min-approval-requirement'])) {
    bad.push(
      `min-approval-requirement ${JSON.stringify(fm['min-approval-requirement'])} is not a ` +
        `governance title (${Object.keys(AUTHORITY_RANK).join(' ')})`,
    )
  }

  return bad
}

/**
 * What this edit would ADD — never what the card already carried.
 *
 * A gate that judged the candidate absolutely would refuse an unrelated one-line edit to
 * any card with a pre-existing defect, which is how a write gate gets routed around
 * (and it would make `trddgrep fix` unable to repair the very cards that need it). The
 * contract is narrower and enforceable: an edit may not INTRODUCE a violation.
 */
export function introducedViolations(
  prev: Record<string, string> | null,
  next: Record<string, string> | null,
  zone: TrddZone,
  opts: FieldWriteOpts = {},
): string[] {
  const before = new Set(validateTrddCandidate(prev, zone))
  return [
    // A header that could not be read before (`prev` null) hides which fields it held already, so its repair is not refused for one of
    // them; lint names it once the header reads.
    ...validateTrddCandidate(next, zone).filter((v) => !before.has(v) && !(prev === null && isUnknownFieldRefusal(v))),
    ...protectedFieldViolations(prev, next, opts),
  ]
}
