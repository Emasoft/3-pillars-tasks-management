/**
 * The card reader, the blocker graph and the feeder of `next` — READ-ONLY, moved out of
 * scripts/trddgrep.mjs unchanged in behaviour (TRDD-N5LFRS19 step 1).
 *
 * WHY a module of its own: the CLI is a script, so nothing in it could be imported by another
 * reader (the K94 oracle of the kanbangrep plan, TRDD-8ZVBIW66, must read the cards through the
 * same code trddgrep answers with, not through a copy). Every function here only READS
 * (`listTrddFiles`, `parseTrddFile`, `findTrddInSibling`) and takes the state it used to read from
 * a CLI global — the design dir, the card index, the vanished-file list — as a parameter.
 * Nothing here writes: this module only CALLS read functions. It imports `../trdd-store`, which as a module also holds the write verbs and imports `./pillar/edit`, so the import graph reaches write code even though none of it is called here.
 */
import path from 'path'
import { TRDD_ZONES, listTrddFiles, parseTrddFile, findTrddInSibling } from '../trdd-store'
import { SHIPPED, normalizeTrddRef, normalizePriority, orderRefs } from '../trdd-graph'
// Re-exported (TRDD-8ZVBIW66, K94 step 2), so the oracle calls trddgrep's own frontmatter parse, registry path and PROJECT-sibling rule instead of copies that can drift.
import { keyPhrases } from '../trdd-key-phrases'
export { parseFrontmatter } from '../gray-matter-nocache'
export { registryPath } from './registry'
// The kanban page leaves the folders of agent groups out by the same rule (TRDD-D0R82LRP).
export { groupOf } from './group-folders'
export { projectDesignDirForLocal } from './kinds'
// The ranker `next` prints with (TRDD-8ZVBIW66, K94): re-exported, not copied, so the Node oracle ranks with the very function trddgrep runs.
// Feed it `readyQueueFrom(readyQueueInput(cards), outside)`, exactly as the `next` case of scripts/trddgrep.mjs does.
export { readyQueueFrom } from '../trdd-doctor'

/** A card of the graph: the three frontmatter facts plus the identity fields the verbs print. */
export interface Card {
  id: string
  zone: string
  filePath: string
  column: string
  title: string
  priority: string | null
  blockerRefs: string[]
  labels: string
  /** Whole key phrases (3P-FLD-300); read by the search only. */
  keyPhrases: string[]
  parseError?: string
  crossRoot?: string
  /** `min-approval-requirement`, filled for the walk path and for index-path `approval` cards (TRDD-G16IRDB1). */
  minApproval?: string | null
}

/** A PROJECT-sibling card (see `outside` below): a lookup-only leaf, never part of the card list. */
export type OutsideCard = Omit<Card, 'labels' | 'parseError'>

/**
 * The three frontmatter facts these subcommands actually read, REDUCED at parse time.
 *
 * Retaining `fm` whole is the other half of the memory wall: at 10⁵ the object is
 * ~15 KB of fields nothing here looks at, which is why `board` still held 1.52 GB
 * after the bodies were freed. Reducing to three scalars also makes the card shape
 * something the INDEX can reproduce EXACTLY — the precondition for a walk-vs-index
 * differential, because a comparison against a shape only the walk can build proves
 * nothing about the index.
 */
export function cardFieldsFrom(fm: Record<string, unknown>) {
  return {
    // A STRING or null, never a number — the one form the index's TEXT column can
    // round-trip to. Invisible at the surface: `P${0}` and `P${'0'}` print the same.
    priority: normalizePriority(fm.priority),
    // The refs that impose ORDER, through the graph's OWN helpers. trddgrep carried a
    // private `list()` that accepted ONLY arrays, so a scalar `npt: TRDD-X` was a
    // reference to `lib/trdd-graph.ts` and to the pillar index but NOT to this file —
    // the same "two consumers of one store, divergent on identical input" bug Phase 1
    // fixed one layer down. This tool owns nothing: `BLOCKER_FIELDS` names the fields
    // and `localRefList` reads them, and the INDEX filters its edge rows on the same tuple.
    // `localRefList` so a non-local `blocked-by:` spelling is dropped here exactly as the
    // graph and the index drop it (TRDD-PTFPGSLV) — the walk-vs-index differential depends
    // on the two feeders sharing one notion of an edge.
    blockerRefs: orderRefs(fm),
    // Scored only by the default SEARCH, which is walk-only by design — so this is
    // the one card field the index does not carry (see `lib/pillar/index-open.ts`).
    labels: String(fm.labels ?? ''),
    keyPhrases: keyPhrases(fm['key-phrases']),
    // The 4th scalar, read by `next` for an `approval` card only (TRDD-G16IRDB1). The index does not carry it
    // (adding a column needs a migration for one column's one test), so trddgrep reads it from the file for the
    // few approval cards on the index path. null = absent or blank.
    minApproval: String(fm['min-approval-requirement'] ?? '').trim() || null,
  }
}

