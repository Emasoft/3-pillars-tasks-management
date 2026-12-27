/**
 * TRDD-2R34M8FA — validate-before-write gate for the PRRD and SPEC corpora.
 *
 * The TRDD pillar has had this since the 158-card column-corruption incident. PRRD and SPEC had
 * NOTHING: `prrdgrep edit` happily wrote a malformed rule id, a duplicate number
 * across tiers, or a version regression — and because nothing lints those corpora
 * either (that half is TRDD-BL0W6LGY), a bad write was not merely undetected, it
 * was UNDETECTABLE. This gate refuses the write before it lands.
 *
 * It runs as `replaceAtLines`' `preWriteCheck`, INSIDE the document lock, on the
 * exact lines the write would persist — so what it validates is what lands, with
 * no read-outside-the-lock TOCTOU.
 *
 * ONE GRAMMAR SOURCE. "Is this line a declaration?" is answered by the kind's OWN
 * `source.declarationRe` from `lib/pillar/kinds.ts` — never by a second regex that
 * would drift (the linter/fixer-drift lesson). The guard adds only what the kinds
 * file does not carry: the near-miss shapes (a line that still LOOKS like a
 * declaration but no longer parses — the edit that makes a rule silently vanish),
 * and the id-part splitters for the checks below.
 *
 * WHAT IS DELIBERATELY ALLOWED: rewriting a declaration line into something that
 * does not resemble a declaration at all (plain prose, a blank). That is the
 * mechanical shape of a deliberate removal, and removal authority is a GOVERNANCE
 * question (MANAGER/USER per the PRRD rules), not a grammar one — this gate owns
 * grammar. The near-miss refusal draws the line between "typo'd the id" and
 * "meant to remove", which is the only line a machine can draw honestly.
 */
import fs from 'fs'
import path from 'path'
import type { PillarKind } from './kinds'
import { walkDocuments, walkRecords, type PillarRecord } from './store'
import { NPT_GATED_COLUMNS, addsUnsafeText, isPipelineStateValue } from '../trdd-vocabulary'
import { prrdTierOfHeading, TRDD_ZONES, type TrddZone } from './kinds'
import { blockedByWriteRefusal, dependsOnEditRefusal } from '../trdd-dependencies'
import { unknownFieldRefusal, unknownFields } from '../trdd-fields'
import { fencedLineMask, sectionFenceMask } from './fence-mask'
import { toolCommand } from './self-name'
import { archivedCorrectionVerdict, archivedEditRefusal, bareValue, candidateFrontmatter, columnSetRefusal, finishedColumnsIn, finishedWriteRefusal, introducedViolations, ISO_OFFSET_RE, opensHeader, repairableHeaderEnd, validateTrddCandidate } from './trdd-candidate'
import { mendHeader, parseFrontmatter, titleSurvivesHeader } from '../gray-matter-nocache'
import { updatedValueRefusal } from '../trdd-edit-guard'
import { futureCreatedViolation, metaViolations, stampViolations, stripMeta } from './prrd-meta'
import { highestDeclaredNumber, NumberRecordError, readNumberRecord } from './prrd-number-record'
import { fieldDiffers, headerFields, headerWriteRefusal, respelledKeyLine } from './trdd-header-guard'

/** What `replaceAtLines` and `insertLines` hand the veto: the aligned line views, then the whole document before and after. */
type EditCtx = {
  prevLines: readonly string[]
  nextLines: readonly string[]
  changedLines: readonly number[]
}
type WholeDoc = { prevText: string; nextText: string }

/** A refused pillar edit — the CLIs print it as `BLOCKED <tool>: …` and exit 2. */
export class GuardedEditError extends Error {
  readonly errorClass: 'RULE' | 'STALE'
  constructor(message: string, errorClass: 'RULE' | 'STALE' = 'RULE') {
    super(message)
    this.name = 'GuardedEditError'
    this.errorClass = errorClass
  }
}

/** `G7.4` → { letter, number, version }. Null when the id is not letter+number.version. */
function prrdParts(id: string): { letter: string; number: number; version: number } | null {
  const m = /^([GS])(\d+)\.(\d+)$/.exec(id)
  if (!m) return null
  return { letter: m[1], number: Number(m[2]), version: Number(m[3]) }
}

