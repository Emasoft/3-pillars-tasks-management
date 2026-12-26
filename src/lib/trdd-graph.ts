/**
 * TRDD corpus graph — the structural invariants of the derived-TRDD model.
 *
 * The rules live in `rules/aimaestro/aimaestro-trdd-approval.md` (§ "A derived
 * TRDD has no derived TRDDs", § "A parent is COMPLETE only when its whole flock
 * is", § D4 "The classification watchdog"). They are stated there as things a
 * watchdog can check "with two greps, no LLM". This module is those greps, typed.
 *
 * Two edges look alike and are not:
 *   - `npt:` / `eht:` are DERIVATION edges — "I spawned this". They establish
 *     parenthood, so a TRDD has at most one parent, and a derived TRDD carries no
 *     children of its own (depth is exactly 1).
 *   - `blocked-by:` is a RUNTIME edge — "I cannot proceed until this resolves".
 *     It establishes nothing, and it lists only OPEN blockers.
 *
 * Conflating the two is the bug this module exists to catch: on 2026-07-10 five
 * siblings each named the same shared platelet in their own `eht:`, giving one
 * child six parents, and two top-level TRDDs each named the other as its child,
 * giving a cycle. Both were dependencies drawn as derivations.
 *
 * A node is checked only once it declares `derived:`. That flag is not cosmetic —
 * `depth1`, `unclaimed`, `kindMismatch` and `parentMismatch` are all gated on it,
 * so a TRDD without it is claimed but unguarded. Adding it is migrate-on-touch.
 */
import { findTrddInSibling, type ParsedTrdd, type TrddZone } from './trdd-store'
import { LOCAL_SCOPE_SUFFIX } from './pillar/kinds'
// V1_STATUS_TO_COLUMN and TERMINAL_DONE moved to lib/trdd-vocabulary.ts (a LEAF module,
// importing only @/types/task) so lib/trdd-edit-guard.ts can share this grammar without
// closing a cycle back through trdd-store.ts. Re-exported here so every existing importer
// of this module (and its own use below) is unaffected by the move.
// The flock gate's TWO SIDES live in the same leaf (ai-maestro#174): the completion-
// claiming columns (the PARENT side) and the "is this child still open" / "is this child
// the parent's recorded successor" predicates (the CHILD side). The linter, the graph and
// every write path import them from there, so no second implementation of "what counts as
// terminal" can drift.
import {
  TERMINAL_DONE,
  V1_STATUS_TO_COLUMN,
  COMPLETION_CLAIMING_COLUMNS,
  isArchivedUndelivered,
  isFlockChildOpen,
  isRecordedSuccessor,
  refValues,
  isDecisionBlocker,
  parseDecisionBlocker,
} from './trdd-vocabulary'
export { TERMINAL_DONE, V1_STATUS_TO_COLUMN }

export interface TrddNode {
  id: string
  zone: TrddZone
  filePath: string
  column: string
  derived: boolean
  hasDerivedField: boolean
  derivedKind: string | null
  parent: string | null
  npt: string[]
  eht: string[]
  /** The TRDDs of this corpus in `depends-on`, or null when the header is older than that field. */
  dependsOn: string[] | null
  blockedBy: string[]
  /**
   * The RAW non-local `blocked-by:` spellings (`gh:owner/repo#n`, `<project-id>:TRDD-<id8>`)
   * — real blockers the LOCAL graph cannot resolve, kept un-normalized because the raw
   * spelling IS the information (TRDD-PTFPGSLV).
   */
  externalBlockers: string[]
  /**
   * The RAW `decision:` blockers — a pending HUMAN decision (`decision:<who>`). Real
   * blockers the local graph cannot resolve, kept un-normalized because the raw
   * spelling IS the information (the same contract as `externalBlockers`). They are
   * SEPARATE from `externalBlockers` because they behave differently: a decision NEVER
   * auto-clears, so nothing may treat it as a resolvable edge or as a release signal.
   */
  decisionBlockers: string[]
  /**
   * The ids this card SUPERSEDES — the REPLACEMENT side of a supersession.
   *
   * Recorded on the replacement, because an archived card is immutable (D8) and can no
   * longer carry the pointer (TRDD-MQE5D28T, 2026-09-24). Read here so the flock gate can
   * recognise a card that is a parent's SUCCESSOR WORK — a different line of work, not an
   * unfinished child of the parent.
   */
  supersedes: string[]
  /**
   * The ids that SUPERSEDE this card — the SUPERSEDED side of a supersession.
   *
   * `superseded-by:` is the one carve-out a frozen card still carries (IND base §12:
   * "only `updated:` and, when superseding, `superseded-by:` may change"), so a superseded
   * card can always name its replacement.
   */
  supersededBy: string[]
}

// A RUNTIME list, with the type derived from it (TRDD-HDJBEYKP): the lint's GRAPH-* rule codes
// are computed from these kinds, and `trddgrep --rule` validates against that computed set.
// A type-only union is erased at runtime, so a second hand-typed copy of the codes was the
// only alternative — and a copy drifts the day a kind is added here.
export const VIOLATION_KINDS = [
  'depth1',
  'parentIsDerived',
  'unclaimed',
  'twoParents',
  'cycle',
  'kindMismatch',
  'parentMismatch',
  'childMissing',
  'danglingV1Slug',
  'childDerivedFalse',
  'falseComplete',
  'orderCycle',
  'blockedNotBlocked',
  'danglingBlocker',
  'unknownBlocker',
  'externalBlocker',
  'crossProjectBlocker',
  'decisionBlocker',
  'malformedDecisionBlocker',
] as const
export type ViolationKind = (typeof VIOLATION_KINDS)[number]