// ---- the corpus walk, through the ONE owner ----
//
// LAZY and BODY-FREE. Two separate wins, and the second is the one that scales:
//
//  · LAZY — this ran at top level, before the switch, so `trddgrep help` walked
//    all four zones to print a usage string, and `trddgrep next` walked them to
//    answer a question it then re-asks of `lib/trdd-doctor.ts` anyway.
//  · BODY-FREE — an array of cards carrying `body` IS the memory wall. Measured
//    on the linter, which had the identical defect: at 100 000 cards x ~10 KB it
//    did not run slowly, it CRASHED — exit 134, 4.45 GB (TRDD-BQC8NQSW). This is
//    that same bug in the second consumer, so it gets that same fix: the body is
//    YIELDED as a transient, never retained. Only `show` and the default search
//    read prose at all, and each reduces it — to a STATE block, to a hit count —
//    before letting it go.
//
// `vanished` is the caller's list: a file listed and then moved by a concurrent `git mv` is pushed onto it.
export function* walkCards(designDir: string, vanished: string[]): Generator<[Card, string]> {
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      const t = parseTrddFile(file, zone)
      // Post-fail-loud, a null here means exactly one thing: the file was listed
      // and then moved by a concurrent `git mv` lifecycle transition. Every other
      // read fault throws. `lib/trdd-doctor.ts` has always reported these; this
      // tool used to `continue` past them silently, so two consumers of one store
      // gave different answers about identical input.
      if (!t) {
        vanished.push(file)
        continue
      }
      yield [
        {
          id: normalizeTrddRef(t.id),
          zone,
          filePath: file,
          column: String(t.column ?? '').trim() || '(none)',
          title: String(t.title ?? '').trim(),
          ...cardFieldsFrom(t.frontmatter ?? {}),
          // S12: carried, never retained as text — the read verbs omit this card's row and name it on stderr.
          ...(t.parseError ? { parseError: t.parseError } : {}),
        },
        t.body ?? '',
      ]
    }
  }
}

/**
 * The blocker graph over a loaded card index: `byId` is the map of the cards the walk (or the index)
 * handed over, `designDir` the root they came from. Both are read at CALL time, so `byId` may be
 * filled after this returns, as long as it is the same Map.
 */
export function cardGraph(designDir: string, byId: ReadonlyMap<string, Card>) {
  /**
   * The PROJECT-sibling card a LOCAL card's ref names, or null (TRDD-HQJDM7TH) — LOOKUP-ONLY.
   *
   * WHY: the graph holds ONE root, so before this a LOCAL card whose npt/blocked-by named an
   * OPEN PROJECT card read that ref as done, and next/why called the card READY. The miss path asks
   * `findTrddInSibling` (the one owner of the LOCAL→PROJECT rule; null on a PROJECT, USER or slug-dir
   * root, so a PROJECT root never looks into LOCAL). The node is NEVER added to `cards`/`byId`: it is
   * never ranked by `next`, never counted, and it is a LEAF — `blockerRefs: []`, because resolving its
   * own refs against THIS root's byId would drop them as done and misname it a root cause. Both feeders
   * (walk and index) hand over UNFILTERED `blockerRefs`, so resolving here covers both paths at once.
   * `crossRoot` is the PROJECT design dir, derived from the card's own path for the hints.
   */
  const outsideCache = new Map<string, OutsideCard | null>()
  const outside = (id: string): OutsideCard | null => {
    if (!outsideCache.has(id)) {
      const t = findTrddInSibling(designDir, id)
      outsideCache.set(id, t ? {
        id: normalizeTrddRef(t.id),
        zone: t.zone,
        filePath: t.filePath,
        column: String(t.column ?? '').trim() || '(none)',
        title: String(t.title ?? '').trim(),
        priority: normalizePriority(t.frontmatter?.priority),
        blockerRefs: [],
        keyPhrases: [],
        crossRoot: path.dirname(path.dirname(t.filePath)),
      } : null)
    }
    return outsideCache.get(id) ?? null
  }
  const cardOf = (id: string): Card | OutsideCard | null => byId.get(id) ?? outside(id)
  const done = (id: string): boolean => {
    const c = cardOf(id)
    return !c || SHIPPED.has(c.column)
  }
  /**
   * The edges that impose ORDER: this card cannot proceed until those do.
   *
   * A ref to a card that is in NEITHER root (this one, or the PROJECT sibling of a LOCAL
   * root) is DROPPED, not treated as a blocker — a dangling reference is a lint finding
   * (`DANGLING-REF`, the doctor's), never a reason to call work unstartable. The index-backed
   * reader carries the same unfiltered refs, so both paths drop the same rows.
   */
  const blockers = (c: OutsideCard): string[] => c.blockerRefs.filter((k) => cardOf(k))
  const openBlockers = (c: OutsideCard): string[] => blockers(c).filter((k) => !done(k))
  return { outside, cardOf, done, blockers, openBlockers }
}

/**
 * The cards of `next`, in the shape `readyQueueFrom` (lib/trdd-doctor.ts) ranks.
 *
 * `blockerRefs` IS the ranker's `orderEdges`: both are exactly `BLOCKER_FIELDS` (`blocked-by` + `npt`) read
 * through `localRefList`, which is why the two feeders can be held byte-identical.
 */
export function readyQueueInput(cards: readonly Card[]) {
  return cards.map((c) => ({
    id: c.id,
    column: c.column,
    title: c.title,
    priority: c.priority,
    orderEdges: c.blockerRefs,
    // An archived card keeps whatever column it had (TRDD-MQE5D28T D2); without its
    // zone the ranker would list an archived `dev` card as ready work.
    zone: c.zone,
    // Only an `approval` card reads it (TRDD-G16IRDB1): a user-approver card is the owner's, not agent work.
    minApproval: c.minApproval ?? null,
  }))
}