/** A bullet opening with a bold token — the shape that INTENDS to declare a PRRD rule. */
const PRRD_LOOSE_RE = /^\s*-\s+\*\*\S/
/** A line opening with a short backtick token — the shape that INTENDS to declare a clause. */
const SPEC_LOOSE_RE = /^`[^`]{1,32}`/

/**
 * The STATIC near-miss shapes, for the lint (which has no `prev` line to compare
 * against): narrower than the guard's prev-aware LOOSE shapes on purpose, because a
 * corpus legitimately holds bold-token bullets and backtick tokens that never meant
 * to declare anything (`- **Note** — …`, `` `yarn build` ``). What discriminates a
 * botched declaration from ordinary prose is a DIGIT inside the token — every rule
 * and clause id carries one, and `- **Note**` / `` `yarn build` `` carry none.
 */
const PRRD_NEAR_MISS_STATIC_RE = /^\s*-\s+\*\*[^*\n]*\d[^*\n]*\*\*/
const SPEC_NEAR_MISS_STATIC_RE = /^`[A-Za-z0-9]{1,6}-[^`\n]*\d[^`\n]*`/

/** 1-based line index of the frontmatter block's interior, or null when there is none. */
function frontmatterEnd(lines: readonly string[]): number | null {
  // WHY (TRDD-YTMZIMXM): the callers split on newline only, so a CRLF file fence reads as dashes plus a carriage return. The
  // fence is compared without that one trailing carriage return, or every status: check of a CRLF spec is silently skipped.
  const fence = (l: string | undefined) => (l?.endsWith('\r') ? l.slice(0, -1) : l)
  // TRDD-KYEO4W2C: a byte order mark stands before the opening fence, and hid it: the status: of such a spec was checked by nothing.
  if (fence(lines[0]?.replace(/^\uFEFF/, '')) !== '---') return null
  for (let i = 1; i < lines.length; i++) {
    if (fence(lines[i]) === '---') return i + 1 // 1-based line number of the closing fence
  }
  return null
}

/** Builds "does this line declare, and what id" for a per-line kind — the ONE grammar source. */
function declIdReader(kind: PillarKind): (line: string | undefined) => string | null {
  if (kind.source.mode !== 'per-line') return () => null
  const { declarationRe, idFromMatch } = kind.source
  return (line) => {
    if (line === undefined) return null
    const m = declarationRe.exec(line)
    return m ? idFromMatch(m as RegExpExecArray) : null
  }
}

/** PRRD rule NUMBER → the 1-based lines declaring it (both tiers — G7 and S7 collide). */
function prrdNumberLines(kind: PillarKind, lines: readonly string[]): Map<number, number[]> {
  const declIdAt = declIdReader(kind)
  const byNumber = new Map<number, number[]>()
  for (let i = 0; i < lines.length; i++) {
    const id = declIdAt(lines[i])
    const p = id ? prrdParts(id) : null
    if (!p) continue
    const list = byNumber.get(p.number) ?? []
    list.push(i + 1)
    byNumber.set(p.number, list)
  }
  return byNumber
}

/**
 * SPEC normalized clause id → every 1-based line matching the declaration grammar in
 * THIS document, each flagged with whether it carries the PREFERRED (bold-named)
 * declaration form. A non-preferred extra line is a line-leading CITATION, which is
 * legal prose (TRDD-IG1MMYFA) — the dup rules below key on the flags, not the count.
 */
function specIdLines(
  kind: PillarKind,
  lines: readonly string[],
): Map<string, { line: number; preferred: boolean }[]> {
  const declIdAt = declIdReader(kind)
  const prefer = kind.source.mode === 'per-line' ? kind.source.preferDeclaration : undefined
  const byId = new Map<string, { line: number; preferred: boolean }[]>()
  for (let i = 0; i < lines.length; i++) {
    const id = declIdAt(lines[i])
    if (!id) continue
    const key = kind.normalizeId(id)
    const list = byId.get(key) ?? []
    list.push({ line: i + 1, preferred: prefer ? prefer.test(lines[i]) : false })
    byId.set(key, list)
  }
  return byId
}

/** The picked DECLARATION line for one id's matches: first preferred, else first — the
 * exact rule `recordsOf` applies, restated here so gate, lint and store agree. */
function pickedLine(matches: readonly { line: number; preferred: boolean }[]): number | null {
  if (!matches.length) return null
  return (matches.find((m) => m.preferred) ?? matches[0]).line
}

/** The duplicate-declaration verdict for one id's matches — shared by gate and lint.
 * >1 preferred = two real declarations; 0 preferred with >1 matches = ambiguous (nothing
 * marks which line is THE declaration); one preferred + citations = legal. */
function specDupOffenders(
  matches: readonly { line: number; preferred: boolean }[],
): { offenders: number[]; reason: 'duplicate' | 'ambiguous' } | null {
  const preferred = matches.filter((m) => m.preferred)
  if (preferred.length > 1) {
    return { offenders: preferred.slice(1).map((m) => m.line), reason: 'duplicate' }
  }
  if (preferred.length === 0 && matches.length > 1) {
    return { offenders: matches.slice(1).map((m) => m.line), reason: 'ambiguous' }
  }
  return null
}

/** The one legality rule `status:` actually has — null means legal. */
function statusTokenViolation(value: string): string | null {
  if (!/^[a-z][a-z0-9-]*$/.test(value)) {
    return `status: must be a bare kebab-case token, got ${JSON.stringify(value)}`
  }
  if (isPipelineStateValue(value)) {
    return (
      `status: may not hold the pipeline value ${JSON.stringify(value)} — pipeline state lives ` +
      `in a TRDD's column:, never in a spec's status:`
    )
  }
  return null
}

export interface PillarGuardOpts {
  /** The document being edited (records of OTHER documents are the clash set). */
  filePath: string
  /** The whole corpus, for cross-document uniqueness (SPEC clause ids). */
  corpusRecords: readonly PillarRecord[]
  /**
   * The caller asserted `--user` (the USER typed this, or asked for it). PRRD only: golden rules come from the USER, so a
   * write whose before- or after-line declares a G rule (edit, promote S->G, demote G->S, add golden) is
   * refused without it (TRDD-QC1CPVQ5, TRDD-RJS52J9V). Before this, `edit` never looked at the tier — only `add` did.
   */
  userAuthority?: boolean
}

/**
 * Build the pre-write check for one edit of one document.
 *
 * PER-DOCUMENT (TRDD) USED TO RETURN A NO-OP HERE, on the reasoning that another function funnelled its writes and had its own gate. That
 * was false of the tool agents actually run: `trddgrep edit` goes through `replaceAtLines` directly,
 * so it had the lock and the CAS staleness guard and NO field validation — measured, it wrote `column: banana` and exited 0, while its two per-line siblings refused their
 * equivalents. `PRRD G12.1` mandates that every TRDD write go through this tool, so the
 * gate the mandate assumes has to actually be here (TRDD-I8UC56GZ).
 */
export function pillarPreWriteCheck(
  kind: PillarKind,
  opts: PillarGuardOpts,
): (ctx: EditCtx, doc: WholeDoc) => void {
  if (kind.source.mode === 'per-document') return perDocumentCheck(kind, opts)
  if (kind.source.mode !== 'per-line') return () => {}
  const declIdAt = declIdReader(kind)
  // The kind's OWN declaration regex (never a second one — see the file header): it
  // matches the `- **G7.4**` prefix only, so stripping it leaves the rule's TEXT. That
  // is what the version-bump clause below compares, and comparing the whole LINE there
  // would refuse a legal tier PROMOTE (`S2.3 -> G2.3` keeps number+version and changes
  // only the letter, per the PRRD format).
  const declRe = kind.source.declarationRe
  // The line minus the declaration prefix AND minus a well-formed metadata block (TRDD-4JWNJQEE). WHY the block is cut:
  // it is tracking state (implemented, created, updated ...), not the rule's wording, and a citation `PRRD S2.1` pins the
  // wording. Counting it as text made flipping `implemented` demand a version bump, which re-pins every citation of the
  // rule for a change that did not touch what it says; adding or removing a block was refused the same way.
  // ALSO minus the spaces and tabs at the end of the line (a `\r` of a CRLF line stays). WHY: they are not wording, and
  // `stripMeta` cuts the whitespace around a block but left the trailing whitespace of a line WITHOUT one, so the same
  // rule compared unequal with and without a block whenever the line ended with spaces: a block added before them, in
  // place of them, or removed leaving them was refused as a text change (measured, both directions). One place defines
  // the rule text of the version clause, so the cut belongs here and nothing in the file is trimmed.
  const ruleTextOf = (line: string | undefined): string => stripMeta((line ?? '').replace(declRe, '')).replace(/[ \t]+(\r?)$/, '$1')

  return ({ prevLines, nextLines, changedLines }) => {
    const violations: string[] = []

    for (const lineNo of changedLines) {
      const prev = prevLines[lineNo - 1]
      const next = nextLines[lineNo - 1]
      const prevId = declIdAt(prev)
      const nextId = declIdAt(next)

      if (kind.name === 'prrd') {
        // golden rules come from the USER (TRDD-QC1CPVQ5, TRDD-RJS52J9V). Checked on BOTH sides of the line, so a promote (S->G)
        // and a demote (G->S) need --user as well as any edit of a golden rule; the letter-only flip
        // itself stays legal (the version-bump clause below compares the text after the id).
        const goldenId = [prevId, nextId].find((id) => id !== null && /^G/.test(id))
        if (goldenId && !opts.userAuthority) {
          violations.push(
            `line ${lineNo}: rule ${goldenId} is GOLDEN — golden rules come from the USER (edit, promote, demote). ` +
              'Re-run with --user if you are the USER, or if the USER asked you to make this change; otherwise ask the USER.',
          )
        }
        if (nextId) {
          const parts = prrdParts(nextId)
          if (!parts) {
            // Unreachable while declarationRe and prrdParts agree; refuse rather
            // than silently pass if they ever drift.
            violations.push(`line ${lineNo}: rule id ${JSON.stringify(nextId)} does not parse as [GS]<n>.<v>`)
            continue
          }
          // The metadata block of the NEW line only (TRDD-4JWNJQEE). WHY new only: the old line is gone after the write, and
          // an edit that repairs a bad block must not be refused for the damage it removes. Inside `if (nextId)` so a line
          // that no longer declares a rule is judged by the near-miss clause below, not as a rule with a block.
          for (const v of metaViolations(next)) violations.push(`line ${lineNo}: ${v}`)
          // TRDD-IU6HDHQY: the stamps of the block. `set` kept `created` write-once and moved `updated`, but `edit` rewrote or deleted
          // either and exited 0, because the checks above judge the NEW line alone and only the pair of lines shows what was lost. Here, in
          // the gate, so every writer that reaches it (edit, set, add) is covered and none can go around it.
          if (prevId) for (const v of stampViolations(prev ?? '', next ?? '')) violations.push(`line ${lineNo}: ${v}`)
          // Number uniqueness ACROSS BOTH TIERS, over the whole resulting file —
          // G7 and S7 cannot coexist, and a number is never reused. Shared finder
          // (the lint runs the same one), so gate and lint cannot disagree.
          const declLines = prrdNumberLines(kind, nextLines).get(parts.number) ?? []
          if (declLines.length > 1) {
            violations.push(
              `line ${lineNo}: rule number ${parts.number} would be declared ${declLines.length} times ` +
                `(lines ${declLines.join(', ')}) — numbers are globally unique across G and S`,
            )
          }
          if (prevId) {
            const prevParts = prrdParts(prevId)
            if (prevParts) {
              if (prevParts.number !== parts.number) {
                violations.push(
                  `line ${lineNo}: the rule NUMBER is immutable (${prevId} -> ${nextId}) — numbers are ` +
                    `never rewritten or reused; add a new rule and retire the old one instead`,
                )
              } else if (parts.version < prevParts.version) {
                violations.push(
                  `line ${lineNo}: the version moves forward only (${prevId} -> ${nextId})`,
                )
              } else if (
                parts.version === prevParts.version &&
                ruleTextOf(prev) !== ruleTextOf(next)
              ) {
                // TRDD-DXQNUJII — the MIRROR of the clause above, and the half that was
                // missing: forward-only forbade going BACKWARD but not standing STILL, so
                // `edit` rewrote a rule's text under an unchanged id and exited 0. A
                // citation pinned as `PRRD G7.4` then resolves to different text than it
                // did when it was pinned, which is the one thing the version field exists
                // to prevent. Refusing (rather than auto-bumping) keeps this a generic
                // line primitive: a tool that silently renumbers a public id the caller
                // never typed is a confident write, and a whitespace fix would inflate a
                // number other documents cite.
                //
                // Compare the rule TEXT, never the whole line, and never `prev !== next`:
                //  - a tier PROMOTE (`S2.3 -> G2.3`) changes the line and keeps number and
                //    version by design, so a whole-line compare refuses a LEGAL edit — the
                //    positive control for it is in tests/unit/pillar-edit-guard.test.ts;
                //  - a NO-OP edit (`--expect X --replace X`) still reaches this guard,
                //    because `changedLines` carries the lines the caller TARGETED, not the
                //    ones that moved (edit.ts builds it as `ordered.map(e => e.line)`).
                violations.push(
                  `line ${lineNo}: rule ${nextId}'s TEXT changed but its version did not — bump it to ` +
                    `${parts.letter}${parts.number}.${parts.version + 1}. A citation pinned as ` +
                    `\`PRRD ${nextId}\` must never resolve to different text than it did when it was pinned. ` +
                    // WHY (TRDD-QC1CPVQ5): this hint alone steered callers who wanted a NEW rule into
                    // folding it into this one as a version bump; name the create verb right here.
                    `If you meant to ADD a new rule, do not edit this one — create it with ` +
                    `\`prrdgrep add ${parts.letter === 'G' ? 'golden' : 'silver'} "<text>"\`.`,
                )
              }
            }
          }
        } else if (prevId && PRRD_LOOSE_RE.test(next)) {
          violations.push(
            `line ${lineNo}: this line declared rule ${prevId}, and its replacement still looks like a ` +
              `rule bullet but no longer parses as \`- **[GS]<n>.<v>** — …\` — a malformed id would make ` +
              `the rule silently vanish from the corpus. Fix the id, or rewrite the line to plain prose ` +
              `if the removal is deliberate.`,
          )
        }
      }

      if (kind.name === 'spec') {
        // Declaration-vs-citation scoping (TRDD-IG1MMYFA): a line-leading citation
        // matches the grammar exactly like the declaration does, so every refusal
        // below binds only the line the store's pick would treat as THE declaration —
        // editing citation prose is ordinary editing.
        const nextById = specIdLines(kind, nextLines)
        const prevById = specIdLines(kind, prevLines)
        if (nextId) {
          const key = kind.normalizeId(nextId)
          const isDeclNext = pickedLine(nextById.get(key) ?? []) === lineNo
          if (prevId && kind.normalizeId(prevId) !== key) {
            const wasDecl = pickedLine(prevById.get(kind.normalizeId(prevId)) ?? []) === lineNo
            if (wasDecl) {
              violations.push(
                `line ${lineNo}: clause ids are stable (${prevId} -> ${nextId}) — a rename dangles every ` +
                  `citation of ${prevId}. Do renames as a deliberate corpus-wide change verified by ` +
                  `\`specgrep lint\`, not a line edit.`,
              )
            }
          }
          const dup = specDupOffenders(nextById.get(key) ?? [])
          if (dup && (isDeclNext || dup.offenders.includes(lineNo))) {
            violations.push(
              dup.reason === 'duplicate'
                ? `line ${lineNo}: clause ${nextId} would carry TWO bold-named declarations in this ` +
                    `document (offending line(s): ${dup.offenders.join(', ')}) — already declared at ` +
                    `line ${pickedLine(nextById.get(key) ?? [])}`
                : `line ${lineNo}: clause ${nextId} would match the declaration grammar on multiple ` +
                    `lines with NONE carrying the bold-named form — ambiguous which is the declaration ` +
                    `(lines ${(nextById.get(key) ?? []).map((m) => m.line).join(', ')})`,
            )
          }
          // Cross-file: only a DECLARATION may not collide, and only when this edit
          // introduces the id (an unchanged id IS the clash set's own record).
          if (isDeclNext && (!prevId || kind.normalizeId(prevId) !== key)) {
            const clash = opts.corpusRecords.find(
              (r) =>
                path.resolve(r.filePath) !== path.resolve(opts.filePath) &&
                kind.normalizeId(r.id) === key,
            )
            if (clash) {
              violations.push(
                `line ${lineNo}: clause ${nextId} is already declared in ` +
                  `${path.basename(clash.filePath)}:${clash.line ?? '-'}`,
              )
            }
          }
        } else if (prevId && SPEC_LOOSE_RE.test(next)) {
          const wasDecl = pickedLine(prevById.get(kind.normalizeId(prevId)) ?? []) === lineNo
          if (wasDecl) {
            violations.push(
              `line ${lineNo}: this line declared clause ${prevId}, and its replacement still opens with a ` +
                `backtick token but no longer parses as a clause declaration — a malformed id would make ` +
                `the clause silently vanish from the corpus.`,
            )
          }
        }

        // `status:` legality — only inside the leading frontmatter block. The one
        // defect class this field actually has (the STATUS-HOLDS-COLUMN-VALUE
        // incident): a PIPELINE column value in a spec's status:. The field itself
        // is legitimate (`status: normative`) — never key a refusal on the NAME.
        const fmEnd = frontmatterEnd(nextLines)
        if (fmEnd !== null && lineNo > 1 && lineNo < fmEnd) {
          const m = /^status:\s*(.*)\r?$/.exec(next) // \r? : see the lint twin (TRDD-YTMZIMXM)
          if (m) {
            const bad = statusTokenViolation(m[1].trim())
            if (bad) violations.push(`line ${lineNo}: ${bad}`)
          }
        }
      }
    }

    // THE NUMBER RECORD MAY ONLY RISE (TRDD-RY9I7EKB). One whole-file check, not per changed line: the record is a frontmatter line, which
    // no rule-declaration clause above looks at. A write that lowers `highest-rule-number:` or drops its line would make a deleted rule's
    // number reusable again, so it is refused whoever asks (edit --at-line, set, add). Rising is legal: `edit` raises it itself on a removal.
    // WHY a malformed record in the PREVIOUS file counts as none: the only way to repair it is a write, and refusing every write to a file
    // whose record is unreadable would leave it unrepairable. A malformed record in the NEXT file is a violation when the previous one was valid.
    if (kind.name === 'prrd') {
      let prevRecord: ReturnType<typeof readNumberRecord> = null
      try {
        prevRecord = readNumberRecord(prevLines)
      } catch (err) {
        if (!(err instanceof NumberRecordError)) throw err
      }
      if (prevRecord !== null) {
        try {
          const nextRecord = readNumberRecord(nextLines)
          if (nextRecord === null) {
            violations.push(`the highest-rule-number record (line ${prevRecord.index + 1}, value ${prevRecord.value}) may not be removed — it may only rise`)
          } else if (nextRecord.value < prevRecord.value) {
            violations.push(`the highest-rule-number record may only rise (${prevRecord.value} -> ${nextRecord.value}) — a lower value would let a deleted rule's number be reused`)
          }
        } catch (err) {
          if (!(err instanceof NumberRecordError)) throw err
          violations.push(`the highest-rule-number record would no longer be a non-negative integer (${err.message})`)
        }
      }
    }
    if (violations.length) {
      throw new GuardedEditError(
        `illegal ${kind.label} edit — refused before writing:\n  ` + violations.join('\n  '),
      )
    }
  }
}