export interface TrddViolation {
  kind: ViolationKind
  id: string
  detail: string
  /**
   * Ids of the OTHER cards the detail names (TRDD-T2D3IT36). The doctor copies it onto the finding so `lint <id>` keeps a finding filed under
   * another card that names this one, with no match on the message text. A ref that is not a local card (gh:, decision:, cross-project) is not listed.
   */
  related?: string[]
}

/**
 * The join key across every TRDD reference is the 8-char PREFIX, not the whole
 * `trdd-id:`. The corpus mixes v1 full-UUID ids (`903b7a20-bddf-4368-…`) with v2
 * 8-char base36 ids, and every cross-reference cites the first eight characters.
 * Matching on the full id invents missing children that are sitting right there.
 *
 * Only a v1 UUID REMAINDER (`-xxxx-xxxx-xxxx-xxxxxxxxxxxx`, all hex) may be folded
 * into its leading 8 chars — it names one whole v1 TRDD. The ONLY other tail that
 * does NOT fold is the SPECIFIC v1-era DERIVED-TASK slug shape
 * (`TRDD-<id8>-npt-<slug>` / `-eht-<slug>`, `V1_DERIVED_SLUG_RE` below), which
 * names a prerequisite that was never minted as its own card. Folding it anyway
 * makes the ref equal the CARD THAT WROTE IT — a phantom self-edge that
 * `findOrderCycles` then reports as a self-ring (#166:
 * `TRDD-dccb0b8a-npt-pane-record` on card DCCB0B8A folded to `DCCB0B8A`, its own
 * id). Returning the whole ref, uppercased and unsliced, keeps it distinguishable:
 * it resolves to no card (`childMissing`-shaped, reported as `danglingV1Slug`
 * below) instead of silently becoming its author.
 *
 * EVERY OTHER 8-char-then-dash shape DOES fold to its leading 8 chars, same as
 * before #166 — a plain citation-by-filename-stem (`TRDD-<id8>-<some-slug>` in
 * `blocked-by:`/`parent-trdd:`/`npt:`/`eht:`) must keep resolving to the card it
 * names. #166's own fix over-corrected: matching "anything past 8 chars that
 * isn't a UUID remainder" also un-folded THOSE citations, which used to resolve
 * and silently stopped (review finding on #166, TRDD-follow-up). Narrowing the
 * no-fold case to exactly `V1_DERIVED_SLUG_RE` restores them while keeping the
 * self-cycle fix intact — a live-corpus sweep across every scope root found zero
 * refs that resolved under the pre-#166 fold and would regress under this one.
 */