// ── The LINT half (TRDD-BL0W6LGY) — the same predicates, corpus-at-rest ──────────
//
// The write gate above judges an EDIT (prev vs next), so three of its rules have no
// static counterpart (immutable numbers, forward-only versions, stable clause ids —
// all comparisons against a `prev` a resting corpus does not have). Everything that
// CAN be judged at rest is judged here, through the SAME finders the gate calls —
// one predicate set, two call sites, so the checker and the gate cannot drift into
// the fixer-vs-linter asymmetry (a repair the report never mentioned).

/**
 * A card's column as set, append and check-box read it (parseTrddFile: the YAML value), so a quoted or commented one is still the
 * column. On a header that does not parse, the raw value without its trailing comment and surrounding quotes.
 */
function judgedColumnOf(text: string, lines: readonly string[], filePath: string): string {
  try {
    const column = parseFrontmatter(text, filePath).data['column']
    return typeof column === 'string' ? column : ''
  } catch {
    return bareValue(candidateFrontmatter(lines)?.['column'] ?? '')
  }
}

/**
 * WHY no edit gives a header its lost closing line back, in one step or in several, and none takes the line away (R6 of the second review of TRDD-BIARK6KN): the edit would
 * say where the header ends, and nothing in the file can confirm it. Text of the body could become a field, and a record of an approval could
 * become valid (TRDD-DOS2IZ6H). Judged on the state before and after, not on the lines that are added: taking away the last heading above a
 * rule in the text closes the header just as well as a new `---` line does.
 */
const LOST_BY_HAND = 'refusing the edit: the header of this card lost its closing ---. Only a person can say where it ends, so add that line by hand, right below the last field'
const LOSES_CLOSING = 'refusing the edit: it would leave the header without a closing --- right below its last field'
const UNOPENED_BY_HAND = 'refusing the edit: the header of this card has no opening ---. Only a person can say where it starts, so put that line by hand, right above the first field'
const LOSES_OPENING = 'refusing the edit: it would leave the header without its opening ---'

/** Does this document's frontmatter parse? */
function headerParses(text: string, filePath: string): boolean {
  try {
    parseFrontmatter(text, filePath)
    return true
  } catch {
    return false
  }
}

/** A header that does not open on line 1, is not closed, or does not parse. */
function isBrokenHeader(text: string, lines: readonly string[], filePath: string): boolean {
  // A damaged OPENING fence (a blank line or a merge marker above ---) is broken too (issue 62 review, finding 4): judged as not
  // broken, the card read as having no column and a finished card took any edit. opensHeader strips a byte order mark, as the reader.
  return !opensHeader(lines[0]) || !lines.some((l, i) => i > 0 && l.startsWith('---')) || !headerParses(text, filePath)
}

/**
 * The entries of every Approval log section of a card, with the headings; a heading in a code block is an example. An entry is a list item
 * with the rows that belong to it: the indented ones, and those right below it. Other text below the heading is no entry: a false statement
 * of the card's state may be corrected wherever it stands.
 */