const UUID_REMAINDER_RE = /^-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * The SPECIFIC v1-era derived-task slug shape (`<id8>-npt-<slug>` / `-eht-<slug>`),
 * matched against the uppercased, `TRDD-`-stripped ref (8 id-shaped chars, a
 * dash, then the kind word). Deliberately NARROWER than "contains a dash": a bare
 * `c.includes('-')` would also downgrade a genuinely broken reference that merely
 * happens to contain one (a typo'd suffix, a `gh:`/cross-project-shaped string
 * misplaced into `npt:`/`eht:` instead of `blocked-by:`) from the ERROR a real
 * lineage bug deserves to the WARN this rule reserves for a known-benign v1
 * artifact — silently softening `childMissing` for a class of input #166 never
 * asked to grandfather (review finding on #166's own fix).
 *
 * Shared by TWO sites so they cannot drift apart: `normalizeTrddRef` above tests
 * it to decide whether a ref folds or stays whole, and the `childMissing` /
 * `danglingV1Slug` split further down re-tests the SAME regex against the
 * already-normalized value to pick the finding's severity. One regex, one
 * definition of "known-benign v1 artifact".
 *
 * The 8-char id-shaped prefix is restricted to `[0-9A-F]` (hex), not
 * `[A-Z0-9]` (full base36) — a v1 id IS a UUID prefix, so its first 8 chars are
 * always hex. `[A-Z0-9]` also matches a v2 base36 id whose leading 8 chars
 * contain a non-hex letter (G-Z minus the hex letters), so a v2 card whose OWN
 * filename slug happens to start with `npt-`/`eht-` (`TRDD-K3QX9P2W-npt-…`) was
 * wrongly classified as a v1 derived-task slug: it stayed unfolded, resolved to
 * no card, and got downgraded to the `danglingV1Slug` WARN instead of the real
 * `childMissing` bug it is. Restricting to hex makes the regex un-matchable by
 * any v2 id containing a non-hex digit, closing that misclassification.
 */
const V1_DERIVED_SLUG_RE = /^[0-9A-F]{8}-(?:NPT|EHT)-/

export function normalizeTrddRef(ref: unknown): string {
  const stripped = String(ref).trim().replace(/^TRDD-/i, '')
  const tail = stripped.slice(8)
  const upper = stripped.toUpperCase()
  if (tail && !UUID_REMAINDER_RE.test(tail) && V1_DERIVED_SLUG_RE.test(upper)) return upper
  return stripped.slice(0, 8).toUpperCase()
}

/**
 * The card a v1-looking ref cites BY FILE STEM, or null (TRDD-YTMZIMXM).
 *
 * `normalizeTrddRef` cannot know whether the 8 hex chars name a card, so `ABCDEF12-NPT-…` stays whole. A v2 card whose
 * file is `…-ABCDEF12-npt-foo.md` is cited exactly that way and must resolve to it. Folding only when that card's own
 * file stem ends in the cited ref tells the two apart: a v1 slug names a prerequisite never minted as a card, and its
 * prefix is usually the citing card's own id, whose stem does not carry the slug. Such a ref matches no card and keeps
 * the DANGLING-V1-SLUG finding.
 */
function citedStemCard(ref: string, find: (id: string) => TrddNode | null | undefined): TrddNode | null {
  if (!V1_DERIVED_SLUG_RE.test(ref)) return null
  const card = find(ref.slice(0, 8))
  if (!card) return null
  // TRDD-HTWXJ3HD: the stem of a LOCAL-named card carries _localscope after its slug; a v1 slug cite names the slug only, so the suffix is not part of the stem compared.
  const stem = (card.filePath.split(/[\\/]/).pop() ?? '').replace(/\.md$/i, '').replace(new RegExp(`${LOCAL_SCOPE_SUFFIX}$`), '').toUpperCase()
  return stem.endsWith(`-${ref}`) ? card : null
}

export { SHIPPED }

import { SHIPPED } from './trdd-vocabulary'
import { declaresDependencies, dependencyList } from './trdd-dependencies'

/**
 * The two NON-LOCAL `blocked-by:` spellings (TRDD-PTFPGSLV). Each names a REAL blocker the
 * local graph cannot resolve — a GitHub issue, or a TRDD owned by another project's corpus —
 * so neither may reach `normalizeTrddRef`, whose 8-char slice would mangle
 * `gh:Emasoft/ai-maestro#145` into `GH:EMASO` and report a phantom unknown id. Anything
 * matching NEITHER shape keeps today's behavior: treated as a local id, ERROR when it does
 * not resolve (`ai-maestro#145` is deliberately not a sanctioned spelling).
 */
const EXTERNAL_ISSUE_RE = /^gh:[^\s#]+#\d+$/i
const CROSS_PROJECT_RE = /^[a-z0-9][a-z0-9-]*:TRDD-[A-Z0-9]{8}$/i

export function classifyBlockerRef(raw: unknown): BlockerRefClass {
  const s = refValues(raw)[0] ?? String(raw ?? '').trim()
  if (isDecisionBlocker(s)) return 'decision'
  if (EXTERNAL_ISSUE_RE.test(s)) return 'external-issue'
  if (CROSS_PROJECT_RE.test(s)) return 'cross-project'
  return 'local'
}

/**
 * The kinds of `blocked-by:` ref, and what each one means to the graph.
 *
 *   - `local`          — another card in this corpus. The only kind that carries an EDGE.
 *   - `external-issue` — a GitHub issue (`gh:owner/repo#n`). Real, but not in this graph.
 *   - `cross-project`  — a TRDD owned by another project's corpus. Real, but not here.
 *   - `decision`       — a pending HUMAN decision (`decision:<who>`). Real, but not a card,
 *                        and it NEVER auto-clears: only a human can make it.
 *
 * `decision` is its own class rather than a descriptive-token catch-all because the IND
 * base rule (`trdd-design-tasks.md`, § `unblock-when:`) names `decision:` as a specific
 * predicate kind, the only human-only one, and says a malformed predicate MUST fail OPEN.
 * cspell:ignore decison (deliberate typo: the example is a mistyped predicate kind)
 * A catch-all class would accept a typo'd `decison:owner` as a decision and silently
 * never clear it; naming the kind lets a MALFORMED one be reported.
 */
export type BlockerRefClass = 'local' | 'external-issue' | 'cross-project' | 'decision'

/** The raw values of a ref field, before any normalization — shared by the two filters below. */
function rawRefValues(v: unknown): string[] {
  return refValues(v)
}

/**
 * The LOCALLY-RESOLVABLE refs of a field. Only `blocked-by:` admits the non-local spellings,
 * so only there are they filtered out (everywhere else a `gh:` ref stays mangled-and-ERRORed,
 * exactly as before — silently dropping it from an `npt:` would soften `childMissing`). This
 * is the ONE owner of that decision: the graph, the pillar index and trddgrep's board must all
 * drop the same edge for the same reason, or the walk-vs-index differential compares shapes.
 */
export function localRefList(field: string, v: unknown): string[] {
  if (field === 'depends-on') return dependencyList(v).deps.flatMap((d) => (d.kind === 'trdd' ? [d.id] : []))
  if (field !== 'blocked-by') return refList(v)
  return rawRefValues(v)
    .filter((s) => classifyBlockerRef(s) === 'local')
    .map(normalizeTrddRef)
    .filter(Boolean)
}

/**
 * The RAW non-local refs of a `blocked-by:` value — never normalized.
 *
 * NOT the decision kind: a `decision:` ref is non-local too, but it is a HUMAN-only
 * blocker that never auto-clears, and the graph reports it under its own rule. The
 * three lists partition the field exactly — `localRefList` + `externalRefList` +
 * `decisionRefList` is every ref, with none in two and none dropped.
 */
export function externalRefList(v: unknown): string[] {
  return rawRefValues(v).filter((s) => {
    const k = classifyBlockerRef(s)
    return k === 'external-issue' || k === 'cross-project'
  })
}

/**
 * The RAW `decision:` refs of a `blocked-by:` value — never normalized.
 *
 * A decision is a real blocker, so it COUNTS as a blocker: a `column: blocked` card
 * whose only blocker is a decision is blocked, not empty. It carries no graph EDGE
 * (a decision is not a card), and it never auto-clears.
 */
export function decisionRefList(v: unknown): string[] {
  return rawRefValues(v).filter((s) => classifyBlockerRef(s) === 'decision')
}

/**
 * Exported so the pillar INDEX derives its edges from the same helpers the graph
 * does. Two readers with their own notion of "what counts as a reference" would
 * disagree silently — and the index exists precisely to answer the graph's question
 * faster, so a divergence there is worse than no index.
 */
export function refList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(normalizeTrddRef).filter(Boolean)
  // A single bare scalar (`npt: TRDD-X`) is a lone reference, not a list.
  if (typeof v === 'string' && v.trim() && v.trim() !== 'null') return [normalizeTrddRef(v)]
  return []
}

/**
 * The frontmatter fields that impose ORDER — this card cannot proceed until those do.
 *
 * A CONSTANT rather than a literal at each site, for the same reason `refList` is
 * exported: `scripts/greptrdd.mjs` reads them off the frontmatter and
 * `lib/pillar/index-open.ts` reads them back out of the `edges` table, so a field
 * added here that only one of them learns about would make the board and the index
 * disagree about what "blocked" means. The ORDER of this tuple is load-bearing too —
 * it is the order the refs appear in, and therefore the order every blocker chain
 * prints in.
 */
// `depends-on` comes first: it is the list itself, so a reader that drops the completed entries computes `blocked-by` on every read
// (3P-FLD-202) and a stored one that went stale cannot mislead the board. `blocked-by` stays for headers older than the field.
export const BLOCKER_FIELDS = ['depends-on', 'blocked-by', 'npt'] as const

/** The TRDDs a header says its TRDD waits for, each once: one named by both `depends-on` and `npt` is ONE thing to wait for. */
export function orderRefs(fm: Record<string, unknown>): string[] {
  return [...new Set(BLOCKER_FIELDS.flatMap((f) => localRefList(f, fm[f])))]
}

/**
 * `priority` as a STRING or null — the one form the walk and the index both produce.
 *
 * The index stores it in a TEXT column, so a card rebuilt from a row can only ever
 * hand back a string; a walk that handed back the raw YAML number would make the two
 * paths differ in TYPE while agreeing on VALUE, and the differential test would then
 * be comparing shapes rather than answers. Normalizing both to text is invisible at
 * the surface — `P${0}` and `P${'0'}` print identically, and `comparePriority` parses
 * the text back to the same number — which is precisely what makes it safe to do.
 */
export function normalizePriority(v: unknown): string | null {
  return v === undefined || v === null ? null : String(v)
}

/**
 * The ONE priority order, shared by `board` (scripts/trddgrep.mjs) and `next`
 * (`readyQueueFrom` in lib/trdd-doctor.ts) — TRDD-60F1KFYY.
 *
 * WHY a number, not text: both sorts compared `String(p ?? 9)` with `localeCompare`, so
 * `10` sorted before `2`, and a card with NO priority tied with `9` and kept its walk
 * position ahead of it. `priority:` is an integer, 0 = highest (TRDD v2 schema); the
 * ai-maestro server kanban index sorts it numerically with unprioritised rows last
 * (`lib/kanban-index.ts`, `priority ?? Number.MAX_SAFE_INTEGER`), and this matches it.
 *
 * Takes `unknown` because the feeders differ in TYPE: the walk hands over the raw YAML
 * number, `normalizePriority` and the index hand over text — both parse to one number.
 * A value that is not a non-negative integer (absent, `high`, `P2`, `1.5`) sorts WITH
 * the unprioritised, never before a real priority: a value no reader can rank must not
 * outrank one it can. Ties return 0, so each caller keeps its own secondary order
 * (`Array.prototype.sort` is stable).
 */
export function comparePriority(a: unknown, b: unknown): number {
  return priorityRank(a) - priorityRank(b)
}

function priorityRank(v: unknown): number {
  const s = v === undefined || v === null ? '' : String(v).trim()
  return /^\d+$/.test(s) ? Number(s) : Number.MAX_SAFE_INTEGER
}

/** Exported for the pillar index, for the same reason as `refList`. */
export function optionalRef(v: unknown): string | null {
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (!s || s === 'null') return null
  return normalizeTrddRef(s)
}

/** The TRDD's column, reading a v1 `status:` when `column:` is absent. */
export function resolveTrddColumn(t: ParsedTrdd): string {
  if (t.column) return t.column
  const status = typeof t.frontmatter.status === 'string' ? t.frontmatter.status : ''
  return V1_STATUS_TO_COLUMN[status] ?? ''
}

/**
 * A parsed TRDD becomes a graph node only if it carries frontmatter. Seven
 * pre-frontmatter v0 files keep their id in a `**TRDD ID:**` body line and have no
 * fields to check. They are deliberately absent from the graph, so a parent that
 * names one is reported as `childMissing` — the right alarm, not silence.
 */
export function toGraphNode(t: ParsedTrdd): TrddNode | null {
  const fm = t.frontmatter
  if (!('trdd-id' in fm)) return null
  return {
    id: t.id,
    zone: t.zone,
    filePath: t.filePath,
    column: resolveTrddColumn(t),
    derived: fm.derived === true,
    hasDerivedField: 'derived' in fm,
    derivedKind: typeof fm['derived-kind'] === 'string' ? fm['derived-kind'] : null,
    parent: optionalRef(fm['parent-trdd']),
    npt: refList(fm.npt),
    // An entry that only `derived-trdds` names still has to be terminal before this TRDD is complete, which is what `eht` means.
    eht: [...new Set([...refList(fm.eht), ...refList(fm['derived-trdds']).filter((id) => !refList(fm.npt).includes(id))])],
    dependsOn: declaresDependencies(fm) ? localRefList('depends-on', fm['depends-on']) : null,
    blockedBy: localRefList('blocked-by', fm['blocked-by']),
    externalBlockers: externalRefList(fm['blocked-by']),
    decisionBlockers: decisionRefList(fm['blocked-by']),
    supersedes: refList(fm['supersedes']),
    supersededBy: refList(fm['superseded-by']),
  }
}


/**
 * The npt/eht children that hold a COMPLETION-CLAIMING parent open — the flock gate.
 *
 * ONE implementation, two callers (TRDD-GCHCG10O): the lint finding `falseComplete` in
 * `checkTrddInvariants`, and the write verbs `advanceColumn`/`archiveTrdd` in
 * lib/trdd-store.ts, which refuse the move the lint would report. Before, `move <id>
 * complete` exited 0 with open eht children and only the post-hoc lint objected; a second
 * copy of this filter in the store would have been free to drift from the lint.
 *
 * A child counts as open only when it RESOLVES (a missing child is the separate
 * `childMissing` finding — which `missingFlockChildren` below reports to lint AND to the
 * move gate, TRDD-GCHCG10O — not an open child), is still open (`isFlockChildOpen`: its COLUMN is not
 * terminal-done, whatever its zone, TRDD-DHFJ9WSD), and is not the parent's RECORDED SUCCESSOR
 * (`isRecordedSuccessor`: `superseded-by:` on the parent or `supersedes:` on the child —
 * the work continues there, so it is no hole the parent left).
 */
export function openFlockChildren(
  parent: Pick<TrddNode, 'id' | 'npt' | 'eht' | 'supersededBy'>,
  lookup: (id: string) => Pick<TrddNode, 'id' | 'column' | 'zone' | 'supersedes'> | null | undefined,
): string[] {
  return [...parent.npt, ...parent.eht].filter((c) => {
    const k = lookup(c)
    if (!k) return false
    if (!isFlockChildOpen(k.column)) return false
    if (isRecordedSuccessor(parent.id, k.id, parent.supersededBy, k.supersedes)) return false
    return true
  })
}


/**
 * The npt/eht refs that resolve to NO card and are not a grandfathered v1 derived-task
 * slug (`V1_DERIVED_SLUG_RE`) — exactly the refs lint reports as `childMissing`.
 *
 * ONE predicate, two callers (TRDD-GCHCG10O): lint's npt/eht loop in `checkTrddInvariants`
 * picks `childMissing` over `danglingV1Slug` with it, and `completionGateRefusal` in
 * lib/trdd-store.ts refuses a completion-claiming move with it. Before, a parent naming a
 * child that does not exist could `move` to complete and only the post-hoc lint objected;
 * a dangling ref is a broken promise of work, so it cannot be a finished flock either. A v1
 * slug stays a WARN and never blocks: it names a task that was never minted as a card.
 */
export function missingFlockChildren(
  parent: Pick<TrddNode, 'npt' | 'eht'>,
  lookup: (id: string) => unknown,
): string[] {
  return [...parent.npt, ...parent.eht].filter((c) => !lookup(c) && !V1_DERIVED_SLUG_RE.test(c))
}

/**
 * The `npt:` refs of a card that resolve to a card that is not completed: its column is not in `SHIPPED`.
 *
 * WHY not `isFlockChildOpen`: an npt card must be completed, and a superseded one never was (3P-FLD-206, 3P-FLD-207, TRDD-KTCVXKEP).
 *
 * ONE predicate, two callers (TRDD-JFD6K4RP): lint's ORDER-NPT-VIOLATED in lib/trdd-doctor.ts and
 * the move gate `nptGateRefusal` in lib/trdd-store.ts, so `move` refuses exactly what lint would
 * report (owner golden rule 82, 2026-12-07). Like the lint, only a ref that RESOLVES counts: a ref to
 * no card is the separate childMissing finding, not an open prerequisite. The caller supplies the
 * lookup, so each keeps its own cross-root resolution (lint: refCard; store: findTrddAcrossRoots).
 */
export function openNptRefs(
  npt: unknown,
  lookup: (id: string) => { column: string } | null | undefined,
): string[] {
  return refList(npt).filter((k) => {
    const n = lookup(k)
    return Boolean(n) && !SHIPPED.has(n!.column)
  })
}

/**
 * The LOCAL card refs of a `blocked-by:` value that cannot hold a block: a ref that resolves to NO
 * card (`unresolved`) or to a completed card (`done`): a column of `SHIPPED`. A superseded or cancelled card was never completed, so
 * it still holds (3P-FLD-206, TRDD-KTCVXKEP, TRDD-SYYDLBGN).
 *
 * ONE predicate for the entering-blocked gate of `advanceColumn` in lib/trdd-store.ts (TRDD-UALRVLPL,
 * owner golden rule 83). It makes the same per-ref judgement as this module's own `unknownBlocker` and
 * `danglingBlocker` findings, so `set blocked-by` / `move <id> blocked` refuse exactly the list lint would
 * flag right after, instead of parking the card and leaving lint to object (lint's archived-card exemption is
 * not mirrored: a card being moved into blocked is never archived). Only `localRefList` refs are
 * judged: a `decision:`, `gh:` or cross-project ref has no local card to be done, so it is never returned
 * and keeps parking the card. The caller supplies the lookup (store: findTrddAcrossRoots).
 */
export function closedBlockerRefs(
  blockedBy: unknown,
  lookup: (id: string) => { column: string } | null | undefined,
): { ref: string; reason: 'unresolved' | 'done'; column?: string }[] {
  const out: { ref: string; reason: 'unresolved' | 'done'; column?: string }[] = []
  for (const ref of localRefList('blocked-by', blockedBy)) {
    const n = lookup(ref)
    if (!n) out.push({ ref, reason: 'unresolved' })
    else if (SHIPPED.has(n.column)) out.push({ ref, reason: 'done', column: n.column })
  }
  return out
}


/**
 * THE card-ref resolver for the graph — ONE function, two callers (TRDD-PFLTAJEM): lint's
 * `checkTrddInvariants` (own lookup = its byId; it resolves npt/eht, parent-trdd and blocked-by
 * through it, TRDD-SEDTR2J8) and the move gate `completionGateRefusal` in lib/trdd-store.ts (own
 * lookup = `findTrdd` in its root), so lint and `move` cannot disagree.
 *
 * WHY: the TRDD rule lets a LOCAL card cite a PROJECT card, and both used to resolve inside one
 * root, so a LOCAL card naming a done PROJECT card read as missing. A ref resolves through `own`
 * FIRST (the caller's in-memory corpus); on a miss it asks `findTrddInSibling` — the PROJECT sibling
 * half of `findTrddAcrossRoots`, which owns the LOCAL→PROJECT fallback — never the own root again, since
 * `own` already searched it (so a LOCAL id that also exists in PROJECT is the LOCAL card, and a PROJECT
 * root's miss stays null exactly as before; USER gets no fallback). This function walks no other root
 * of its own. A cross-root node is LOOKUP-ONLY: it is never added to the caller's
 * node list or byId, so it is never linted, counted or written.
 */
export function flockChildLookup(
  designDir: string | undefined,
  own: (id: string) => TrddNode | null | undefined,
): (id: string) => TrddNode | null {
  const missNodes = new Map<string, TrddNode | null>()
  return (id) => {
    // TRDD-YTMZIMXM: a stem citation of an all-hex v2 card resolves here too (citedStemCard).
    const mine = own(id) ?? citedStemCard(id, own)
    if (mine) return mine
    if (!designDir) return null
    if (!missNodes.has(id)) {
      // Sibling ONLY (TRDD-SEDTR2J8 follow-up): `own` already missed, so re-scanning the own root
      // here could resolve a ref `own` calls missing; on a PROJECT root this miss stays null.
      const t = findTrddInSibling(designDir, id)
      missNodes.set(id, t ? toGraphNode(t) : null)
    }
    return missNodes.get(id) ?? null
  }
}

interface Claim {
  parent: string
  kind: 'npt' | 'eht'
}

export function checkTrddInvariants(nodes: TrddNode[], designDir?: string): TrddViolation[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  // Every card ref — npt/eht (TRDD-PFLTAJEM), parent-trdd and blocked-by (TRDD-SEDTR2J8) — resolves through
  // `flockChildLookup`: byId first, then — for a LOCAL designDir only — its PROJECT sibling, lookup-only
  // (cross-root nodes never join byId or `nodes`, so they are never linted or counted).
  const refOf = flockChildLookup(designDir, (c) => byId.get(c))
  const v: TrddViolation[] = []
  // TRDD-T2D3IT36: the ids a violation names, resolved as the checks resolve them (a stem citation becomes its card id), for `related`.
  const idsOf = (refs: string[]): string[] => refs.map((r) => refOf(r)?.id ?? r)

  // Who names whom as a child.
  const claims = new Map<string, Claim[]>()
  for (const n of nodes) {
    // WHY (TRDD-YTMZIMXM): key each claim by the card it resolves to, so a stem citation (TRDD-ABCDEF12-npt-foo) is a claim
    // OF card ABCDEF12, not an unclaimed card; an unresolved ref keeps its own spelling.
    for (const kind of ['npt', 'eht'] as const) {
      for (const c of n[kind]) {
        const key = refOf(c)?.id ?? c
        claims.set(key, [...(claims.get(key) ?? []), { parent: n.id, kind }])
      }
    }
  }

  for (const n of nodes) {
    // Depth is exactly 1: a derived TRDD ships its own changes or is accompanied
    // by SIBLINGS under the same parent. Without this the flock is unbounded and
    // the parent's completion gate recurses forever.
    if (n.derived && (n.npt.length || n.eht.length)) {
      v.push({ kind: 'depth1', id: n.id, detail: `derived, yet npt=[${n.npt}] eht=[${n.eht}]`, related: idsOf([...n.npt, ...n.eht]) })
    }

    if (n.parent) {
      const p = refOf(n.parent) // cross-root (TRDD-SEDTR2J8): a LOCAL card may name a PROJECT parent
      if (!p) v.push({ kind: 'childMissing', id: n.id, detail: `parent-trdd ${n.parent} not found`, related: [n.parent] })
      else if (p.derived) v.push({ kind: 'parentIsDerived', id: n.id, detail: `parent ${n.parent} is itself derived`, related: [p.id] })
    }

    // One parent. A child claimed by two or more is the shared-dependency-drawn-
    // as-a-derivation mistake; a cycle is its degenerate two-node case.
    const cs = claims.get(n.id) ?? []
    if (cs.length > 1) {
      v.push({ kind: 'twoParents', id: n.id, detail: `claimed by ${cs.map((c) => `${c.parent}:${c.kind}`).join(', ')}`, related: cs.map((c) => c.parent) })
    }
    for (const c of cs) {
      if (n.npt.includes(c.parent) || n.eht.includes(c.parent)) {
        v.push({ kind: 'cycle', id: n.id, detail: `${n.id} and ${c.parent} each claim the other as a child`, related: [c.parent] })
      }
    }

    if (n.derived) {
      if (cs.length === 0) {
        if (!isArchivedUndelivered(n)) v.push({ kind: 'unclaimed', id: n.id, detail: 'declares derived, but no parent lists it' })
      } else if (cs.length === 1) {
        const [c] = cs
        if (n.derivedKind && n.derivedKind !== c.kind) {
          v.push({ kind: 'kindMismatch', id: n.id, detail: `says ${n.derivedKind}, ${c.parent} lists it under ${c.kind}`, related: [c.parent] })
        }
        if (n.parent !== c.parent) {
          v.push({ kind: 'parentMismatch', id: n.id, detail: `parent-trdd=${n.parent}, but claimed by ${c.parent}`, related: [...(n.parent ? idsOf([n.parent]) : []), c.parent] })
        }
      }
    }

    // The childMissing / danglingV1Slug split is `missingFlockChildren`, the same predicate
    // the move gate refuses on (TRDD-GCHCG10O), so lint and `move` cannot disagree on it.
    const missing = new Set(missingFlockChildren(n, refOf)) // refOf: cross-root resolver, TRDD-PFLTAJEM
    for (const kind of ['npt', 'eht'] as const) {
      for (const c of n[kind]) {
        const child = refOf(c) // same resolver as the missing set above (TRDD-PFLTAJEM)
        if (!child) {
          // Only the SPECIFIC v1 derived-task slug shape is grandfathered to WARN —
          // any other unresolved ref (a typo, a misplaced gh:/cross-project string,
          // anything else) stays the ERROR a genuinely broken reference deserves.
          v.push(
            !missing.has(c)
              ? { kind: 'danglingV1Slug', id: n.id, detail: `${kind} names ${c} — a v1-era derived-task slug never minted as its own card`, related: [c] }
              : { kind: 'childMissing', id: n.id, detail: `${kind} names ${c}, which does not exist`, related: [c] },
          )
        } else if (child.hasDerivedField && !child.derived) {
          v.push({ kind: 'childDerivedFalse', id: n.id, detail: `${kind} names ${c}, which says derived: false`, related: [child.id] })
        }
      }
    }

    // An ARCHIVED card keeps whatever column it had (D2, TRDD-MQE5D28T), so the column alone
    // no longer says "open": an archived `dev` card is definitive history, not live work. It is
    // never an OPEN child and never a stale block to repair. The flock gate still judges an
    // archived PARENT — `completed`/`published`/`live` parents all live in archived/, so
    // exempting them would switch the gate off for nearly every parent; the doctor reports a
    // finding on an archived card as a WARN (history, D8), since it can no longer be repaired.
    const archived = n.zone === 'archived'


    // The flock gate: a parent that CLAIMS COMPLETION while its flock is still open has
    // not finished — it shipped a change and left the hole it opened. Its honest column
    // is `blocked`, on itself. A parent that claims nothing is exempt.
    //
    // THE PARENT SIDE is `COMPLETION_CLAIMING_COLUMNS`, NOT `TERMINAL_DONE` (ai-maestro#174).
    // The rule gates ONE column — `column: complete` — and the completion-claiming set is
    // that column's family. `superseded` is NOT in it: a superseded card is closed as
    // REPLACED, it never claims completion, and supersession is DESIGNED to leave work
    // behind. The implementation had used `TERMINAL_DONE` for BOTH sides of the rule, so a
    // superseded parent tripped a completion gate it does not belong to — a divergence
    // between the rule as WRITTEN and the rule as IMPLEMENTED. The CHILD side keeps
    // `TERMINAL_DONE`, which INCLUDES `superseded`: a replaced child is finished, never
    // open, exactly as the rule's own list says.
    //
    // The child is exempt from this gate in ONE further case, narrow and corpus-recorded
    // (see `isFlockChildOpen` and `isRecordedSuccessor` in lib/trdd-vocabulary.ts — the
    // SHARED predicates, so no second implementation of "is this terminal" can drift):
    // it is a RECORDED SUCCESSOR of this parent (`superseded-by:` / `supersedes:`) — a
    // DIFFERENT line of work the parent knowingly handed over, not a hole it opened.
    if (COMPLETION_CLAIMING_COLUMNS.has(n.column)) {
      // The predicate is `openFlockChildren` (below `toGraphNode`), SHARED with the write
      // verbs in lib/trdd-store.ts (TRDD-GCHCG10O): `move` refuses the same parent this
      // finding reports, so the two can never disagree about which child is open.
      const open = openFlockChildren(n, refOf) // open-ness crosses roots too (TRDD-PFLTAJEM)
      if (open.length) v.push({ kind: 'falseComplete', id: n.id, detail: `column=${n.column} with open children: ${open}`, related: idsOf(open) })
    }
    // A header with `depends-on` is judged by BLOCKED-BY-STALE in the doctor, against the column of each entry.
    if (n.dependsOn === null && (n.blockedBy.length || n.externalBlockers.length || n.decisionBlockers.length)) {
      const allBlockers = [...n.blockedBy, ...n.externalBlockers, ...n.decisionBlockers]
      // A blocked TRDD may be marked as failed (3P-FLD-203) and then still waits for what it waited for.
      if (!archived && !TERMINAL_DONE.has(n.column) && n.column !== 'blocked' && n.column !== 'failed') {
        v.push({ kind: 'blockedNotBlocked', id: n.id, detail: `column=${n.column} with blocked-by=[${allBlockers}]`, related: idsOf(n.blockedBy) })
      }
      for (const b of n.blockedBy) {
        const bd = refOf(b) // cross-root (TRDD-SEDTR2J8): a LOCAL card may be blocked by a PROJECT card
        if (!bd) v.push({ kind: 'unknownBlocker', id: n.id, detail: `blocked-by ${b}, which does not exist`, related: [b] })
        // TRDD-KTCVXKEP, TRDD-SYYDLBGN: SHIPPED, the set the leave gate of `move` uses. A superseded blocker still holds.
        else if (!archived && SHIPPED.has(bd.column)) {
          v.push({ kind: 'danglingBlocker', id: n.id, detail: `blocked-by ${b}, which is ${bd.column} — stale`, related: [bd.id] })
        }
      }
      // A non-local blocker is a WARN, never an ERROR: the blocker is real, the graph just
      // carries no edge for it. Removing the entry to silence the tool would blind the board
      // (TRDD-PTFPGSLV — COS and AMAMA both measured the old mangled-ERROR on live corpora).
      for (const e of n.externalBlockers) {
        v.push(
          classifyBlockerRef(e) === 'external-issue'
            ? { kind: 'externalBlocker', id: n.id, detail: `blocked-by ${e} — an external issue; the graph carries no edge for it` }
            : { kind: 'crossProjectBlocker', id: n.id, detail: `blocked-by ${e} — a cross-project TRDD, not locally resolvable; track it in the owning corpus` },
        )
      }
      // A `decision:` blocker is a WARN for the same reason a `gh:` one is — the blocker is
      // real, the graph carries no edge for it — and for one more: a decision NEVER
      // auto-clears, so it can never be reported as resolved, stale or released. It is a
      // HUMAN action, and the tooling says so instead of pretending it is an edge.
      for (const d of n.decisionBlockers) {
        const who = parseDecisionBlocker(d)?.who ?? ''
        v.push(
          who === ''
            ? {
                kind: 'malformedDecisionBlocker',
                id: n.id,
                detail: `blocked-by ${d} — a MALFORMED decision ref (no text after the colon). Name who owes the decision (\`decision:<who>\`); the card stays blocked until it is fixed, because a decision never auto-clears`,
              }
            : {
                kind: 'decisionBlocker',
                id: n.id,
                detail: `blocked-by ${d} — a pending HUMAN decision (${who}); the graph carries no edge for it and it never auto-clears`,
              },
        )
      }
    }
  }

  v.push(...findOrderCycles(nodes))
  return v
}

/**
 * Rings in the WAIT-FOR graph, of any length.
 *
 * The edges are the three that impose ORDER: `blocked-by` (A cannot proceed until B
 * resolves), `npt` and `eht` (a parent cannot pass `dev`, or reach `complete`, until its prerequisite or eht child does). A
 * ring in that graph is a deadlock — no member can EVER start, because each is
 * waiting on the next, forever. It is the one corpus defect that cannot resolve
 * itself with time, so it must be an error, not a warning.
 *
 * This is DISTINCT from `cycle`, which is the degenerate two-node case in the
 * DERIVATION graph (each claims the other as a child). A three-card blocked-by
 * ring trips nothing there, which is exactly how it went undetected.
 */
function findOrderCycles(nodes: TrddNode[]): TrddViolation[] {
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const waitsOn = (id: string): string[] => {
    const n = byId.get(id)
    if (!n) return []
    // WHY (TRDD-YTMZIMXM): eht is an ordering edge exactly like npt (a parent cannot reach complete before its eht children
    // are terminal), so a ring through an eht edge is a deadlock and must be reported. Each ref resolves through citedStemCard,
    // so a stem citation of an all-hex v2 card joins the ring under that card id. Dedupe: a card may name the same id in several fields.
    const resolve = (x: string): TrddNode | null => byId.get(x) ?? citedStemCard(x, (k) => byId.get(k))
    return [...new Set([...(n.dependsOn ?? n.blockedBy), ...n.npt, ...n.eht].map((x) => resolve(x)?.id))].filter((x): x is string => x !== undefined)
  }

  const state = new Map<string, 'open' | 'done'>()
  const reported = new Set<string>()
  const out: TrddViolation[] = []

  // Iterative DFS — the corpus is small, but a recursive walk over a cyclic graph
  // is the classic way to turn a data bug into a stack overflow.
  for (const start of nodes) {
    if (state.get(start.id)) continue
    const path: string[] = []
    const stack: Array<{ id: string; next: number }> = [{ id: start.id, next: 0 }]
    state.set(start.id, 'open')
    path.push(start.id)

    while (stack.length) {
      const top = stack[stack.length - 1]
      const edges = waitsOn(top.id)
      if (top.next >= edges.length) {
        state.set(top.id, 'done')
        stack.pop()
        path.pop()
        continue
      }
      const nxt = edges[top.next++]
      const s = state.get(nxt)
      if (s === 'done') continue
      if (s === 'open') {
        // Found a ring. Canonicalize by rotating to the smallest id so the same
        // ring is reported once, whichever node we happened to enter it from.
        const ring = path.slice(path.indexOf(nxt))
        const min = ring.indexOf([...ring].sort()[0])
        const rot = [...ring.slice(min), ...ring.slice(0, min)]
        const key = rot.join('>')
        if (!reported.has(key)) {
          reported.add(key)
          out.push({
            kind: 'orderCycle',
            id: rot[0],
            detail: `wait-for ring (nothing in it can ever start): ${[...rot, rot[0]].join(' → ')}`,
            related: rot.slice(1),
          })
        }
        continue
      }
      state.set(nxt, 'open')
      path.push(nxt)
      stack.push({ id: nxt, next: 0 })
    }
  }
  return out
}

export interface BacklogEntry {
  id: string
  claimedBy: string
}