function approvalLogLines(text: string): string[] {
  const lines = text.split('\n').map((l) => l.trimEnd())
  const fenced = sectionFenceMask(lines)
  let [inLog, inEntry] = [false, false]
  return lines.filter((l, i) => {
    const heading = !fenced[i] && /^#{1,2}\s/.test(l)
    if (heading) inLog = /^##\s+approval\s+log\s*#*$/i.test(l)
    if (heading) inEntry = false
    else if (/^\s*(?:[-*+]|\d+[.)])\s/.test(l)) inEntry = true
    else if (l === '' && !/^\s+\S/.test(lines.slice(i + 1).find((x) => x !== '') ?? '')) inEntry = false
    return inLog && l !== '' && (heading || inEntry)
  })
}

/**
 * The per-document gate: judge the CANDIDATE frontmatter, inside the lock, on the exact
 * bytes that would land. Only TRDD is per-document, so the predicate is TRDD's — shared
 * verbatim with `trddgrep new` and `trddgrep move` (`./trdd-candidate`), because a gate
 * and a creator keyed on two predicates is how a linter and its fixer came to disagree
 * in this same repo.
 *
 * It reports what the edit would INTRODUCE, never what the card already carried: judging
 * absolutely would refuse an unrelated one-line edit to any card with a pre-existing
 * defect — including, fatally, the repairs that fix those defects.
 */
function perDocumentCheck(
  kind: PillarKind,
  opts: PillarGuardOpts,
): (ctx: EditCtx, doc: WholeDoc) => void {
  if (kind.name !== 'trdd') return () => {}
  // THE HEADER GUARD (TRDD-BIARK6KN) is the LAST statement of EVERY closure below, the archived and zone-less ones included, so the
  // existing checks and their messages come first and it only ever adds a refusal.
  const guardHeader = (prevText: string, nextText: string): void => {
    const [was, is] = [prevText, nextText].map((text) => mendHeader(text.split('\n'), opts.filePath).lost)
    if (was !== is) throw new GuardedEditError(was === 'opening' ? UNOPENED_BY_HAND : was ? LOST_BY_HAND : is === 'opening' ? LOSES_OPENING : LOSES_CLOSING)
    const why = headerWriteRefusal(prevText, nextText, opts.filePath, { fill: ['column', 'created-by', 'created'] }, 'edit')
    if (why) throw new GuardedEditError(`refusing the edit: ${why}`)
    // The header apart from the text below it, so that no character can move from the text into a field.
    const [prevHeader, nextHeader] = [prevText, nextText].map((text) => {
      const { lines } = mendHeader(text.split('\n'), opts.filePath)
      return lines.slice(0, lines.findIndex((l, i) => i > 0 && l.startsWith('---')) + 1).join('\n')
    })
    const unsafe = addsUnsafeText(prevHeader, nextHeader) ?? addsUnsafeText(prevText, nextText)
    if (unsafe) throw new GuardedEditError(`refusing the edit: it would add ${unsafe}`)
  }
  // The zone is the file's parent directory. An unrecognised parent is not a fault here
  // — the caller may be editing a corpus laid out some other way — but it does mean the
  // zone⇄column clause has nothing to compare against, so it is skipped rather than
  // guessed. Every other clause still applies.
  const parent = path.basename(path.dirname(opts.filePath))
  const zone = (TRDD_ZONES as readonly string[]).includes(parent) ? (parent as TrddZone) : null
  // G5 (D8): a raw line edit of an archived card is refused whatever it changes — body or
  // frontmatter. No environment variable lifts it.
  //
  // THE ONE EXCEPTION (ai-maestro#179), and it is NARROW by construction. IND rule 12
  // permits removing a body line that FALSELY and MACHINE-VERIFIABLY contradicts the
  // terminal `column:`; before #179 no verb could express that, so the refusal was
  // absolute and a card that froze a false fact was unfixable by any sanctioned route.
  // The exception is checked on the DIFF (exactly one changed line, and that line must
  // BE a contradicting pipeline-state claim), so it cannot become a general unfreeze.
  //
  // It is not wired to any environment variable: a card's immutability is not a
  // tool-level permission.
  if (zone === 'archived') {
    return ({ prevLines, nextLines, changedLines }, { prevText, nextText }) => {
      const column = judgedColumnOf(prevText, prevLines, opts.filePath)
      const verdict = archivedCorrectionVerdict(prevLines, nextLines, changedLines, column)
      if (!verdict.ok) throw new GuardedEditError(archivedEditRefusal(verdict, column))
      guardHeader(prevText, nextText)
    }
  }
  return ({ prevLines, nextLines, changedLines }, { prevText, nextText }) => {
    // A damaged header (TRDD-8X7OY75N) is judged whole, so the edit that repairs it adds nothing.
    const [prevHeader, nextHeader] = [prevText, nextText].map((text) => mendHeader(text.split('\n'), opts.filePath))
    const [prevCard, nextCard] = [prevHeader.lines, nextHeader.lines]
    const closes = prevHeader.lost && !nextHeader.lost
    // WHY (golden rule 82, TRDD-QY8C91GH): `edit` bypassed every move gate — `edit <id> --at-line 4 --expect "column: backburner"
    // --replace "column: dev"` moved a card with no npt gate, no completion gate and no zone `git mv`, while `set` already refused
    // `column`. Compared on the frontmatter value before and after, so a body line that merely contains the word column, and an
    // edit that leaves the value unchanged, are untouched. Thrown before any byte is written (this runs as the pre-write check).
    // A card whose header already carries TWO `column:` lines does not parse, and an edit is the only route that repairs it
    // (tests/write-verbs-parse-error.test.mjs), so the one-column rule judges only a header with a single `column:` line. That
    // header must also END with a single `column:` line: an edit that adds a duplicate with the same value would otherwise
    // open the exemption for a second edit that rewrites the column (a two-step bypass of `move`).
    const columnLinesIn = (ls: readonly string[]) => {
      const end = ls.findIndex((l, i) => i > 0 && l.trim() === '---')
      return ls.slice(0, end < 0 ? ls.length : end).filter((l) => /^column:/.test(l)).length
    }
    const prevColumn = candidateFrontmatter(prevCard)?.['column']
    const nextColumn = candidateFrontmatter(nextCard)?.['column']
    // A broken header (does not parse, or is not closed) cannot be delimited, so a finished column: line anywhere freezes the card.
    const broken = isBrokenHeader(prevText, prevLines, opts.filePath)
    const finishedValues = broken ? finishedColumnsIn(prevText, zone) : []
    // A header that parses but shows no column (a stray --- line above column:) is judged by the finished column: lines too.
    const judgedColumn = broken ? (finishedValues[0] ?? '') : (judgedColumnOf(prevText, prevLines, opts.filePath) || (finishedColumnsIn(prevText, zone)[0] ?? ''))
    const finished = finishedWriteRefusal(judgedColumn, zone, 'the edit')
    if (!(finished && broken) && columnLinesIn(prevCard) === 1 && (prevColumn !== nextColumn || columnLinesIn(nextCard) !== 1)) throw new GuardedEditError(closes ? (prevHeader.lost === 'opening' ? UNOPENED_BY_HAND : LOST_BY_HAND) : columnSetRefusal())
    // A FINISHED card not yet archived (issue 62): the same verdict as the archived closure above, so edit has one exception, not two.
    if (finished) {
      // The header's updated: stamp is left out of the verdict: edit writes it itself (updatedBumpEdits) and it may move on a finished
      // card that is not archived. Only a one-line stamp before and after, the new one a local-offset time that is not in the future.
      // The header ends at the first later line that starts with ---, as the parser ends it.
      const isClosing = (l: string, i: number) => i > 0 && l.startsWith('---')
      const headerEnd = prevLines.findIndex(isClosing)
      const inHeader = (n: number) => n > 1 && n - 1 < headerEnd
      const stampOf = (l: string | undefined) => /^updated:[ \t]*(\S+)[ \t]*$/.exec((l ?? '').replace(/\r$/, ''))?.[1]
      const isStamp = (value: string | undefined) => value !== undefined && ISO_OFFSET_RE.test(value) && updatedValueRefusal(value) === null
      const isStampMove = (n: number) => inHeader(n) && stampOf(prevLines[n - 1]) !== undefined && isStamp(stampOf(nextLines[n - 1]))
      if (broken) {
        // THE REPAIR of a header that does not parse or is not closed (a hand edit or a merge conflict), fail-closed: one edit above an
        // intact closing --- that makes the header parse, keeping the line count, that closing line and a finished column. A # line in
        // the header refuses it: with the real closing --- lost, a later --- in the body would make body text count as header.
        // updated: stays a real stamp: a line written as updated: takes a valid one, and one may go only while another stays.
        const isUpdated = (l: string | undefined) => /^updated:/.test(l ?? '')
        const stampHolds = (n: number) =>
          isUpdated(nextLines[n - 1]) ? isStamp(stampOf(nextLines[n - 1])) : !isUpdated(prevLines[n - 1]) || nextLines.slice(1, headerEnd).some(isUpdated)
        const lineCount = (text: string) => text.split(/\r\n|\r|\n/).length
        const repaired =
          repairableHeaderEnd(prevLines) > 0 &&
          lineCount(nextText) === lineCount(prevText) &&
          nextText.split('\n').findIndex(isClosing) === headerEnd &&
          changedLines.every((n) => inHeader(n) && stampHolds(n)) &&
          // ONE repaired line (issue 62 review, finding 5): a batch of --at-line triples rewrote every header line of a broken finished
          // card in one edit. Only the updated: stamp may move beside it.
          changedLines.filter((n) => !isStampMove(n)).length <= 1 &&
          headerParses(nextText, opts.filePath) &&
          finishedValues.includes(judgedColumnOf(nextText, nextLines, opts.filePath))
        if (!repaired) {
          // A card whose line 1 does not open the header cannot be repaired by a one-line edit (removing the junk line changes the line
          // count), so its message offers only a hand repair (issue 62 review).
          throw new GuardedEditError(
            opensHeader(prevLines[0])
              ? `refusing the edit: the card is finished (column: ${judgedColumn}) and its header does not parse or is not closed. A single broken header line above an intact closing --- may be repairable with edit (same line count, same closing line, a finished column, a real updated: stamp, no "# " line in the header); otherwise repair the file by hand.`
              : `refusing the edit: the card is finished (column: ${judgedColumn}) and its line 1 does not open the header (---): repair the file by hand.`,
          )
        }
      } else {
        const routes = 'superseded-by: and the Approval log are written with `set <id> superseded-by ...` and `append <id> "Approval log" ...`, not edit.'
        // An entry of nextLines is the whole replacement text of one line, so a newline in it adds lines: judged on the joined text.
        if (nextLines.join('\n').split('\n').length !== prevLines.length) throw new GuardedEditError(`${finished}. edit on a finished card may not add lines. ${routes}`)
        const assertions = changedLines.filter((n) => !isStampMove(n))
        if (assertions.length > 0) {
          const verdict = archivedCorrectionVerdict(prevLines, nextLines, assertions, judgedColumn)
          if (!verdict.ok) throw new GuardedEditError(`${finished}. On a finished card edit may only correct a body line that falsely states the card's state: ${verdict.detail}. ${routes}`)
        }
      }
    }
    // 3P-FLD-100 and 3P-FLD-202, judged on the fields the reader sees. `blocked-by` is computed from `depends-on`, so a text edit of either
    // would leave the two and the column apart. On a damaged header this holds for a value that can be read: a line that is broken itself
    // may be repaired, and `lint` compares it with the column of each entry afterwards.
    const [was, is] = [headerFields(prevText, opts.filePath), headerFields(nextText, opts.filePath)]
    const run = toolCommand('trddgrep')
    if (fieldDiffers(was, is, 'depends-on')) throw new GuardedEditError(dependsOnEditRefusal(run))
    if (fieldDiffers(was, is, 'blocked-by')) throw new GuardedEditError(blockedByWriteRefusal(run))
    // An edit may give a card the column it lost, but no gate of `move` runs here, so only one that asks for none (TRDD-JEMBX02E).
    const filled = (was['column'] ?? '') === '' && typeof is['column'] === 'string' ? is['column'] : ''
    if (NPT_GATED_COLUMNS.includes(filled) || ['blocked', 'failed', 'superseded', 'completed', 'cancelled'].includes(filled)) {
      throw new GuardedEditError(`refusing the edit: a missing column may be filled with one before the work starts, not with ${filled}. Fill in \`todo\` or an earlier one, then use \`${run} move\``)
    }
    // Every line the log had must still stand in it, in the same order; new ones may come between or after them.
    const logBefore = approvalLogLines(prevText)
    let kept = 0
    for (const line of approvalLogLines(nextText)) if (line === logBefore[kept]) kept++
    if (kept < logBefore.length) {
      throw new GuardedEditError(`refusing the edit: the Approval log is append-only. Add a correction with \`${run} append <id> "Approval log" "- <text>"\``)
    }
    const foreign = unknownFields(Object.keys(is)).filter((name) => !Object.hasOwn(was, name))
    if (foreign.length) throw new GuardedEditError(`refusing the edit: ${foreign.map(unknownFieldRefusal).join('; ')}`)
    const violations = zone
      ? introducedViolations(
          candidateFrontmatter(prevCard),
          candidateFrontmatter(nextCard),
          zone,
        )
      : validateTrddCandidate(candidateFrontmatter(nextLines), 'tasks').filter(
          (v) => !v.includes('belongs in design/'),
        )
    if (violations.length) {
      throw new GuardedEditError(
        `refusing the edit — it would introduce ${violations.length} frontmatter violation(s):\n` +
          violations.map((v) => `  • ${v}`).join('\n'),
      )
    }
    guardHeader(prevText, nextText)
    // LAST, so every older refusal keeps its message. TRDD-1ZPAQSJD: the trdd-id is the card's identity. TRDD-18WEQYQ4: a title line
    // edit writes is read back as the same text. A repair may drop a duplicate line, never add one.
    const headerLines = (ls: readonly string[], key: string): string[] => {
      const all = ls.join('\n').split('\n')
      const end = all.findIndex((l, i) => i > 0 && l.startsWith('---'))
      return all.slice(1, end < 0 ? all.length : end).filter((l) => l.startsWith(`${key}:`)).map((l) => l.trimEnd())
    }
    const added = (key: string): string[] => {
      const before = headerLines(prevCard, key)
      const after = headerLines(nextCard, key)
      const changed = after.filter((l) => !before.includes(l))
      return after.length > Math.max(before.length, 1) ? after : changed
    }
    const prevId = headerLines(prevCard, 'trdd-id')
    const nextId = headerLines(nextCard, 'trdd-id')
    if (prevId.length > 0 && (nextId.length === 0 || added('trdd-id').length > 0)) {
      throw new GuardedEditError('refusing the edit: trdd-id is written once, when the card is created')
    }
    // A key spelled another way (`title : x`) escapes the line rules below, so the line itself has to stay.
    if (headerLines(prevCard, 'title').length > 0 && headerLines(nextCard, 'title').length === 0) {
      throw new GuardedEditError('refusing the edit: the card must keep a line starting `title:`')
    }
    // The parsed type too: a card whose key is already spelled another way has no line for the rules below.
    const titleOf = (text: string): unknown => {
      try {
        return parseFrontmatter(text, opts.filePath).data.title
      } catch {
        return undefined
      }
    }
    const nextTitle = titleOf(nextText)
    const prevTitle = titleOf(prevText)
    if (prevTitle !== undefined && nextTitle === undefined) {
      throw new GuardedEditError('refusing the edit: the card must keep its title')
    }
    if (nextTitle !== undefined && typeof nextTitle !== 'string' && (typeof prevTitle === 'string' || String(nextTitle) !== String(prevTitle))) {
      throw new GuardedEditError('refusing the edit: the title would be read as a number, a boolean, a date or nothing, or cut at ` #`, not as that text')
    }
    // The rules below read added `title:` lines only, so a change made through any other line is refused.
    if (prevTitle !== undefined && String(nextTitle) !== String(prevTitle) && added('title').length === 0) {
      throw new GuardedEditError('refusing the edit: write a changed title on a line starting `title:`')
    }
    for (const line of added('title')) {
      const raw = line.slice('title:'.length).trim()
      let read: unknown
      try {
        read = parseFrontmatter(`---\n${line}\n---\n`, opts.filePath).data.title
      } catch {
        read = undefined
      }
      const quoted = raw.startsWith('"') || raw.startsWith("'")
      // A quoted value is text only when the quotes hold the whole line: `"a" #b"` reads as `a`.
      const whole = /^"(\\.|[^"\\])*"$/.test(raw) || /^'(''|[^'])*'$/.test(raw)
      if (quoted ? typeof read !== 'string' || !whole : !titleSurvivesHeader(raw)) {
        throw new GuardedEditError('refusing the edit: the title would be read as a number, a boolean, a date or nothing, or cut at ` #`, not as that text')
      }
    }
    // Last, so that a respelled title keeps its own message.
    const respelled = respelledKeyLine(prevText, nextText, opts.filePath)
    if (respelled !== null) throw new GuardedEditError(`refusing the edit: header line ${respelled} has to start with the plain name of the field and a colon; quotes, a blank before the colon and the merge key hide it from the tools`)
  }
}

export interface PillarLintFinding {
  filePath: string
  /** 1-based; 1 for document-level findings (an unparseable frontmatter). */
  line: number
  message: string
}

/** Static findings for ONE document's raw lines. */
export function lintPillarLines(
  kind: PillarKind,
  lines: readonly string[],
  opts: PillarGuardOpts,
): PillarLintFinding[] {
  if (kind.source.mode !== 'per-line') return []
  const declIdAt = declIdReader(kind)
  const findings: PillarLintFinding[] = []
  const at = (line: number, message: string) => findings.push({ filePath: opts.filePath, line, message })

  if (kind.name === 'prrd') {
    // WHY (TRDD-VPOJB06N): a rule letter must match the tier section it sits in. promote and demote move the line, but a letter
    // flipped by hand left a G rule under SILVER and lint said clean. The section is the last tier heading above the line, by
    // the test `add` uses (prrdTierOfHeading, fenced lines skipped, TRDD-N5I3BT2M). Any other `## ` heading leaves no tier.
    // WHY `quoted`: a rule inside a fenced example belongs to the heading quoted with it, so a whole quoted anatomy is no finding.
    let section: 'golden' | 'silver' | null = null
    let quoted: 'golden' | 'silver' | null | undefined
    const fenced = fencedLineMask(lines)
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (!fenced[i]) quoted = undefined
      if (/^##\s/.test(line)) {
        if (fenced[i]) quoted = prrdTierOfHeading(line)
        else section = prrdTierOfHeading(line)
      }
      const tier = quoted === undefined ? section : quoted
      const id = declIdAt(line)
      if (id) {
        // TRDD-4JWNJQEE: the same block checks the gate runs on a changed line, here for every declaration line,
        // so a block written by hand (not through `edit`) is judged too and lint cannot disagree with the gate.
        for (const v of metaViolations(line)) at(i + 1, v)
        const expected = tier === 'golden' ? 'G' : tier === 'silver' ? 'S' : null
        if (expected !== null && id[0] !== expected) {
          at(i + 1, `rule ${id} carries letter ${id[0]} but sits under the ${tier === 'golden' ? 'GOLDEN' : 'SILVER'} section — a letter must match its section: move the line into its section, or flip the letter with promote or demote`)
        }
      } else if (PRRD_NEAR_MISS_STATIC_RE.test(line)) {
        at(i + 1, `malformed rule declaration — a digit-bearing bold bullet that does not parse as \`- **[GS]<n>.<v>** — …\``)
      }
    }
    for (const [number, declLines] of prrdNumberLines(kind, lines)) {
      for (const dup of declLines.slice(1)) {
        at(dup, `rule number ${number} already declared at line ${declLines[0]} — numbers are globally unique across G and S`)
      }
    }
  }

  if (kind.name === 'spec') {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (!declIdAt(line) && SPEC_NEAR_MISS_STATIC_RE.test(line)) {
        at(i + 1, `malformed clause declaration — a backtick token shaped like a clause id that does not parse as one`)
      }
    }
    const byId = specIdLines(kind, lines)
    for (const [id, matches] of byId) {
      // One preferred declaration + line-leading citations is LEGAL (the pick rule);
      // two bold-named declarations, or several matches with none bold, are not.
      const dup = specDupOffenders(matches)
      if (dup) {
        for (const offender of dup.offenders) {
          at(
            offender,
            dup.reason === 'duplicate'
              ? `clause ${id} already declared at line ${pickedLine(matches)}`
              : `clause ${id} matches the declaration grammar on multiple lines with none carrying ` +
                  `the bold-named form — ambiguous which is the declaration (first at line ${matches[0].line})`,
          )
        }
      }
      const clash = opts.corpusRecords.find(
        (r) =>
          path.resolve(r.filePath) !== path.resolve(opts.filePath) &&
          kind.normalizeId(r.id) === id,
      )
      if (clash) {
        at(pickedLine(matches)!, `clause ${id} is also declared in ${path.basename(clash.filePath)}:${clash.line ?? '-'}`)
      }
    }
    const fmEnd = frontmatterEnd(lines)
    if (fmEnd !== null) {
      for (let i = 1; i < fmEnd - 1; i++) {
        const m = /^status:\s*(.*)\r?$/.exec(lines[i]) // \r? : a CRLF status line ends in a carriage return that (.) cannot match (TRDD-YTMZIMXM)
        if (!m) continue
        const bad = statusTokenViolation(m[1].trim())
        if (bad) at(i + 1, bad)
      }
    }
  }

  return findings
}

export interface PillarLintResult {
  documents: number
  records: number
  findings: PillarLintFinding[]
}

/**
 * The findings of a PRRD that only the lint verb reports: a `created` later than the clock (TRDD-4V38JD1B) and a
 * `highest-rule-number` below the highest declared number (TRDD-YYIJ5MIF). The record keeps the highest number ever declared,
 * so that a deleted number is never reused, and a rule written by hand does not raise it. A record that cannot be read is a
 * finding too, not a crash of lint.
 * WHY not in lintPillarLines: the TRDD validation refuses a PRRD with any finding of that one as malformed, and neither of
 * these makes a rule or its tier unreadable; one of them also changes with the clock on the same bytes.
 */
function lintPrrdUpkeep(kind: PillarKind, lines: readonly string[], filePath: string): PillarLintFinding[] {
  if (kind.name !== 'prrd' || kind.source.mode !== 'per-line') return []
  const { declarationRe, idFromMatch } = kind.source
  const findings: PillarLintFinding[] = []
  const at = (line: number, message: string) => findings.push({ filePath, line, message })
  lines.forEach((line, i) => {
    const early = declarationRe.test(line) ? futureCreatedViolation(line) : null
    if (early !== null) at(i + 1, early)
  })
  try {
    const record = readNumberRecord(lines)
    const highest = highestDeclaredNumber(lines, declarationRe, idFromMatch)
    if (record && record.value < highest) {
      at(record.index + 1, `highest-rule-number is ${record.value}, below the highest declared rule number ${highest} — raise it with \`${toolCommand('prrdgrep')} init --upgrade\``)
    }
  } catch (err) {
    if (!(err instanceof NumberRecordError)) throw err
    at(1, err.message)
  }
  return findings
}

/**
 * Lint the whole corpus of one per-line pillar. The CLI's `lint`/`validate` verb is
 * a thin printer over this. Non-vacuity is the CALLER's contract to enforce
 * (`documents === 0` must exit 2, never read as clean) — the count is returned so
 * the tool cannot certify an empty read as a clean corpus.
 */
export function lintPillarCorpus(root: string, kind: PillarKind): PillarLintResult {
  const corpusRecords = [...walkRecords(root, kind)]
  const findings: PillarLintFinding[] = []
  let documents = 0
  for (const doc of walkDocuments(root, kind)) {
    documents++
    if (doc.parseError) {
      findings.push({ filePath: doc.filePath, line: 1, message: `frontmatter does not parse: ${doc.parseError}` })
    }
    // Raw lines, not the parsed body: the guard judges raw lines too, and the
    // status: check needs real file line numbers inside the frontmatter block.
    const raw = fs.readFileSync(doc.filePath, 'utf-8')
    const lines = raw.split('\n')
    findings.push(...lintPillarLines(kind, lines, { filePath: doc.filePath, corpusRecords }), ...lintPrrdUpkeep(kind, lines, doc.filePath))
  }
  return { documents, records: corpusRecords.length, findings }
}
