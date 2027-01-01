/**
 * TRDD-KJQZEYXW — TRDD-file corpus store.
 *
 * Read / search / edit the git-tracked TRDD corpus under a project's
 * `design/{proposals,tasks,archived,refused}/*.md`, and perform the folder
 * lifecycle transitions the `aimaestro-trdd-approval.md` DEP overlay defines:
 *   - promote  proposal → planned   (git mv proposals/ → tasks/)
 *   - refuse   proposal → refused    (column edit only — refused STAYS in
 *              proposals/, editable and re-proposable; owner ruling 2026-09-24,
 *              TRDD-MQE5D28T: "i would prefer to not have a refusal folder")
 *   - archive  → completed|cancelled|superseded (git mv → archived/)
 *   - advance  column edit within tasks/ or proposals/ (no folder move)
 *
 * PARSING uses gray-matter (robust YAML). WRITING is line-based on purpose: the
 * TRDD frontmatter is "grep-first" (one field per line, flow-style lists, bare
 * kebab enums) and re-serializing the whole block via a YAML emitter would
 * reorder keys / quote strings / block-style the lists and break that contract.
 * So every mutation touches only the exact line(s) it changes and appends the
 * `## Approval log` line at EOF (the log is the last section by convention).
 *
 * This module never commits. It stages the full transition — the rename AND the
 * content edit — and leaves the caller to commit, matching the overlay's protocol
 * (edit, git mv, commit).
 */
import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { TRDD_KIND, TRDD_ZONES, isLocalScopeName, projectDesignDirForLocal, splitTrddFilename, trddIdFromFilename, trddSlugFromTitle, type TrddZone } from './pillar/kinds'
import { assertCorpusRoot, listDocuments, readDocument, walkDocuments } from './pillar/store'
import { CR_REFUSAL, DISPLACED_REFUSAL, STRAY_REFUSAL, LOST_REFUSAL, UNOPENED_REFUSAL, isFenceRefusal, titleSurvivesHeader, yamlFragmentParses } from './gray-matter-nocache'
import { updatedValueRefusal } from './trdd-edit-guard'
import { AUTHORITY_RANK, VALID_COLUMNS, expectedZone, TIER_TO_REQUIREMENT, COMPLETION_CLAIMING_COLUMNS, NPT_GATED_COLUMNS, statusForZone, DEFINITIVE_COLUMNS, FIELD_KEY_GRAMMAR, findUnsafeText, parseSupersededById, refValues, splitFlowList, writtenId, writtenIdList, supersededByFlowList, supersededByListRefusal } from './trdd-vocabulary'
import { archivedWriteRefusal, candidateFrontmatter, columnSetRefusal, finishedColumnsIn, finishedRepairable, finishedWriteRefusal, introducedViolations, ISO_OFFSET_RE, opensHeader, RECORD_ONLY_FIELDS, restorableColumn, TRDD_ID_REFUSAL } from './pillar/trdd-candidate'
import { orderBreach } from './column-order'
import { OBSOLETE_BOX_FORM, acceptanceBoxes, countAcceptanceBoxes, hasAcceptanceHeading } from './trdd-body'
import { DEPENDENCY_FORMS, blockedByWriteRefusal, declaresDependencies, dependencyEdits, dependencyList, idList, dependencyValue, dependenciesFromBlockedBy, openDependencies, type Dependency } from './trdd-dependencies'
import { keyPhraseRefusal, keyPhrasesValue } from './trdd-key-phrases'
import { holdsJsonLock, withJsonLock } from './json-io'
import { documentLockKey, linkRefusal, writeDocumentSync, type LineEdit } from './pillar/edit'
import { NoFrontmatterError, fieldDiffers, headerBodyStart, headerFields, headerWriteRefusal, type HeaderAllow } from './pillar/trdd-header-guard'
import { archiveWorktreeOnly } from './trdd-archive-worktree'
import { toolCommand } from './pillar/self-name'
import { classedError, type ErrorClass } from './pillar/finish'
import { sectionFenceMask } from './pillar/fence-mask'

/**
 * The ONE local-offset stamp for the TRDD corpus: `%Y-%m-%dT%H:%M:%S±HHMM`.
 *
 * It lives HERE, in the module that performs every dated write (`updated:`,
 * `approval-datetime:`, and the `## Approval log` prose line), rather than in
 * `trdd-create.ts` where the implementation used to be private. That is not a
 * preference — `trdd-create` already imports FROM this module, so exporting it the
 * other way would close an import cycle (TRDD-S13L6R9R).
 *
 * It takes a Date so it is (a) unit-testable without mocking the clock and (b) usable
 * to CONVERT an existing instant, which is what a format backfill needs: the repair
 * must preserve the moment a card was written, never substitute `now`. The corpus
 * sorts on `updated:`, so stamping `now` during a format pass would silently reorder
 * the board — the exact damage `trdd-doctor.ts:1399-1421` records having already
 * caused once.
 *
 * NOT `toISOString()`: that yields UTC `Z` with milliseconds, which the rule does not
 * admit and the corpus does not use. Converting from `Z` truncates to the second; the
 * format has no sub-second slot and never has.
 */
export function isoLocal(d: Date = new Date()): { iso: string; stamp: string } {
  const pad = (n: number, w = 2) => String(n).padStart(w, '0')
  const offMin = -d.getTimezoneOffset() // getTimezoneOffset is inverted (UTC − local)
  const sign = offMin >= 0 ? '+' : '-'
  const abs = Math.abs(offMin)
  const off = `${sign}${pad(Math.floor(abs / 60))}${pad(abs % 60)}`
  const date = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  const time = `${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`
  return {
    iso: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}${off}`,
    stamp: `${date}_${time}${off}`,
  }
}

export { SHIPPED }

import { SHIPPED, isArchivedUndelivered } from './trdd-vocabulary'

// Re-exported so this module's PUBLIC API is unchanged by the move to lib/pillar/:
// every existing caller imports TrddZone / TRDD_ZONES from here, and the proof the
// shared seam fits is that trdd-store's own tests pass unchanged.
export { TRDD_ZONES, type TrddZone }

export interface ParsedTrdd {
  id: string
  zone: TrddZone
  filePath: string
  column: string
  title: string
  frontmatter: Record<string, unknown>
  body: string
  /**
   * Set when the frontmatter could not be PARSED, carrying the parser's own reason
   * (TRDD-5XJWR473). Distinct from `frontmatter: {}`, which legitimately means "parsed
   * fine, no fields" — see `PillarDocument.parseError` for why conflating the two let
   * the auto-fixer duplicate fields on every run.
   *
   * `column` and `title` are `''` here, exactly as for a field-less card, so ANY caller
   * that writes based on their absence MUST check this first.
   */
  parseError?: string
}

export interface TrddSummary {
  id: string
  zone: TrddZone
  column: string
  title: string
  filePath: string
  updated: string | null
  priority: unknown
}

export interface SearchOpts {
  column?: string
  id?: string
  keyword?: string
  zone?: TrddZone
}

/** A TRDD whose `blocked-by` changed because a TRDD it depends on did, and the column change that followed, if any. */
export interface DependentChange {
  id: string
  filePath: string
  moved: { from: string; to: string } | null
}

export type TrddResult =
  // `tracked` (TRDD-HTWXJ3HD): true only when the zone move went through `git mv`, so only then is a rename staged; a LOCAL *_localscope.md card is gitignored and moves by plain rename.
  // `value` is what `set` wrote, where that is another spelling of what was given.
  | { ok: true; id: string; value?: string; from?: TrddZone; to?: TrddZone; column?: string; filePath: string; created?: boolean; stagedRename?: { from: string; to: string }; dependencyMove?: { from: string; to: string }; released?: DependentChange[]; tracked?: boolean; cleanupWarning?: string }
  /** `errorClass` only where the status does not say it (finish.ts, classOfResult). */
  | { ok: false; error: string; status: number; errorClass?: ErrorClass }


/**
 * Fail loudly when the corpus ROOT itself is absent or unreadable.
 *
 * `listTrddFiles` below deliberately tolerates a missing ZONE — a fresh project
 * has no `archived/` yet, and that is not an error. The cost of that tolerance is
 * that a completely wrong `designDir` yields three empty zones and a confident
 * "0 findings". This guard is what separates "the corpus is clean" from "you are
 * not where you think you are", and any caller that GATES on a scan must call it
 * first. Without it, `greptrdd validate` run from the wrong directory reported a
 * clean corpus and exited 0 — a write gate that passed because it read nothing.
 */
export function assertDesignDir(designDir: string): void {
  assertCorpusRoot(designDir, TRDD_KIND)
}

// The v1/v2 filename grammar moved to `lib/pillar/kinds.ts` (TRDD_KIND). It is the
// TRDD's answer to the one question each pillar answers differently — where a
// record's id lives — so it belongs with the other two answers, not here. Aliased
// so the rest of this module reads unchanged.
const idFromFilename = trddIdFromFilename

/**
 * Every TRDD file in one zone, v1 and v2 filename shapes alike.
 *
 * A MISSING zone is legal and yields `[]` — a fresh project has no `archived/`.
 * ANY OTHER read failure THROWS, and that distinction is the whole point.
 *
 * This used to be `catch { return [] }`, which made an unreadable directory and
 * an empty one the same answer. A permissions fault, a broken mount, or simply
 * the wrong working directory all read as "there is nothing here" — silently,
 * because the failure mode of a missing input is not an error, it is a SILENCE,
 * and silence reads as zero. That is ai-maestro#96 L2 (*a parser with a silent
 * `continue` is a data-loss engine*) in the corpus reader that every pillar tool,
 * the board, the graph and the write gate are built on.
 *
 * An empty result must be PROVABLY empty, never merely unread.
 */
export function listTrddFiles(designDir: string, zone: TrddZone): string[] {
  return listDocuments(designDir, TRDD_KIND, zone)
}

export function parseTrddFile(filePath: string, zone: TrddZone): ParsedTrdd | null {
  // A name that is not a TRDD is not an error — it is not a card. (Distinct from a
  // READ failure, which `readDocument` throws on; two shapes, two behaviours.)
  const id = idFromFilename(path.basename(filePath))
  if (!id) return null
  const doc = readDocument(filePath, TRDD_KIND, zone)
  if (!doc) return null
  const data = doc.frontmatter
  return {
    id,
    zone,
    filePath,
    column: typeof data.column === 'string' ? data.column : '',
    title: typeof data.title === 'string' ? data.title : '',
    frontmatter: data,
    body: doc.body,
    // Propagated, not swallowed: a card whose YAML does not parse reaches every caller
    // looking exactly like one that merely lacks fields, and the auto-fixer used to
    // "repair" it by inserting duplicates of the fields sitting unparsed below.
    ...(doc.parseError ? { parseError: doc.parseError } : {}),
  }
}

/** Find one TRDD by id across all four zones (case-insensitive), or null. */
export function findTrdd(designDir: string, id: string): ParsedTrdd | null {
  // `normalizeId`, not `toUpperCase`: it ALSO strips the `TRDD-` prefix, which is the
  // CANONICAL citation form the IND base defines ("Reference a TRDD as `TRDD-<id8>`").
  // Without it this resolved a bare id and 404'd on the very spelling every commit
  // subject, every frontmatter reference and every agent-to-agent message uses — while
  // `trddgrep edit TRDD-<id8>` resolved it fine, because the CLI goes through
  // `findRecord`, which normalizes. Two lookups disagreeing about what an id IS.
  // Strictly more permissive: a bare id normalizes to itself, so no caller loses.
  const want = TRDD_KIND.normalizeId(id)
  for (const zone of TRDD_ZONES) {
    for (const file of listTrddFiles(designDir, zone)) {
      if (idFromFilename(path.basename(file)) === want) {
        return parseTrddFile(file, zone)
      }
    }
  }
  return null
}

/**
 * THE DUPLICATE GUARD of every write verb (TRDD-G2RJZ9T5): null when one file of this corpus carries the id, else the refusal that names them
 * all. `findTrdd` answers with the first file, so a write went to one of the two without a word. Reading still answers with one of them and
 * says there is another; lint reports the pair (ID-DUPLICATE).
 */
export function duplicateIdRefusal(designDir: string, id: string, verb: string): string | null {
  const want = TRDD_KIND.normalizeId(id)
  const files = TRDD_ZONES.flatMap((zone) => listTrddFiles(designDir, zone)).filter((file) => idFromFilename(path.basename(file)) === want)
  if (files.length < 2) return null
  return `${verb} refused, nothing written: more than one file carries id ${want} (${files.map((file) => path.relative(designDir, file)).join(', ')}), so it is not clear which one is meant. Keep one of them under this id: delete the other, or give it a new id by hand (in its file name and in its trdd-id line). Then run the command again`
}

/**
 * What the names of the files keep from every list. `misnamed`: the files of the zones that begin with TRDD- and end in .md and that no reader
 * takes for a card, because of their name (TRDD-73XF7B5U): a card written there is on no board. A note with another name is nobody's card and
 * is left alone. `twice`: the ids that two files or more of this corpus carry (TRDD-G2RJZ9T5): a list shows one of each.
 * Both from one look at the folders, because every list asks for them.
 */
export function nameFaults(designDir: string): { misnamed: string[]; twice: string[] } {
  const named = { ...TRDD_KIND, isDocument: (name: string) => name.endsWith('.md') && (name.startsWith('TRDD-') || idFromFilename(name) !== null) }
  const misnamed: string[] = []
  const twice = new Set<string>()
  const seen = new Set<string>()
  for (const file of TRDD_ZONES.flatMap((zone) => listDocuments(designDir, named, zone))) {
    const id = idFromFilename(path.basename(file))
    if (id === null) misnamed.push(file)
    else if (seen.has(id)) twice.add(id)
    else seen.add(id)
  }
  return { misnamed, twice: [...twice] }
}

/** What keeps every write verb off a card: two files under its id, a link in the place of its file, or a header that does not parse. */
function writeRefusal(designDir: string, trdd: ParsedTrdd, verb: string): string | null {
  return duplicateIdRefusal(designDir, trdd.id, verb) ?? linkRefusal(trdd.filePath) ?? unparsedCardRefusal(trdd, verb)
}

/**
 * THE PARSE-ERROR GUARD of every write verb: null when the card's header parsed, else the
 * one-line refusal (it starts `could not run — `, the exit-2 prefix the CLI prints after `trddgrep: `).
 *
 * WHY (measured, reports_dev/sonnet-worker/20261104_155804+0100-write-verb-dataloss-repro.md):
 * `findTrdd` returns a card whose frontmatter did not parse as `frontmatter: {}` and `column: ''`
 * plus `parseError`, and the write verbs never looked at `parseError`. So `move` read an EMPTY
 * header: it skipped the blocked-by gate (a card left `blocked` past an open blocker), the
 * completion gate on open npt/eht children, and `expectedZone` of `{}` routed a card to the
 * ARCHIVE from a header it could not read — all with exit 0; `set title` renamed the file but left
 * the H1 stale because `trdd.title` was ''. A write verb must never act on a header it cannot read.
 * Only `trddgrep edit` (guarded line replace, lib/pillar/cli.ts) is the repair path for such a card, so it does not call
 * this. `trddgrep fix` DOES call it (src/scripts/trddgrep.mjs): fix repairs by re-reading the header, and a header that
 * does not parse reads as empty, so it is refused like every other write verb rather than reported "nothing to repair".
 */
export function unparsedCardRefusal(trdd: Pick<ParsedTrdd, 'id' | 'filePath' | 'parseError'> | null, verb: string): string | null {
  // A missing card is the caller's own not-found path (exit 1 / status 404), not a parse refusal.
  if (!trdd?.parseError) return null
  const head = `could not run — ${verb} refused, nothing written: ${trdd.id} frontmatter does not parse (${oneLine(trdd.parseError)})`
  // A language fence (`---js`) is refused by `edit` too, on purpose (TRDD-COME41V8: frontmatter never executes code),
  // so pointing at `edit` would be a dead end. The fix is one line, by hand.
  if (isFenceRefusal(trdd.parseError)) return `${head} — ${unparsedRepairHint(trdd)}`
  const edit = `\`${toolCommand('trddgrep')} edit\` (guarded line replace)`
  const finished = finishedRepairOf(trdd.filePath)
  let tail = `only ${edit} can repair it`
  if (finished === 'maybe') tail = `a single broken header line may be repairable with ${edit}, otherwise repair the file by hand`
  if (finished === 'by-hand' || corpusRootOf(trdd.filePath) === null || [LOST_REFUSAL, UNOPENED_REFUSAL].some((lost) => trdd.parseError?.startsWith(lost))) tail = 'repair it by hand (see below)'
  return `${head} — ${tail}\n${unparsedRepairHint(trdd)}`
}

/** ONE line: a YAML error carries a multi-line source snippet, and a control character in it would be interpreted by the terminal instead of printed. */
function oneLine(s: string): string {
  return s.replace(/\s*\n\s*/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').trim()
}

/** `s` as one single-quoted shell word (`'` becomes `'\''`). */
function shellQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`
}

/**
 * The corpus root a card file belongs to: the parent of its IMMEDIATE parent directory when that directory is named like
 * a zone (proposals, tasks, archived), else null. WHY only the immediate parent: a card is always a direct child of its
 * zone directory (listDocuments reads one directory level, and moveZone only ever creates the zone directory itself), so
 * walking further up could pick an unrelated ancestor that happens to be named tasks/proposals/archived for a path that
 * sits outside any zone.
 */
function corpusRootOf(filePath: string): string | null {
  const zoneDir = path.dirname(path.resolve(filePath))
  const zones: readonly string[] = TRDD_ZONES
  return zones.includes(path.basename(zoneDir)) ? path.dirname(zoneDir) : null
}

/**
 * The repair instruction of an unparsed card: a `trddgrep edit` command with placeholders, or (language fence or no corpus root) the
 * by-hand fix. Shared by the write-verb refusal and the completion gate, so both give the same advice.
 *
 * The line text is never echoed: the position js-yaml reports can be a later healthy line, and no position-independent
 * check proved safe across four review rounds (TRDD-A56JNREB). The placeholders also make a paste as printed harmless:
 * `--at-line` wants an integer, so the command is refused and cannot overwrite a healthy line.
 *
 * The command carries the card's OWN corpus root (`--design-dir`): the card sits in <root>/{proposals,tasks,archived}/,
 * and the hint is pasted from whatever cwd the reader has (a LOCAL card citing a PROJECT child names a root that is
 * not the one the verb ran against), so a bare `trddgrep edit` would resolve the cwd's corpus, not this card's. A card
 * outside any zone directory is not reachable by `trddgrep edit`, so its hint is a by-hand repair (see the null-root branch).
 */
function unparsedRepairHint(trdd: Pick<ParsedTrdd, 'id' | 'filePath' | 'parseError'>): string {
  const parseError = trdd.parseError ?? ''
  // TRDD-UF83H9QG: before the fence hint, which asks for a bare `---` on the first line. Here the line ends are wrong.
  if (parseError.startsWith(CR_REFUSAL)) return 'to repair it by hand: save that file with LF line ends'
  if (isFenceRefusal(parseError)) {
    // TRDD-FPKNRX44: not the file name again. The refusal of a fence ends with the file, and it stands right before this hint.
    return `\`${toolCommand('trddgrep')} edit\` refuses a language fence as well; replace the first line of that file with a bare \`---\` by hand`
  }
  if (parseError.startsWith(DISPLACED_REFUSAL) && finishedRepairOf(trdd.filePath) === null) {
    const edit = `${toolCommand('trddgrep')} edit ${trdd.id} --no-bump --at-line 1`
    return `to repair it, take the lines above the header away, one at a time: a blank line 1 with \`${edit} --expect-blank --replace '' --allow-empty-replace\`; one with text first with \`${edit} --expect '<its text>' --replace '' --allow-empty-replace\`, which leaves it blank`
  }
  const stray = parseError.startsWith(STRAY_REFUSAL) && finishedRepairOf(trdd.filePath) === null ? /line (\d+) .*line (\d+)/.exec(parseError) : null
  if (stray) {
    const empty = `${toolCommand('trddgrep')} edit ${trdd.id} --no-bump --at-line ${stray[1]} --expect '---' --replace '' --allow-empty-replace`
    return `look at line ${stray[2]} first. If it is a field of the header, the --- on line ${stray[1]} is a stray one; to repair it, run \`${empty}\`. If it is a sentence of the text, line ${stray[1]} is right; move the sentence below the first heading by hand`
  }
  if (parseError.startsWith(LOST_REFUSAL)) return `to repair it by hand: add a line \`---\` right below the last field of the header in ${path.basename(trdd.filePath)}. Above it no other --- may stand, and no comment with a blank line over it. Between it and the first heading no line may look like a field, such as \`status: ...\``
  if (parseError.startsWith(UNOPENED_REFUSAL)) return `to repair it by hand: put a line \`---\` right above the first field of the header in ${path.basename(trdd.filePath)}, as line 1, and take away what stands in its place. If the line named is a sentence of the text and this card has no header, move it below the first heading`
  const root = corpusRootOf(trdd.filePath)
  // The YAML line number is the FILE line number: gray-matter hands js-yaml the text right after the opening `---`,
  // which starts with the newline that ends file line 1, so YAML line N is file line N.
  const at = Number(/ at line (\d+)/.exec(parseError)?.[1])
  const stopped = Number.isInteger(at) && at >= 1 ? `the parser stopped at line ${at}; the broken line is at or before it; ` : ''
  if (root === null) {
    // `trddgrep edit` finds a card only by id in the --design-dir (or cwd) corpus and does not use --path, and the loader reads
    // only cards placed directly in proposals/, tasks/ or archived/ (tests/write-verbs-parse-error.test.mjs: show on a card in
    // a zone subfolder exits 1). A card anywhere else cannot be repaired by any edit form, so its hint is a by-hand repair.
    // The CLI never produces such a card; library callers can.
    const what = stopped ? 'the broken line' : 'the frontmatter'
    return `${stopped}to repair it by hand: ${path.basename(trdd.filePath)} is not directly in a proposals/, tasks/ or archived/ folder of a design corpus, so \`${toolCommand('trddgrep')} edit\` cannot reach it; correct ${what} in that file`
  }
  const finished = finishedRepairOf(trdd.filePath)
  if (finished === 'by-hand') {
    return `${stopped}to repair it by hand: the card is finished and \`edit\` cannot repair this header (no closing ---, a "# " line before it, or the card is archived); correct the frontmatter in ${path.basename(trdd.filePath)}`
  }
  const edit = `${toolCommand('trddgrep')} --design-dir ${shellQuote(root)} edit ${trdd.id}`
  const placeholders = `${edit} --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'`
  if (finished === 'maybe') {
    return `${stopped}it may be repairable with edit, otherwise repair the file by hand; the edit form: ${placeholders}`
  }
  return `${stopped}to repair it: ${placeholders}`
}

/**
 * What a message may promise for a broken header on a FINISHED card, where `edit` takes only a narrow repair: 'maybe', or 'by-hand'
 * where the edit gate is sure to refuse (archived card, or no closing line it may repair above). null = not finished, or unreadable.
 */
function finishedRepairOf(filePath: string): 'maybe' | 'by-hand' | null {
  let text: string
  try {
    text = fs.readFileSync(filePath, 'utf8')
  } catch {
    return null
  }
  const zoneDir = path.basename(path.dirname(path.resolve(filePath)))
  const zone = (TRDD_ZONES as readonly string[]).includes(zoneDir) ? (zoneDir as TrddZone) : null
  if (finishedColumnsIn(text, zone).length === 0) return null
  // The same test as every other refusal message.
  return finishedRepairable(text, zone) ? 'maybe' : 'by-hand'
}

/**
 * The column set, append and check-box judge a card by. A card whose line 1 does not open the header (a blank line or a merge marker
 * above ---) parses as a card with no column, so these verbs wrote a finished card freely (issue 62 review, finding 4): such a card is
 * judged by its finished column: lines, as the edit gate judges it. Read inside the caller's lock.
 */
function frozenJudgedColumn(trdd: ParsedTrdd): string {
  let text: string
  try {
    text = fs.readFileSync(trdd.filePath, 'utf-8')
  } catch {
    return trdd.column
  }
  // The same holds for a header that opens but shows no column, as when a stray --- line cuts it above column:.
  return opensHeader(text.split(/\r\n|\r|\n/)[0]) && trdd.column ? trdd.column : (finishedColumnsIn(text, trdd.zone)[0] ?? trdd.column)
}

/** The finished-card refusal for a verb write, naming where the finished column came from (the header, or a line elsewhere in a column-less card). */
function frozenRefusal(trdd: ParsedTrdd, what: string): string | null {
  const column = frozenJudgedColumn(trdd)
  return finishedWriteRefusal(column, trdd.zone, what, column !== trdd.column)
}

/**
 * THE cross-root TRDD resolver (TRDD-SEDTR2J8) — the one owner of the LOCAL→PROJECT fallback.
 * Every ref a card makes to another card (npt/eht through `flockChildLookup` in trdd-graph,
 * parent-trdd, blocked-by, supersedes/superseded-by, the move and archive blocked-exit gates,
 * the blocker rules of the doctor) resolves here, so no two callers can disagree about what a ref names.
 *
 * WHY: the TRDD rule lets a LOCAL card cite a PROJECT card, never the reverse. The own root is
 * searched FIRST, so an id present in both roots is the LOCAL card. Only when `designDir` is a
 * LOCAL root with a derivable PROJECT sibling (the kinds.ts inverse of `corpusRootFor`) is that
 * sibling searched, across all four zones. A PROJECT root never looks into LOCAL; USER and the
 * slug-dir LOCAL layout get no fallback. The returned card is LOOKUP-ONLY: callers must never
 * add it to their own corpus (it is not linted, counted or written).
 */
export function findTrddAcrossRoots(designDir: string, id: string): ParsedTrdd | null {
  return findTrdd(designDir, id) ?? findTrddInSibling(designDir, id)
}

/**
 * The PROJECT-sibling half of `findTrddAcrossRoots`, alone (TRDD-SEDTR2J8 follow-up). It is
 * the ONLY caller of `projectDesignDirForLocal`, so the LOCAL→PROJECT rule still has one owner.
 *
 * WHY it exists: a caller that already holds its own root in memory (the graph resolver
 * `flockChildLookup`, the doctor's `refCard`) reaches its miss path only AFTER that map missed.
 * Re-scanning the own root from disk there (what `findTrddAcrossRoots` does first) would let a
 * PROJECT ref the map called missing resolve if the map and the disk scan ever disagreed — a
 * behaviour change on PROJECT roots, which must stay exactly as before by construction. So the
 * miss path asks the sibling only: on a PROJECT, USER or slug-dir root this is null, unconditionally.
 */
export function findTrddInSibling(designDir: string, id: string): ParsedTrdd | null {
  const sibling = projectDesignDirForLocal(designDir)
  return sibling ? findTrdd(sibling, id) : null
}

// ── line-based frontmatter writers (preserve the grep-first format) ──────────

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * The 400 refusal of the sink checks (TRDD-BIARK6KN), or null when every text is clean. `headerPairs` are values or names that land
 * in the card header or in a log-line prefix (an approver, a judge, an iso stamp, a field value): judged RAW, never trimmed, and a tab
 * is refused. `logPairs` are the free log text (a reason, a note, a rationale): judged AFTER trim, because `reasonTail` trims them
 * before they are written (so a trailing newline alone stays accepted), and a tab is allowed. An undefined text is skipped.
 *
 * WHY IT RETURNS A RESULT AND NEVER THROWS: the exported verbs are called by host routes with no try/catch, so a throw is a 500.
 * WHY IT IS CALLED AT THE TOP OF EACH VERB and never inside `reasonTail`: `promoteTrdd` and `archiveTrdd` have already moved the
 * card by the time the log line is built, so a refusal raised there leaves the card moved and every retry hits the zone guard.
 * The message names the field and the kind of character, never the character itself.
 */
function refuseUnsafe(
  headerPairs: Array<[string, string | undefined]>,
  logPairs: Array<[string, string | undefined]> = [],
): { ok: false; status: 400; error: string } | null {
  // A JSON caller can send a number, a list or an object (TRDD-C5Z9R584): judged as String(text) it passed, and the log writer then threw
  // on it after the card had moved.
  const noText = [...headerPairs, ...logPairs].find(([, text]) => text !== undefined && text !== null && typeof text !== 'string')
  if (noText) return { ok: false, status: 400, error: `refusing ${noText[0]}: it is not text` }
  const judged: Array<[string, string | undefined, boolean]> = [
    ...headerPairs.map(([label, text]): [string, string | undefined, boolean] => [label, text === undefined ? undefined : String(text), false]),
    ...logPairs.map(([label, text]): [string, string | undefined, boolean] => [label, text === undefined ? undefined : String(text).trim(), true]),
  ]
  for (const [label, text, allowTab] of judged) {
    if (text === undefined) continue
    const unsafe = findUnsafeText(text, { allowTab })
    if (unsafe) return { ok: false, status: 400, error: `refusing ${label}: it holds ${unsafe}; it must be one line of plain text` }
  }
  return null
}

/** The 409 of a verb whose own output the header guard (TRDD-BIARK6KN) refuses, or null. `allow` holds what the verb itself writes. */
function headerRefusal(
  prevText: string,
  nextText: string,
  filePath: string,
  what: string,
  allow: HeaderAllow = {},
): { ok: false; status: 409; error: string } | null {
  const why = headerWriteRefusal(prevText, nextText, filePath, allow, 'verb')
  return why ? { ok: false, status: 409, error: `refusing the ${what}: ${why}` } : null
}

/** Raised by {@link setFrontmatterField} when the content has no usable `---` frontmatter block, so a caller can report the failure
 *  instead of writing an unchanged file. It lives in the header-guard leaf, which the heading helpers need it from. */
export { NoFrontmatterError }

/**
 * How many lines the value of the key at line `at` takes, the key line included (TRDD-RVOOBX7W): the rows below it that are indented or are
 * list items, and the blank rows and comments between them. Left behind, they joined the new value or made the header unreadable. A comment
 * below the last of them is about something else and stays, except in a block of text (`|` or `>`), where it is text.
 */
function spreadRows(lines: readonly string[], at: number, end: number): number {
  let last = at
  const isText = /:\s*[|>][-+0-9]*\s*(?:#.*)?$/.test(lines[at])
  for (let i = at + 1; i < end; i++) {
    if (!isText && /^\s*#/.test(lines[i])) continue
    if (/^[ \t]+\S|^-(?:\s|$)/.test(lines[i])) last = i
    // A list or a quote may close at column 0 (`]`): the value goes on while what stands so far does not parse.
    else if (lines[i].trim() !== '') {
      if (/^["']?[A-Za-z][\w-]*["']?\s*:/.test(lines[i]) || yamlFragmentParses(lines.slice(at, i).join('\n'))) break
      last = i
    }
  }
  return last - at + 1
}

/**
 * Set (or insert) a single `field: value` line inside the `---` frontmatter.
 *
 * THROWS rather than returning the content unchanged when there is no frontmatter to edit.
 * The previous silent `return content` was indistinguishable from a successful edit at every
 * call site — `advanceColumn`/`editAt` all write the buffer and return `{ok:true,
 * column}` unconditionally — so a card the writer could not parse was reported as moved while
 * its `column:` on disk never changed. A no-op that reports success is the worst outcome here:
 * the board, the API and the CLI all agree on a transition that did not happen.
 *
 * The `\r?` in the fence match is the reason this was reachable at all in practice. Splitting
 * on '\n' leaves a trailing CR on every line of a CRLF-authored TRDD, so `lines[0]` was
 * `'---\r'` and the strict `=== '---'` comparison rejected the whole file. CRLF is an
 * anticipated input elsewhere in this pillar (`trdd-doctor.ts` matches `\r?\n`), so those
 * cards were silently unwritable. Inserted lines inherit the file's own line ending so a CRLF
 * document does not acquire one stray LF-only line.
 */
export function setFrontmatterField(content: string, field: string, value: string): string {
  // THROWING BACKSTOP (TRDD-BIARK6KN): every verb refuses a bad key or value with a 400 before it writes; this stops any other caller (a library user,
  // a future writer) from landing a quoted key, a second header line or an unreadable character through the one funnel every writer shares.
  // Every in-repo caller passes a literal key and a one-line value ([], [ID], a column, a status, an iso stamp).
  if (!FIELD_KEY_GRAMMAR.test(field)) {
    throw classedError('USAGE', 'refusing to set a frontmatter field: the name must be a letter then letters, digits, hyphen or underscore')
  }
  const unsafeValue = findUnsafeText(String(value))
  if (unsafeValue) throw classedError('USAGE', `refusing to set a frontmatter field: the value holds ${unsafeValue}; it must be one line of plain text`)
  const lines = content.split('\n')
  const isFence = (line: string | undefined): boolean => line !== undefined && line.replace(/^\uFEFF/, '').trimEnd() === '---'
  if (!isFence(lines[0])) {
    throw new NoFrontmatterError('the document does not open with a `---` fence')
  }
  let end = -1
  for (let i = 1; i < lines.length; i++) {
    if (isFence(lines[i])) {
      end = i
      break
    }
  }
  if (end === -1) {
    throw new NoFrontmatterError('the opening `---` fence is never closed')
  }

  // Preserve the document's own line ending on any line this function writes.
  const eol = lines[0].endsWith('\r') ? '\r' : ''
  const re = new RegExp(`^${escapeRe(field)}:`)
  // TRDD-HWQ0GB8C: a header line holds no space at its end (3P-FLD-103), so an empty value is `field:` alone.
  const line = `${`${field}: ${value}`.trimEnd()}${eol}`
  for (let i = 1; i < end; i++) {
    if (re.test(lines[i])) {
      lines.splice(i, spreadRows(lines, i, end), line)
      return lines.join('\n')
    }
  }
  // Not present — insert just before the closing fence.
  lines.splice(end, 0, line)
  return lines.join('\n')
}

/**
 * The `updated:` bump for `trddgrep edit`, as a `replaceAtLines` `deriveEdits` hook
 * (TRDD-76GAIRQV). TRDD rule 7: an edit that changes what a card asserts bumps
 * `updated:`; `set`, `append` and `check-box` already do, and `edit` was the one write
 * verb that did not. It returns a LineEdit instead of writing, so the bump is applied
 * under the SAME lock, against the SAME read, in the SAME atomic write as the edit.
 *
 * The new line comes from `setFrontmatterField` with the caller's `isoLocal().iso`, the
 * helper and timestamp `set`/`append`/`check-box` use, so the four verbs cannot drift.
 *
 * Returns no edit when:
 * - no caller edit changes a byte (an identity `--replace` writes nothing, and a bump
 *   would turn that no-op into a write);
 * - a caller edit targets the `updated:` line, or rewrites a frontmatter line INTO an
 *   `updated:` line. The caller's value wins, untouched, so the card never carries two
 *   conflicting values (TRDD-76GAIRQV box (b), decided: caller wins, no extra bump).
 * A card with no frontmatter or no `updated:` field is REFUSED, not silently skipped:
 * inserting the field would shift every line number the caller read. `--no-bump` (or
 * `trddgrep set <id> updated <iso>` first) is the way through.
 */
export function updatedBumpEdits(iso: string): (ctx: { lines: readonly string[]; edits: readonly LineEdit[] }) => LineEdit[] {
  return ({ lines, edits }) => {
    const after = (e: LineEdit): string | undefined => {
      const before = lines[e.line - 1]
      return before === undefined || e.expectBlank ? undefined : before.replace(e.expect, () => e.replace)
    }
    // A stale edit changes nothing here; PASS 1 refuses it anyway, so no bump is lost.
    const changes = edits.some((e) => (e.expectBlank ? lines[e.line - 1] !== undefined : after(e) !== lines[e.line - 1]))
    if (!changes) return []
    let bumped: string[]
    try {
      bumped = setFrontmatterField(lines.join('\n'), 'updated', iso).split('\n')
    } catch (err) {
      if (err instanceof NoFrontmatterError) {
        throw classedError('RULE', `cannot bump \`updated:\`: ${err.message}. Pass --no-bump for a raw edit.`)
      }
      throw err
    }
    if (bumped.length < lines.length) {
      throw classedError(
        'RULE',
        'cannot bump `updated:`: its value stands on more than one line. ' +
          `Run \`${toolCommand('trddgrep')} set <id> updated <iso>\` first, or pass --no-bump.`,
      )
    }
    if (bumped.length !== lines.length) {
      throw classedError(
        'RULE',
        'cannot bump `updated:`: the card has no `updated:` field, and inserting one would shift the lines you read. ' +
          `Pass --no-bump, or run \`${toolCommand('trddgrep')} set <id> updated <iso>\` first.`,
      )
    }
    const at = bumped.findIndex((l, k) => l !== lines[k])
    if (at === -1) return [] // already carries this very timestamp
    const fenceEnd = lines.findIndex((l, k) => k > 0 && l.trimEnd() === '---')
    const callerOwnsUpdated = edits.some(
      (e) => e.line === at + 1 || (e.line - 1 < fenceEnd && /^updated:/.test(after(e) ?? '')),
    )
    if (callerOwnsUpdated) return []
    return [{ line: at + 1, expect: lines[at], replace: bumped[at] }]
  }
}

/** Remove a field with its whole value from the frontmatter, if present (no-op otherwise). */
export function removeFrontmatterField(content: string, field: string): string {
  const lines = content.split('\n')
  const isFence = (l: string | undefined): boolean => l !== undefined && l.replace(/^\uFEFF/, '').trimEnd() === '---'
  if (!isFence(lines[0])) return content
  const re = new RegExp(`^${escapeRe(field)}:`)
  const end = lines.findIndex((l, i) => i > 0 && isFence(l))
  const at = lines.findIndex((l, i) => i > 0 && i < end && re.test(l))
  if (at > 0) lines.splice(at, spreadRows(lines, at, end))
  return lines.join('\n')
}

/**
 * Append one entry to the `## Approval log` section, creating the section at EOF
 * when it does not exist.
 *
 * The log is the LAST section by convention, but convention is not a guarantee:
 * a TRDD may carry `## Notes and lessons learned` after it, and at least one in
 * this corpus does. Appending at end-of-file would then file the approval entry
 * under whatever section happens to be last — silently, since both are prose. So
 * the entry is inserted at the end of the log's OWN section (before the next `## `
 * heading), after its last non-blank line so the blank separator survives.
 */
export function appendApprovalLog(content: string, logLine: string): string {
  return appendToSection(content, '## Approval log', logLine)
}

/**
 * The closing part of an Approval log line for a caller's reason: " <reason>." (a leading space, then the reason with
 * exactly one period at its end), or '' when there is no reason. WHY (TRDD-29ZW792X): each builder used to paste the
 * reason raw and add its own "." itself, so a reason already ending in "." came out as ".." on archive, promote and
 * refuse, while a column move added no period at all. Every builder goes through here, so every move's line has one
 * shape. A reason that already ends in "." keeps it; any other reason gets exactly one appended.
 */
export function reasonTail(text: string): string {
  const reason = text.trim()
  if (reason === '') return ''
  return ` ${reason.endsWith('.') ? reason : `${reason}.`}`
}

/**
 * Append one line to the END of a named `## ` section, creating the section at EOF when
 * it does not exist (TRDD-I8UC56GZ — this is `appendApprovalLog` generalized, and that
 * function is now a one-line wrapper so there is one implementation, not two).
 *
 * WHY IT EXISTS AS A VERB. Appending to a section had no tool, so the workaround was
 * `edit --at-line N --expect <some existing line> --replace <that same line + the new
 * text>` — a line number and a whole line of context standing in for "put this at the end
 * of that section". It is CAS-guarded and therefore safe, but it is a proxy operation,
 * and it was performed four times in the session that wrote this. The heading is the
 * address the caller actually means.
 *
 * The insertion point is the section's own end, backing up over trailing blanks, NOT
 * end-of-file: a TRDD may carry `## Notes and lessons learned` after its log, and at
 * least one in this corpus does, so appending at EOF would silently file the entry under
 * whatever section happens to be last.
 */
/**
 * The `## STATE` heading, matched loosely enough to accept the real spellings this corpus
 * carries (measured 2026-09-24 across `design/`, `.claude/local/design/` and the janitor
 * plugin's own `design/`: `## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative;
 * supersedes the body) — <date>` and ~19 sibling variants, all of them `## ⏵? STATE`
 * followed by a space, an em dash, or end of line) while refusing every near-miss: `##
 * STATE-notes`, `## Statement of work`, and `### STATE` (heading level 3) must NOT match
 * (#167). Anchored at line start; STATE must be followed by anything that is not a word
 * character or a hyphen, so a heading that merely STARTS WITH the same five letters is a
 * different heading, not an alias hit. Shared with `show`'s STATE-block extraction in
 * scripts/trddgrep.mjs so the two only ever agree by construction.
 */
// #167 follow-up: `(?![\w-])` alone only excludes a word char or hyphen DIRECTLY after
// "STATE" — it does not exclude "STATE UPDATE" (a real, later, non-canonical heading;
// see design/archived/TRDD-20260826_044718+0200-3GU9V70H-…), whose "STATE" is followed
// by a space then a word. Real STATE files carry only "STATE" bare, or "STATE — <rest>"
// (mixed-case, `⏵` optional). The trailing lookahead pins that: after "STATE", once
// optional spaces are skipped, the line must either end or continue with an em dash —
// never another word — so "STATE UPDATE" no longer matches the alias.
export const STATE_HEADING_SOURCE = String.raw`^##[ \t]*⏵?[ \t]*STATE(?![\w-])(?![ \t]+\w)`

/** True when `heading` (with or without a `## ` prefix) is exactly the bare word "state" —
 * the one heading callers may address by name instead of its dated, marker-carrying text. */
function isStateAlias(heading: string): boolean {
  return heading.replace(/^##\s*/, '').trim().toLowerCase() === 'state'
}

/** Every `## ` heading line in `content`, verbatim (for a "no such section" error message). */
export function existingSectionHeadings(content: string): string[] {
  const lines = content.split('\n')
  return lines.slice(headerBodyStart(lines)).filter((l) => /^##\s+\S/.test(l.trimEnd())).map((l) => l.trim())
}

/** Locate the line index of `heading`'s `## ` section, honoring the STATE alias (#167).
 * Every other heading matches by exact text, case-insensitive — the STATE alias is the one
 * heading a caller may address without typing its dated, marker-carrying full text. */
function findHeadingLine(lines: string[], heading: string): number {
  // The search starts AFTER the header (TRDD-T4UITTAJ): a `## …` comment inside it is not a section.
  const from = headerBodyStart(lines)
  // TRDD-GJDICB30: a heading spelled inside a fenced code block (an example) is text, not a section.
  const fenced = sectionFenceMask(lines)
  const body = lines.slice(from).map((l, i) => (fenced[from + i] ? '' : l))
  let at: number
  if (isStateAlias(heading)) {
    const re = new RegExp(STATE_HEADING_SOURCE, 'i')
    at = body.findIndex((l) => re.test(l.trimEnd()))
  } else {
    // TRDD-GJDICB30 gap 1: runs of white space inside a heading do not make a different heading, so '## Approval  log' finds the real log
    // (with --create it used to add a second, look-alike section).
    const norm = (s: string): string => s.trim().replace(/\s+/g, ' ').toLowerCase()
    const wanted = norm(heading.startsWith('## ') ? heading : `## ${heading}`)
    at = body.findIndex((l) => norm(l) === wanted)
  }
  return at === -1 ? -1 : from + at
}

export function appendToSection(content: string, marker: string, logLine: string): string {
  // THROWING BACKSTOP (TRDD-BIARK6KN): the verbs refuse these with a 400 before any move or write; this stops a caller that skips them from landing a second log
  // bullet or a header line. The heading is judged like a header value; the line is log text, so a tab is allowed. No in-repo caller passes a multi-line value.
  for (const [label, text, allowTab] of [['section heading', marker, false], ['log line', logLine, true]] as const) {
    const unsafe = findUnsafeText(text, { allowTab })
    if (unsafe) throw classedError('USAGE', `refusing to append: the ${label} holds ${unsafe}; it must be one line of plain text`)
  }
  const lines = content.split('\n')
  const start = findHeadingLine(lines, marker)

  if (start === -1) {
    // #167: `appendTrddSection` (the CLI `append` verb) refuses an unmatched heading itself unless --create is given; the log writers of the
    // other verbs make the section.
    // WHY (#39): the STATE alias addresses the canonical STATE block (see findHeadingLine), so
    // CREATING it must mint that block's real heading. A bare `## STATE` is a DIFFERENT heading
    // the alias also matches, so the card would end up with a second, non-canonical STATE section.
    // Every other marker is still created verbatim (an ordinary `## Notes` stays `## Notes`).
    const state = isStateAlias(marker)
    const canonicalMarker = state
      ? `## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — ${isoLocal().iso.slice(0, 10)}`
      : marker.startsWith('## ') ? marker : `## ${marker}`
    // WHY (#27, #33): the TRDD rules put the STATE block right after the title (step 10), and
    // the `## Approval log` is an append-only trailer that must stay last. Appending every new
    // section at EOF put STATE below the log and below unrelated sections, which a harness
    // review then flagged as a rule violation. So: STATE goes after the lead (the H1 title and
    // any paragraph before the first `## ` heading), and any other marker goes at EOF unless
    // the Approval log is the last section, in which case it goes just before it.
    // WHY headerBodyStart (TRDD-T4UITTAJ): a header comment can be spelled `## …`; no heading search may see a header line.
    const from = headerBodyStart(lines)
    // TRDD-XR2TYSMX: a line inside a fenced block that looks like a heading starts no section, so none is put before or after it.
    const fencedHere = sectionFenceMask(lines)
    const startsSection = (l: string, i: number): boolean => i >= from && !fencedHere[i] && l.startsWith('## ')
    const firstSection = lines.findIndex((l, i) => i > 0 && startsSection(l, i))
    if (state) {
      const leadEnd = firstSection === -1 ? lines.length : firstSection
      let at = leadEnd
      while (at > Math.max(1, from) && lines[at - 1].trim() === '') at--
      lines.splice(at, 0, '', canonicalMarker, '', logLine, ...((lines[at] ?? '').startsWith('## ') ? [''] : []))
      return lines.join('\n')
    }
    const sep = content.endsWith('\n') ? '' : '\n'
    const lastSection = lines.reduce((acc, l, i) => (startsSection(l, i) ? i : acc), -1)
    if (lastSection !== -1 && /^##\s+approval log\s*$/i.test(lines[lastSection].trim())) {
      // WHY (issue 54): the Approval log heading must keep one blank line above it, so the new entry is not glued to the heading.
      const above = lines.slice(0, lastSection)
      if (above.length > 0 && above[above.length - 1].trim() !== '') above.push('')
      return `${above.join('\n')}\n${canonicalMarker}\n\n${logLine}\n\n${lines.slice(lastSection).join('\n')}`
    }
    return `${content}${sep}\n${canonicalMarker}\n\n${logLine}\n`
  }

  // The section ends at the next `## ` heading outside a fenced code block (TRDD-GJDICB30), or at EOF.
  const fencedAll = sectionFenceMask(lines)
  let end = lines.length
  for (let i = start + 1; i < lines.length; i++) {
    // A level-1 heading ends the section too (TRDD-GJDICB30 gap 1): text after it is not part of this section. A `###` subheading does not.
    if (!fencedAll[i] && /^#{1,2} /.test(lines[i])) {
      end = i
      break
    }
  }
  // Back up over the section's trailing blank lines so the entry lands directly
  // under the last existing entry rather than after the separator.
  let insertAt = end
  while (insertAt > start + 1 && lines[insertAt - 1].trim() === '') insertAt--

  // Issue 54: with no blank line before the Approval log, the entry would be glued to that heading.
  const gluedToLog = /^##\s+approval log\s*$/i.test((lines[insertAt] ?? '').trim())
  lines.splice(insertAt, 0, logLine, ...(gluedToLog ? [''] : []))
  return lines.join('\n')
}

// ── mutations ────────────────────────────────────────────────────────────────

/**
 * The place of a file as git has to be told it (TRDD-DIBCTHZJ): the real folder, to run git in, and the real path. `design/`, or one zone of
 * it, can be a link into a subfolder of a repository, and git refuses a path spelled through such a link as outside of the repository;
 * `design/` can also be a repository of its own, which a git that runs in the folder above does not see.
 */
function gitPlace(filePath: string): { dir: string; name: string; full: string } {
  const dir = fs.realpathSync(path.dirname(filePath))
  const name = path.basename(filePath)
  return { dir, name, full: path.join(dir, name) }
}

/** The top of the work tree that holds this folder; null when no repository does. Every other answer of git is thrown. */
function gitTop(dir: string): string | null {
  try {
    const top = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: dir, encoding: 'utf-8', stdio: 'pipe', env: { ...process.env, LC_ALL: 'C' } })
    return fs.realpathSync(top.replace(/\r?\n$/, ''))
  } catch (err) {
    if (/not a git repository/.test(String((err as { stderr?: string }).stderr ?? ''))) return null
    throw err
  }
}

/** Whether these two real folders lie in one repository. Two that lie side by side do, when neither is one of its own, and git is not asked. */
function inOneRepository(one: string, other: string): boolean {
  if (path.dirname(one) === path.dirname(other) && ![one, other].some((dir) => fs.existsSync(path.join(dir, '.git')))) return true
  return gitTop(one) === gitTop(other)
}

/**
 * Does git follow this file? false for an untracked or ignored file and for a folder that is no repository. Every other answer of git is
 * thrown: taken for "untracked" (TRDD-6LLCO347), a move went on as a plain rename and nothing was staged. Without a git program a LOCAL
 * card is taken as untracked, by its name. One that git follows against the rule (lint: LOCAL-CARD-TRACKED) is then moved unstaged.
 */
function gitTracks(filePath: string): boolean {
  try {
    execFileSync('git', ['ls-files', '--error-unmatch', '--', path.basename(filePath)], { cwd: gitPlace(filePath).dir, stdio: 'pipe', env: { ...process.env, LC_ALL: 'C' } })
    return true
  } catch (err) {
    const { status, code, stderr } = err as { status?: number | null; code?: string; stderr?: Buffer }
    if (status === 1 || /not a git repository/.test(String(stderr ?? ''))) return false
    if (code === 'ENOENT' && isLocalScopeName(filePath)) return false
    // No git installed: only a .git folder or file above the card says there is a repository to keep in step.
    let dir = gitPlace(filePath).dir
    while (code === 'ENOENT' && !fs.existsSync(path.join(dir, '.git'))) {
      if (dir === path.dirname(dir)) return false
      dir = path.dirname(dir)
    }
    throw err
  }
}

/** `git mv` of a followed file. git can rename the file and then fail to write the index, so a failure puts the file back: nothing changed. */
function gitMove(from: string, to: string): void {
  const source = gitPlace(from)
  try {
    execFileSync('git', ['mv', source.full, gitPlace(to).full], { cwd: source.dir, stdio: 'pipe' })
  } catch (err) {
    if (!fs.existsSync(from) && fs.existsSync(to)) fs.renameSync(to, from)
    throw err
  }
}

/** Why git did not do it, on one line, and what to do. */
function gitWords(err: unknown): string {
  if ((err as { code?: string }).code === 'ENOENT') return 'No git program was found, so it cannot be told whether git follows this card. Install git or put it on PATH, then run the command again'
  return `git says: ${oneLine(String((err as { stderr?: Buffer }).stderr ?? '') || (err as Error).message)} Put right what git names, then run the command again`
}

/** The one line for a move that git made and could not stage (TRDD-6LLCO347). The move is done, so the verb succeeds and says this. */
function unstagedWarning(filePath: string): string {
  return `the card moved, but git could not stage its changed fields. Stage them before you commit: git -C ${shellQuote(path.dirname(filePath))} add -- ${shellQuote(path.basename(filePath))}`
}

/**
 * Move a TRDD file between zone folders: `git mv` (history-preserving) for a file git follows, a plain rename for any other. A git that
 * fails on a followed file refuses the move with its own words, before the file is touched.
 * Reports whether the rename went through git, because only then is the file in
 * the index and only then may its post-move edit be staged (see `stageMovedFile`).
 */
function moveZone(
  designDir: string,
  from: ParsedTrdd,
  toZone: TrddZone,
): { toPath: string; tracked: boolean } | { refusal: string } {
  const toDir = path.join(designDir, toZone)
  fs.mkdirSync(toDir, { recursive: true })
  const toPath = path.join(toDir, path.basename(from.filePath))
  // WHY the existence check (TRDD-HTWXJ3HD): renameSync would silently OVERWRITE the card already there.
  if (fs.existsSync(toPath)) {
    throw new Error(`the destination ${path.basename(toPath)} already exists — refusing to overwrite it`)
  }
  try {
    // A zone that is a link into another repository, or into none, cannot be reached by a `git mv`: that move is a plain rename, as for an
    // untracked file.
    if (gitTracks(from.filePath) && inOneRepository(gitPlace(from.filePath).dir, gitPlace(toPath).dir)) {
      gitMove(from.filePath, toPath)
      return { toPath, tracked: true }
    }
  } catch (err) {
    return { refusal: `git could not move ${path.relative(designDir, from.filePath)}, so nothing was moved or changed. ${gitWords(err)}` }
  }
  fs.renameSync(from.filePath, toPath)
  return { toPath, tracked: false }
}

/**
 * Re-stage a file that `git mv` moved and `editAt` then rewrote.
 *
 * `git mv` renames the INDEX ENTRY: it carries over the blob already staged for
 * the old path (HEAD's, since nothing was staged) and never re-reads the working
 * tree. Every lifecycle verb below moves BEFORE it edits, so the content change
 * lands in the working tree only — unstaged, by construction, on every call. A
 * caller that then commits the index records a `rename (100%)` carrying none of
 * the edit. That has bitten this corpus three times; the durable fix belongs here,
 * not in the discipline of whoever commits next.
 *
 * Only ever called when `git mv` succeeded, so this updates an entry git already
 * tracks. It must never begin tracking a file git was not following: an untracked
 * TRDD is an anomaly for the caller to notice, not for this module to silently
 * resolve by adding it to someone's next commit. `git add -u` ENFORCES THAT BY
 * CONSTRUCTION — it updates only paths git already tracks, and REFUSES (exit 128,
 * "pathspec did not match any file(s) known to git") on a path it does not — so the
 * guarantee does not rest on the caller's discipline. A plain `git add` would have
 * STARTED tracking such a file, which is exactly what the invariant forbids.
 *
 * THE FAILURE IS REPORTED, NOT SWALLOWED. It used to be swallowed HERE, which made
 * the compensation written for it unreachable: the one caller that HAS an undo (the
 * title rename) wraps this call in a try whose catch reverses the rename, and a
 * swallowed `git add` failure never reached that catch — so the half-applied state
 * the catch exists to prevent (the card renamed and carrying the new content while
 * the index held the OLD blob at the NEW path) was precisely what the failure
 * produced. The caller decides what a failure means: the rename path treats it as
 * fatal and undoes the rename; the zone-move paths have no undo for the index and
 * keep their existing behaviour.
 *
 * Returns true when the file is staged, false when the `git add` failed.
 */
function stageMovedFile(filePath: string): boolean {
  try {
    const { dir, name } = gitPlace(filePath)
    execFileSync('git', ['add', '-u', '--', name], {
      cwd: dir,
      stdio: 'pipe',
    })
    return true
  } catch {
    return false
  }
}

/**
 * The new filename for a card whose TITLE changed — the identifying part of the name
 * preserved VERBATIM, only the slug tail re-derived from the new title.
 *
 * Returns null when the card's current name is not a TRDD filename the grammar
 * recognises. That is not a shape a card can have (the store resolves cards through
 * the same grammar), but a rename that cannot preserve the identifying part must not
 * guess one — the caller refuses instead, because a wrong id segment would make the
 * card unreachable by every id-based query while still being on disk.
 */
function renamedTrddPath(trdd: ParsedTrdd, newTitle: string): string | null {
  const base = path.basename(trdd.filePath)
  const parts = splitTrddFilename(base)
  if (!parts) return null
  const slug = trddSlugFromTitle(newTitle)
  // TRDD-HTWXJ3HD: parts.suffix is the `_localscope` of a LOCAL card name ("" otherwise). The title slug never carries it, so a rename that
  // dropped it would turn a gitignored card into a tracked one.
  const nextName = `${parts.prefix}${slug}${parts.suffix}.md`
  return path.join(path.dirname(trdd.filePath), nextName)
}

/**
 * Sync a card's BODY H1 to its new title.
 *
 * WHY. The create path writes the body's first line as `# <title>`
 * (`lib/trdd-create.ts`), so a card's H1 and its frontmatter title are two statements of
 * the same thing. When `set <id> title …` rewrote only the frontmatter, the card's
 * heading kept saying the OLD title — and a reader who opens the card sees the heading,
 * not the frontmatter. Renaming the FILE alone would have left the same defect in a
 * new place: the name says the new title, the heading says the old one.
 *
 * WHAT IT MATCHES, and why not more. The H1 is rewritten ONLY when it is EXACTLY
 * `# <the previous title>` — the shape the create path mints. A card whose heading is a
 * DIFFERENT sentence (40 of the live corpus prefix the id: `# TRDD-8e8be91a — Upstream
 * AMP Sync …`; many more are a summary the author wrote) is left ALONE: an author's
 * prose heading is not a mirror of the title, and rewriting it would destroy prose.
 *
 * THE FIGURES BELOW ARE A MEASUREMENT, NOT A CONSTANT. Over the 766 cards in
 * `design/{tasks,proposals,archived}` on 2026-10-20: 367 carry a first non-blank body
 * line that is EXACTLY `# <title>`, and 399 carry one that is not — of those 399, 259
 * open with a `# ` in another shape, 137 with a `## ` section, and 3 with neither a
 * heading nor a blank line. The two shapes are distinguishable, so the rule is decidable
 * rather than a guess. THE CORPUS GROWS, SO THESE NUMBERS DRIFT: they are dated on
 * purpose, and a reader who counts a different number is looking at a LATER corpus, not
 * at a wrong measurement. Re-derive them from the corpus, not from this comment.
 *
 * A card that opens with a `## ` section (137 of the 399 above) is left alone too: there
 * is nothing to sync, and inventing a heading would change the card's structure rather
 * than its title. "NO H1 AT ALL" IS A DIFFERENT STATE, AND IT IS NOT ONE THIS CORPUS
 * HAS: every one of the 766 cards measured opens with a non-blank line, so the count of
 * cards with no first non-blank body line is ZERO.
 */
function syncBodyH1(content: string, oldTitle: string, newTitle: string): string {
  if (!oldTitle || oldTitle === newTitle) return content
  const end = content.indexOf('\n---', 4)
  if (!content.startsWith('---') || end < 0) return content
  const body = content.slice(end + 4)
  // The first NON-BLANK line of the body, and its offset in the original string.
  const lines = body.split('\n')
  let idx = -1
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim() === '') continue
    idx = i
    break
  }
  if (idx < 0) return content
  if (lines[idx] !== `# ${oldTitle}`) return content
  lines[idx] = `# ${newTitle}`
  return content.slice(0, end + 4) + lines.join('\n')
}

/**
 * Rename a card's file IN PLACE: `git mv` for a file git follows, so the history follows the card, a plain rename for any other. It asks git
 * as `moveZone` does (TRDD-6LLCO347): a git that fails on a followed file refuses the rename with its own words, and nothing changes.
 *
 * The destination is checked here again, because a rename that overwrites it would destroy a card: the caller's check is not atomic with
 * this call.
 */
function renameTrddFile(fromPath: string, toPath: string): { tracked: boolean } {
  if (fs.existsSync(toPath)) {
    throw new Error(`the destination ${path.basename(toPath)} already exists — refusing to overwrite it`)
  }
  try {
    if (gitTracks(fromPath)) {
      gitMove(fromPath, toPath)
      return { tracked: true }
    }
  } catch (err) {
    throw new Error(`git could not rename it, so nothing was changed. ${gitWords(err)}`)
  }
  fs.renameSync(fromPath, toPath)
  return { tracked: false }
}

/**
 * Reverse a {@link renameTrddFile}. Called when the content write that was supposed to
 * follow the rename failed, or when the index re-stage that was supposed to follow the
 * content write failed, so the card does not carry a NEW title under its OLD name (or,
 * worse, a NEW title with no name at all).
 *
 * IT RESTORES THE BYTES TOO, NOT ONLY THE PATH. The content write lands in the
 * WORKING TREE before the index re-stage runs, so undoing the PATH alone would leave
 * the card sitting under its old name while its frontmatter and its H1 already carry
 * the new title — a half-applied card in a different shape, and the exact state the
 * rename path's own comment forbids. `originalContent` is the pre-operation bytes; when
 * it is supplied they are written back after the path is restored, so the card ends up
 * byte-identical to how it started.
 *
 * The bytes are restored ONLY IF THE FILE ACTUALLY MOVED BACK. The reversal itself is
 * best-effort — the same reason {@link undoMoveZone} is — and when it fails the card is
 * still at the new path; writing the old bytes to the old path then would leave TWO
 * cards where there was one, which is worse than the half-applied card.
 *
 * Best-effort by construction, for the same reason {@link undoMoveZone} is: if the
 * reversal itself fails there is nothing further this process can do, and the ORIGINAL
 * error is the one worth propagating.
 */
function undoRenameTrddFile(
  fromPath: string,
  toPath: string,
  tracked: boolean,
  originalContent?: string,
): void {
  try {
    if (tracked) gitMove(toPath, fromPath)
    else fs.renameSync(toPath, fromPath)
  } catch {
    try {
      fs.renameSync(toPath, fromPath)
    } catch {
      /* nothing left to try — the caller's error is the real failure */
    }
  }
  // The bytes go back with the path — see the note above. A card restored to its old
  // PATH while carrying its new TITLE is still a half-applied card.
  if (originalContent !== undefined && fs.existsSync(fromPath)) {
    try {
      writeDocumentSync(fromPath, originalContent)
    } catch {
      /* the path is restored; the caller's error is the real failure */
    }
  }
}

/**
 * Run `fn` holding the TRDD's identity lock (TRDD-D7KVF4HQ).
 *
 * WHY EVERY VERB BELOW IS ASYNC. Design folders are symlinked between agents
 * working the same project, so N agents in N processes edit one corpus, and until
 * this landed nothing serialised them. The cross-process lock (`withJsonLock`, a
 * `mkdir` lock DIRECTORY) is async, and `lib/file-lock.ts::withLock` — the sync-ish
 * alternative — is a PROCESS-LOCAL Map+Set that its own header (REG-MIN-05)
 * documents as no protection against exactly this. A sync `mkdirSync` spin-wait was
 * considered and REJECTED: it blocks the Node event loop for the whole process, and
 * three of these callers are server route handlers.
 *
 * WHY THE LOCK WRAPS THE WHOLE VERB, `findTrdd` INCLUDED. A lifecycle transition is
 * find → `git mv` → edit → stage, and those must be ONE atomic unit: a peer that
 * moves the card between our find and our move leaves us editing a path that no
 * longer holds it. Locking only the write would serialise the harmless half.
 *
 * WHY THE KEY IS THE ID AND NOT THE PATH. The verb MOVES the file, so a path-keyed
 * lock is taken on `proposals/X.md` by one writer and `tasks/X.md` by another — two
 * locks, zero exclusion, both looking correct from inside. See `documentLockKey`.
 */
/**
 * The lock key for one TRDD, from any spelling of its id.
 *
 * EXPORTED so a test can compare it against the one `trddgrep edit` computes through
 * `documentLockKeyFor`. That comparison cannot be written any other way: an expectation
 * that RE-IMPLEMENTS the normalization passes with the normalization deleted (measured —
 * the first version of that test did exactly this and its neuter reddened nothing).
 *
 * NORMALIZE, or the key depends on how the CALLER happened to spell the id. Lookups here
 * are case-INSENSITIVE and legacy lowercase ids are permanently valid (the IND base: they
 * are cited in immutable commit subjects, and were measured at 76% of one live board), so
 * `abcd1234` and `ABCD1234` reach the SAME card and without this produce two lock
 * directories. That also makes this byte-identical to the CLI's key, which is what stops
 * `trddgrep edit` and the API routes from racing on one document.
 *
 * ⚠ THE CASE VARIANT IS INVISIBLE ON macOS AND REAL ON LINUX. APFS is case-INSENSITIVE, so
 * `mkdir .trdd-lock-abcd1234` beside an existing `.trdd-lock-ABCD1234` returns EEXIST and
 * the two keys accidentally collide into one working lock — verified with a bare `mkdir`.
 * On ext4 they are two directories and two writers proceed at once. So a behavioural test
 * of this on a dev Mac cannot fail, and its passing says nothing about CI. That is why the
 * guard is pinned on the KEY rather than on an observed block.
 */
export function trddLockKey(designDir: string, id: string): string {
  return documentLockKey(designDir, 'trdd', TRDD_KIND.normalizeId(id))
}

/**
 * EXPORTED so a CALLER can widen the critical section to include the DECISION that
 * authorised the write (TRDD-6D6SQNI6) — the verbs below lock their own write, which
 * does not cover an authorization computed before the verb was ever called.
 *
 * Nesting this is safe, and that is a MEASURED fact rather than a reading: `withJsonLock`
 * is reentrant through an `AsyncLocalStorage` held-set keyed on the exact lock-key string,
 * and `trddLockKey` NORMALIZES the id — so an outer acquisition here and the inner one
 * inside every verb collapse to one string and the inner call runs directly instead of
 * waiting on a lock its own chain already holds. Measured both arms: a nested re-acquire
 * completes, and a SIBLING async context on the same key blocks until release (without
 * that second arm, the first passes just as well against a lock that excludes nobody).
 */
export function withTrddLock<T>(designDir: string, id: string, fn: () => T | Promise<T>): Promise<T> {
  return withJsonLock(trddLockKey(designDir, id), async () => fn())
}


/**
 * The on-touch migration the approval rules mandate: `approval-tier: N` (retired) →
 * `min-approval-requirement: <title>` (TRDD-I8UC56GZ).
 *
 * WHY ON TOUCH AND NOT IN `trddgrep fix`. The rule says migrate "on next touch, never in
 * a mass rewrite", and `fix` is exactly a mass rewrite — it sweeps the whole corpus. So
 * the migration lives on the WRITE paths instead: a card being transitioned is, by
 * definition, being touched. 82 cards carried the legacy field at the time this landed
 * and they migrate one at a time, as work reaches them, which is what the rule asks for.
 *
 * It REFUSES the ambiguous case rather than guessing. Both fields present and
 * DISAGREEING is `APPROVAL-FIELD-CONFLICT`, an ERROR the doctor marks non-autofixable
 * precisely because picking a side silently would hand two readers different required
 * approvers for the same card; an undecodable number is left for a human. Only the two
 * unambiguous shapes are rewritten: a lone legacy number, and a pair that already agree.
 *
 * `updated:` is deliberately NOT bumped by this — it changes no fact the card asserts,
 * only the spelling of one, and the board sorts on `updated:`.
 */
export function migrateLegacyApprovalTier(content: string): { content: string; migrated: string | null } {
  const end = content.indexOf('\n---', 4)
  if (!content.startsWith('---') || end < 0) return { content, migrated: null }
  const head = content.slice(0, end)
  const tierLine = head.match(/^approval-tier:[ \t]*(.*)$/m)
  if (!tierLine) return { content, migrated: null }
  const decoded = TIER_TO_REQUIREMENT[tierLine[1].trim()]
  if (!decoded) return { content, migrated: null }
  const declared = (head.match(/^min-approval-requirement:[ \t]*(.*)$/m)?.[1] ?? '').trim()
  if (declared && declared !== decoded) return { content, migrated: null }

  // Drop the legacy line, keeping the rest of the block byte-identical.
  let next = content.replace(/^approval-tier:[ \t]*.*\n/m, '')
  if (!declared) next = setFrontmatterField(next, 'min-approval-requirement', decoded)
  return { content: next, migrated: decoded }
}

function renderTrddEdit(source: string, edits: Array<[string, string | null]>, logLine: string): string {
  let content = migrateLegacyApprovalTier(source).content
  // A `null` value removes the field (TRDD-QZCMPB3C): an empty value would leave a trailing space.
  for (const [k, v] of edits) content = v === null ? removeFrontmatterField(content, k) : setFrontmatterField(content, k, v)
  return appendApprovalLog(content, logLine)
}

function editAt(filePath: string, edits: Array<[string, string | null]>, logLine: string): void {
  const source = fs.readFileSync(filePath, 'utf-8')
  const next = renderTrddEdit(source, edits, logLine)
  // THE THROWING BACKSTOP of the header guard (TRDD-BIARK6KN): every verb that reaches here has already judged and returned a 409.
  const why = headerWriteRefusal(source, next, filePath, { writes: edits }, 'verb')
  if (why) throw classedError('RULE', `refusing the write: ${why}`)
  writeDocumentSync(filePath, next)
}

/**
 * Reverse a {@link moveZone}. Called only when the edit that was supposed to follow it
 * failed, so the card does not stay in a zone whose column it never got.
 *
 * Best-effort by construction: if the reversal itself fails there is nothing further this
 * process can do, and the ORIGINAL error is the one worth propagating.
 */
function undoMoveZone(fromPath: string, toPath: string, tracked: boolean): void {
  try {
    if (tracked) gitMove(toPath, fromPath)
    else fs.renameSync(toPath, fromPath)
  } catch {
    // `git mv` can refuse for reasons a plain rename does not care about; the file being
    // back in its old zone matters more than the index entry, which a later status shows.
    try {
      fs.renameSync(toPath, fromPath)
    } catch {
      /* nothing left to try — the caller's error is the real failure */
    }
  }
}

/**
 * `editAt` on a file `moveZone` has ALREADY moved — restoring the move if the edit throws.
 *
 * Every lifecycle verb moves the file BEFORE rewriting its frontmatter, and
 * `setFrontmatterField` now THROWS on a card with no usable `---` fence — a shape that
 * demonstrably occurs, since `trdd-doctor` carries a repair for it ("added a full
 * frontmatter (was: none)"). Without this compensation the throw escaped the lock AND the
 * route (no try/catch at `approve/route.ts:67`): the API 500'd, and the card was left in
 * the NEW zone still declaring its OLD column, with the rename staged. Every retry then
 * failed the zone guard — "Only a proposal can be approved; X is in tasks" — permanently,
 * so a merely malformed card became unrecoverable without a hand edit.
 *
 * A partial mutation that reports failure is recoverable; one that leaves the store in a
 * state no retry can reach is not.
 */
function editAfterMove(
  designDir: string,
  originalPath: string,
  newPath: string,
  tracked: boolean,
  edits: Array<[string, string | null]>,
  logLine: string,
): void {
  try {
    editAt(newPath, edits, logLine)
  } catch (err) {
    undoMoveZone(originalPath, newPath, tracked)
    throw err
  }
}

/**
 * The retired `approval-tier: N` decoded to the ladder title, for the LOG LINE
 * only (never written as a card field). An absent requirement emits nothing — the
 * log records what the card DECLARED, not the authz default of `manager`.
 */
const LEGACY_TIER_LABEL: Record<string, string> = { '0': 'none', '1': 'chief-of-staff', '2': 'manager', '3': 'user' }
function minApprovalSuffix(fm: Record<string, unknown>): string {
  const raw = fm['min-approval-requirement']
  let label = typeof raw === 'string' ? raw.trim() : ''
  if (!label) {
    const legacy = fm['approval-tier']
    const key = typeof legacy === 'number' ? String(legacy) : typeof legacy === 'string' ? legacy.trim() : ''
    label = LEGACY_TIER_LABEL[key] ?? ''
  }
  return label ? ` (min-approval-requirement: ${label})` : ''
}

/**
 * The columns that assert NO RULING HAS HAPPENED YET — the mirror of the doctor's own
 * `PENDING_COLUMNS` (lib/trdd-doctor.ts). A card in one of these carries `approved:
 * false`, and that is CORRECT: it says the work is not authorized yet.
 *
 * WHY IT IS DECLARED HERE AND NOT IMPORTED. The doctor imports the STORE, so a
 * store -> doctor import would close the cycle; the doctor imports its copy from
 * `lib/trdd-vocabulary.ts` (the leaf both can import) for exactly that reason. This
 * constant is the store's own use of the same rule, and the two are kept in step by
 * the test that asserts the approval record is never written on a pending column.
 */
// `cancelled` (TRDD-1D8GNEJM): who cancels work rules against it. Written as an approval, the archive would keep it for good.
const PENDING_COLUMNS: ReadonlySet<string> = new Set(['proposal', 'superseded', 'cancelled'])

/**
 * THE APPROVAL RECORD, when a transition NAMES an approver (ai-maestro#181).
 *
 * `approved:` / `approval-judge:` / `approval-datetime:` are ONE record, not three
 * fields: the doctor's APPROVAL-NO-JUDGE rule reads an approval nobody can attribute
 * as a broken record, and a record with no datetime says the ruling happened at no
 * particular moment. They are written together, or not at all.
 *
 * WHY IT IS NOT ALWAYS WRITTEN. Three guards, all load-bearing:
 *
 *  - NO APPROVER NAMED ⇒ no record. The trigger is the PRESENCE of an approver, never
 *    the destination column. A move that names nobody has nobody to record, and a card
 *    whose own authority already covers it is a self-mandate that needs no round-trip.
 *    (A tool that filled the field in from the destination column would stamp an
 *    approval nobody gave — the exact forge this repo keeps refusing.)
 *
 *  - A PENDING COLUMN ⇒ no record. `approved: false` is CORRECT on a card that says
 *    nobody has ruled yet, so writing `true` there would trade one contradiction for
 *    another.
 *
 *  - ALREADY APPROVED ⇒ the existing record STANDS. A card approved on 2026-01-01 and
 *    advanced next month keeps the judge and the date of THAT approval: rewriting them
 *    would erase the only record of who actually ruled. This only ever fills a record
 *    that is absent or pending, and never overwrites one that exists.
 */
function approvalRecordEdits(
  approval: { judge: string; datetime: string } | undefined,
  fm: Record<string, unknown> | undefined,
  column: string,
): Array<[string, string]> {
  if (!approval) return []
  // A card in a PENDING column asserts that nobody has ruled on it yet — `approved:
  // false` IS the correct value there (the doctor's PENDING_COLUMNS set). Writing
  // `approved: true` onto one would claim a ruling that the column says has not
  // happened, which is a NEW contradiction rather than the repair of one. So the
  // record is only ever written on a card that is past the pending columns.
  if (PENDING_COLUMNS.has(column)) return []
  // An existing approval STANDS. A card approved on 2026-01-01 and advanced next
  // month keeps the judge and the date of THAT approval: rewriting them would erase
  // the only record of who actually ruled. This only ever fills a record that is
  // absent or pending.
  const current = fm?.['approved']
  if (current === true || current === 'true') return []
  return [
    ['approved', 'true'],
    ['approval-judge', approval.judge],
    ['approval-datetime', approval.datetime],
  ]
}

/** TRDD-TP2D0KV5: null when the TRDD stands where the caller read it, else the STALE refusal. Called under the lock of the TRDD. */
export function columnChanged(trdd: Pick<ParsedTrdd, 'id' | 'column'>, expected: string | undefined): TrddResult | null {
  if (expected === undefined || trdd.column === expected) return null
  return { ok: false, status: 409, errorClass: 'STALE', error: `${trdd.id} is in ${trdd.column ? `column ${trdd.column}` : 'no column'}, not ${expected} as expected; nothing was written` }
}

/** The one wording for an approval asked of a refused proposal (TRDD-MY723WF9), so the store and the `move` verb say the same. */
export function refusedApprovalRefusal(id: string): string {
  return `${id} was refused, so it cannot be approved as it stands. Propose it again first: \`${toolCommand('trddgrep')} move ${id} proposal\`, then approve it with \`move ${id} planned\``
}

/** APPROVE / PROMOTE a proposal → planned (git mv proposals/ → tasks/). */
export function promoteTrdd(
  designDir: string,
  id: string,
  opts: { approver: string; rationale?: string; iso: string; expectColumn?: string },
): Promise<TrddResult> {
  return withTrddLock(designDir, id, async () => {
  const trdd = findTrdd(designDir, id)
  if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
  // Parse-error guard: see unparsedCardRefusal.
  const unparsed = writeRefusal(designDir, trdd, 'move')
  if (unparsed) return { ok: false, status: 409, error: unparsed }
  const moved = columnChanged(trdd, opts.expectColumn)
  if (moved) return moved
  // THE SINK CHECKS (TRDD-BIARK6KN), BEFORE moveZone below: a refusal raised after the move would leave the card in tasks/ with its old column, and every retry would then fail the zone guard.
  // approver and iso are judged raw; the rationale is log text (after trim, tab allowed).
  const unsafe = refuseUnsafe([['approver', opts.approver], ['iso', opts.iso]], [['rationale', opts.rationale]])
  if (unsafe) return unsafe
  if (trdd.zone !== 'proposals') {
    return { ok: false, error: `Only a proposal can be approved; ${trdd.id} is in ${trdd.zone}`, status: 409 }
  }
  // TRDD-MY723WF9 (owner ruling 2026-09-24): a refused proposal stays in proposals/ to be proposed again. Approved as it stands, it skipped that step.
  if (trdd.column === 'refused') return { ok: false, error: refusedApprovalRefusal(trdd.id), status: 409 }
  // Record the card's approval requirement by its TITLE, never the retired numeric
  // tier (MANAGER ruling ai-maestro#65-B1/#69; ai-maestro#66 Q9 — the read side
  // lib/trdd-authz.ts already speaks the title ladder; this is the write side).
  const reqStr = minApprovalSuffix(trdd.frontmatter)

  // The APPROVAL RECORD the governance rules define (`approved:` / `approval-judge:`
  // / `approval-datetime:`). No verb of this plugin writes an `approval-token:` (TRDD-CEZSHEZI): the record is
  // prose, and `approval-token` stays a record-only field that no generic write may set.
  const fields: Array<[string, string | null]> = [
    ['column', 'planned'],
    ['updated', opts.iso],
    ['approved', 'true'],
    ['approval-judge', opts.approver],
    ['approval-datetime', opts.iso],
    // status: tasked — the card now lives in design/tasks/ (owner ruling, TRDD-MQE5D28T);
    // always overwritten here, unlike refuseTrdd/advanceColumn's "only if missing", because
    // a promote is the one transition that actually CHANGES which zone-status applies.
    ['status', statusForZone('tasks')],
  ]
  const logLine = `- ${opts.iso} — APPROVED by ${opts.approver}${reqStr}.${reasonTail(opts.rationale ?? 'promoted proposal → planned')}`
  // 3P-FLD-203: an approved TRDD whose dependencies are still open stands in blocked, and returns to `planned` from there.
  const dependencies = await dependencyState(designDir, trdd.frontmatter ?? {})
  const dependency = dependencies ? dependencyEdits({ column: 'planned', zone: 'tasks', restore: '' }, dependencies.open) : null
  if (dependency) {
    for (const [key, value] of dependency.edits) {
      if (key === 'column') fields[0] = ['column', value]
      else fields.push([key, value])
    }
  }

  // THE HEADER GUARD (TRDD-BIARK6KN) judges the rendered card BEFORE the move: a refusal after moveZone would leave the card in tasks/.
  const source = fs.readFileSync(trdd.filePath, 'utf-8')
  const refused = headerRefusal(source, renderTrddEdit(source, fields, logLine), trdd.filePath, 'move', { writes: fields })
  if (refused) return refused
  const zoneMove = moveZone(designDir, trdd, 'tasks')
  if ('refusal' in zoneMove) return { ok: false, status: 409, errorClass: 'FAILED', error: zoneMove.refusal }
  const { toPath: newPath, tracked } = zoneMove

  editAfterMove(designDir, trdd.filePath, newPath, tracked, fields, logLine)
  // TRDD-6LLCO347: `git mv` carries the OLD content in the index, so without this the commit held an unapproved card in tasks/.
  const unstaged = tracked && !stageMovedFile(newPath)
  return { ok: true, id: trdd.id, from: 'proposals', to: 'tasks', column: dependency?.moved?.to ?? 'planned', filePath: newPath, tracked, ...(dependency?.moved ? { dependencyMove: dependency.moved } : {}), ...(unstaged ? { cleanupWarning: unstagedWarning(newPath) } : {}) }
  })
}

/**
 * REFUSE a proposal → column `refused`. NO folder move: `refused` is metadata, not
 * a zone (owner ruling 2026-09-24, TRDD-MQE5D28T) — the card stays in `proposals/`,
 * where it remains editable and may be re-proposed (`trddgrep move <id> proposal`)
 * or, at its author's own decision, archived. Neither MANAGER nor COS may archive
 * it — only the author.
 */
export function refuseTrdd(
  designDir: string,
  id: string,
  opts: { approver: string; reason?: string; iso: string; expectColumn?: string },
): Promise<TrddResult> {
  return withTrddLock(designDir, id, () => {
  const trdd = findTrdd(designDir, id)
  if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
  // Parse-error guard: see unparsedCardRefusal.
  const unparsed = writeRefusal(designDir, trdd, 'move')
  if (unparsed) return { ok: false, status: 409, error: unparsed }
  const moved = columnChanged(trdd, opts.expectColumn)
  if (moved) return moved
  // THE SINK CHECKS (TRDD-BIARK6KN): before any write; approver and iso judged raw, the reason as log text (after trim, tab allowed).
  const unsafe = refuseUnsafe([['approver', opts.approver], ['iso', opts.iso]], [['reason', opts.reason]])
  if (unsafe) return unsafe
  if (trdd.zone !== 'proposals') {
    return { ok: false, error: `Only a proposal can be refused; ${trdd.id} is in ${trdd.zone}`, status: 409 }
  }
  const reqStr = minApprovalSuffix(trdd.frontmatter)
  const fields: Array<[string, string]> = [['column', 'refused'], ['updated', opts.iso]]
  // status: proposed only when ABSENT — refuse never moves the card out of proposals/, so
  // an already-correct status is left alone (setFrontmatterField would happily overwrite a
  // value someone hand-corrected; there is nothing here that needs correcting).
  if (!trdd.frontmatter?.status) fields.push(['status', statusForZone('proposals')])
  const logLine = `- ${opts.iso} — REFUSED by ${opts.approver}${reqStr}.${reasonTail(opts.reason ?? 'refused at proposal gate')}`
  const source = fs.readFileSync(trdd.filePath, 'utf-8')
  const refused = headerRefusal(source, renderTrddEdit(source, fields, logLine), trdd.filePath, 'move', { writes: fields })
  if (refused) return refused
  editAt(trdd.filePath, fields, logLine)
  return { ok: true, id: trdd.id, from: 'proposals', to: 'proposals', column: 'refused', filePath: trdd.filePath }
  })
}

/**
 * Strip a `TRDD-` prefix, upcase, and take the first 8 chars — the corpus-wide join key.
 * Re-derived locally (not imported from `./trdd-graph`) to avoid a store→graph→store
 * cycle: `trdd-graph.ts` imports THIS module to read the corpus (same reason
 * `trdd-edit-guard.ts` re-derives its own trivial ref-parsing instead of importing it).
 */
function normalizeBlockerRef(ref: string): string {
  return ref.trim().replace(/^TRDD-/i, '').toUpperCase().slice(0, 8)
}

/** Parsed `blocked-by:` value (array or scalar string) → normalized ids, `[]` on empty/null. */
function blockedByRefs(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => normalizeBlockerRef(String(x))).filter(Boolean)
  if (typeof v === 'string' && v.trim() && v.trim().toLowerCase() !== 'null') return [normalizeBlockerRef(v)]
  return []
}

/** What a TRDD depends on and which of it is still open, or null for a header older than the `depends-on` field. */
async function dependencyState(designDir: string, fm: Record<string, unknown>): Promise<{ deps: Dependency[]; open: Dependency[] } | null> {
  if (!declaresDependencies(fm)) return null
  const { columnLookup } = await import('./trdd-dependency-lookup')
  const { deps } = dependencyList(fm['depends-on'])
  return { deps, open: openDependencies(deps, columnLookup(designDir)) }
}

const textsOf = (deps: readonly Dependency[]): string => deps.map((d) => d.text).join(', ')

/**
 * Bring every TRDD that depends on `id` up to date after `id` became completed, or stopped being so (3P-FLD-202: at every write of
 * either TRDD). Runs after the lock of `id` is released, and takes the lock of each dependent in turn, so two of these cannot wait
 * for each other. A TRDD in another root or project is not written: its own `lint` reports it and `fix` corrects it.
 */
async function refreshDependents(designDir: string, id: string, iso: string): Promise<DependentChange[]> {
  const changes: DependentChange[] = []
  for (const zone of ['tasks', 'proposals'] as const) {
    for (const file of listTrddFiles(designDir, zone)) {
      // The TRDD that was moved is written already, and may be archived for good, so one that cannot be updated is named and the next one
      // follows: stopping here reported a failure for a move that had happened, and left the others blocked (TRDD-YFM05I67).
      try {
        // A file that moved away between the listing and this read is another writer's; that writer computes it.
        if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf-8').toUpperCase().includes(id)) continue
        const change = await refreshDependent(designDir, idFromFilename(path.basename(file)) ?? '', iso, id)
        if (change) changes.push(change)
      } catch (err) {
        console.error(`trddgrep: ${path.basename(file)} was not updated after TRDD-${id}: ${oneLine((err as Error).message)}`)
      }
    }
  }
  return changes
}

function refreshDependent(designDir: string, id: string, iso: string, dependency: string): Promise<DependentChange | null> {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd || trdd.zone === 'archived') return null
    // TRDD-G2RJZ9T5: a dependent with two files is not written either, or one of the two would change without a word.
    const twice = duplicateIdRefusal(designDir, trdd.id, 'the update of blocked-by')
    if (twice) {
      console.error(`trddgrep: ${trdd.id} depends on TRDD-${dependency} and was not updated: ${twice}`)
      return null
    }
    if (trdd.parseError) {
      if (/depends-on/.test(fs.readFileSync(trdd.filePath, 'utf-8'))) console.error(`trddgrep: ${trdd.id} names TRDD-${dependency} and was not updated: ${oneLine(trdd.parseError)}`)
      return null
    }
    const state = await dependencyState(designDir, trdd.frontmatter ?? {})
    if (!state?.deps.some((d) => d.kind === 'trdd' && d.id === dependency)) return null
    const { edits, moved } = dependencyEdits(dependencyCard(trdd), state.open)
    const before = fs.readFileSync(trdd.filePath, 'utf-8')
    let content = withFields(before, edits)
    if (content === before) return null
    content = setFrontmatterField(content, 'updated', iso)
    if (moved) content = appendApprovalLog(content, `- ${iso} — column → ${moved.to}. TRDD-${dependency} changed; blocked-by is now ${dependencyValue(state.open)}.`)
    const refused = headerRefusal(before, content, trdd.filePath, 'update of blocked-by', { writes: edits })
    // The TRDD that was moved is written already, so this one is named instead of failing that move; `lint` reports it from now on.
    if (refused) {
      console.error(`trddgrep: ${trdd.id} depends on TRDD-${dependency} and was not updated: ${refused.error}`)
      return null
    }
    writeDocumentSync(trdd.filePath, content)
    return { id: trdd.id, filePath: trdd.filePath, moved }
  })
}

const dependencyCard = (trdd: ParsedTrdd) => ({
  column: trdd.column,
  zone: trdd.zone,
  restore: restorableColumn(trdd.frontmatter?.['pre-block-column']),
})

function withFields(content: string, edits: ReadonlyArray<readonly [string, string | null]>): string {
  return edits.reduce((text, [key, value]) => (value === null ? removeFrontmatterField(text, key) : setFrontmatterField(text, key, value)), content)
}

/**
 * The one lock of every write that reads the column of ANOTHER TRDD to decide this one's (TRDD-YFM05I67). Taken before the lock of a card,
 * never inside one: two writers that took them in a different order would wait for each other, so that is an error at once. Without this lock
 * two writes at once could each depend on the other, or one could wait for a TRDD that was completed meanwhile.
 */
export function withDependencyLock<T>(designDir: string, fn: () => T | Promise<T>): Promise<T> {
  const key = trddLockKey(designDir, 'DEPENDSO')
  if (!holdsJsonLock((k) => k === key) && holdsJsonLock((k) => path.basename(k).startsWith('.trdd-lock-'))) {
    return Promise.reject(new Error('the dependency lock must be taken before the lock of a TRDD, never inside it'))
  }
  return withTrddLock(designDir, 'DEPENDSO', fn)
}

/** Runs a move and, when it changed whether the TRDD is completed, updates the TRDDs that depend on it. */
function withDependents(designDir: string, id: string, iso: string, target: string | undefined, move: () => Promise<TrddResult>): Promise<TrddResult> {
  const columnNow = (): string => findTrdd(designDir, id)?.column ?? ''
  if (!SHIPPED.has(target ?? columnNow()) && !SHIPPED.has(columnNow())) return move()
  return withDependencyLock(designDir, async () => {
    const was = columnNow()
    const res = await move()
    if (!res.ok || SHIPPED.has(was) === SHIPPED.has(res.column ?? '')) return res
    const released = await refreshDependents(designDir, res.id, iso)
    return released.length ? { ...res, released } : res
  })
}

/**
 * List a new derived TRDD in its parent (3P-FLD-607). The list is read under the lock of the parent: read before it, two new children at
 * once each wrote a list without the other (TRDD-YFM05I67).
 */
export function listDerived(designDir: string, parent: string, child: string, kind: 'npt' | 'eht', iso: string): Promise<TrddResult> {
  return withDependencyLock(designDir, () => withTrddLock(designDir, parent, () => {
    const field = kind === 'npt' ? 'npt' : 'derived-trdds'
    const listed = refValues(findTrdd(designDir, parent)?.frontmatter?.[field])
    return setTrddField(designDir, parent, field, `[${[...listed, `TRDD-${child}`].join(', ')}]`, { iso })
  }))
}

/**
 * ADVANCE an in-flight TRDD's column WITHIN ITS CURRENT ZONE (no folder move); bumps
 * `updated`. Works from `tasks/` for any column (the usual case), and from
 * `proposals/` for EXACTLY ONE target — `column: 'proposal'` — which is how a
 * `refused` card is RE-PROPOSED (owner ruling 2026-09-24, TRDD-MQE5D28T: `refused`
 * is metadata, not a folder, so moving off it is an in-place column edit like any
 * other, never a zone move). A proposals/ card requesting any OTHER column is
 * refused outright, not merely deferred to the `wantZone` check below — see the
 * comment at that guard for why.
 */
export function advanceColumn(
  designDir: string,
  id: string,
  column: string,
  opts: {
    iso: string
    note?: string
    approver?: string
    clearBlocker?: boolean
    /** Move it although that breaks the order of the columns; needs a reason, and the Approval log names what was skipped (TRDD-KU91EW63). */
    allowSkip?: boolean
    /** Move it only if it stands in this column, else refuse as STALE (TRDD-TP2D0KV5). */
    expectColumn?: string
    /**
     * THE APPROVAL RECORD TO WRITE, when a judge was NAMED (ai-maestro#181).
     *
     * DISTINCT FROM `approver`, and the distinction is the whole fix. `approver` is
     * the identity of whoever ACTED — the "by" in the Approval-log line — and it
     * DEFAULTS to `main-agent@<project-id>` when the CLI got no flag, so
     * it cannot answer "was a judge named?". This option is set ONLY by a caller that
     * received a judge BY NAME (the CLI's `--approver` flag); its absence means "no
     * ruling was named", and no approval record is written.
     *
     * It is an OPTION rather than a derived value so the HTTP routes and the
     * dedicated `archive` verb keep their current behaviour by construction: they
     * pass no judge, so they write no record. A rule inferred from the destination
     * column would have changed their behaviour without anyone deciding that.
     */
    approval?: { judge: string }
  },
): Promise<TrddResult> {
  return withDependents(designDir, id, opts.iso, column, () => advanceColumnOnly(designDir, id, column, opts))
}

function advanceColumnOnly(
  designDir: string,
  id: string,
  column: string,
  opts: Parameters<typeof advanceColumn>[3],
): Promise<TrddResult> {
  // async: the completion gate imports the graph lazily (see `completionGateRefusal`).
  return withTrddLock(designDir, id, async () => {
  const trdd = findTrdd(designDir, id)
  if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
  // Parse-error guard: see unparsedCardRefusal.
  const unparsed = writeRefusal(designDir, trdd, 'move')
  if (unparsed) return { ok: false, status: 409, error: unparsed }
  const moved = columnChanged(trdd, opts.expectColumn)
  if (moved) return moved
  // THE SINK CHECKS (TRDD-BIARK6KN): approver, judge and iso are header or log-prefix text and are judged raw; the note is log text, judged after trim, tab allowed. Before any write.
  const unsafe = refuseUnsafe([['approver', opts.approver], ['judge', opts.approval?.judge], ['iso', opts.iso]], [['note', opts.note]])
  if (unsafe) return unsafe
  // A proposals/ card may advance through THIS verb for exactly one transition —
  // re-proposing (column -> 'proposal', e.g. off `refused`) — never any other column.
  // A wider "any column, from proposals/" gate would let a column whose
  // `expectedZone` is `null` (a genuine case: `complete` with `release-via:
  // publish|deploy` intentionally has NO zone constraint) slip straight past the
  // `wantZone` check below and land `column: complete` on a card still physically
  // sitting in `proposals/` — reachable for real via `/api/trdd/[id]/promote`,
  // which calls this function with a caller-supplied column and no zone check of
  // its own. Naming the one legal proposals/ transition here, rather than trusting
  // the `wantZone` check alone, closes that hole at its source.
  const proposalsReproposeOnly = trdd.zone === 'proposals' && column === 'proposal'
  if (trdd.zone !== 'tasks' && !proposalsReproposeOnly) {
    return { ok: false, error: `Only an open (tasks/) TRDD can be advanced, or a proposals/ card re-proposed to column 'proposal'; ${trdd.id} is in ${trdd.zone}`, status: 409 }
  }
  // TRDD-ISGUYYLN: moving OUT of `blocked` used to leave `blocked-by:` populated, so the
  // board invariant (`blocked-by` non-empty <=> `column: blocked`) broke the instant the
  // card left. This verb owns BOTH halves of that transition — set the column AND clear
  // the reason — the same way every other advanceColumn caller expects. Refuse by default
  // when a named blocker is still open or unresolvable (moving on would assert the card is
  // workable when it is not); `clearBlocker` is the explicit override.
  //
  // A header with `depends-on` is judged by that field instead (3P-FLD-203), whatever column it stands in: while one entry is open
  // the TRDD belongs in `blocked`, and only `failed` may take it out. `--clear-blocker` takes the open entries out of `depends-on`.
  const dependencies = trdd.zone === 'tasks' ? await dependencyState(designDir, trdd.frontmatter ?? {}) : null
  const dependencyWrites: Array<[string, string | null]> = []
  if (dependencies) {
    let { open } = dependencies
    if (column === 'blocked' && open.length === 0) {
      return { ok: false, status: 409, error: `cannot move ${trdd.id} into blocked — nothing in its depends-on is open. A TRDD is blocked while a TRDD or project it depends on is not completed: name it with \`${toolCommand('trddgrep')} set ${trdd.id} depends-on "[TRDD-<id>]"\`` }
    }
    if (column !== 'blocked' && column !== 'failed' && open.length > 0) {
      if (!opts.clearBlocker) {
        return { ok: false, status: 409, error: `cannot move ${trdd.id} to '${column}' — it depends on ${textsOf(open)}, not completed yet, so it belongs in blocked. Complete ${open.length === 1 ? 'it' : 'them'} first, or, if this TRDD does not depend on ${open.length === 1 ? 'it' : 'them'}, take ${open.length === 1 ? 'it' : 'them'} out of depends-on (\`--clear-blocker\` takes out all that are open)` }
      }
      const cleared = open
      dependencyWrites.push(['depends-on', dependencyValue(dependencies.deps.filter((d) => !cleared.includes(d)))])
      open = []
    }
    dependencyWrites.push(['blocked-by', dependencyValue(open)])
    if (column !== 'blocked') dependencyWrites.push(['pre-block-column', null])
  }
  let clearBlockedBy = false
  if (!dependencies && trdd.column === 'blocked' && column !== 'blocked' && column !== 'failed') {
    const refs = blockedByRefs(trdd.frontmatter?.['blocked-by'])
    if (refs.length > 0) {
      if (opts.clearBlocker) {
        clearBlockedBy = true
      } else {
        const stillOpen = refs.filter((ref) => {
          // Cross-root (TRDD-SEDTR2J8): a done PROJECT blocker releases a LOCAL card, as lint judges it.
          const blocker = findTrddAcrossRoots(designDir, ref)
          return !blocker || !SHIPPED.has(blocker.column)
        })
        if (stillOpen.length > 0) {
          return {
            ok: false,
            error: `Cannot leave blocked — still open or unresolvable: ${stillOpen.join(', ')} (use --clear-blocker to override)`,
            status: 409,
          }
        }
        clearBlockedBy = true
      }
    }
  }
  // THE COLUMN IS VALIDATED HERE, not only in the callers (TRDD-I8UC56GZ). This verb
  // never moves folders, so an unvalidated column reaches disk two ways that both look
  // like success: a value outside the ratified vocabulary, and a terminal value that
  // belongs in archived/ and would sit in tasks/ instead — the ZONE-MISMATCH the doctor
  // reports as an ERROR. Guarding the store rather than the CLI covers the HTTP callers
  // for free, which is the whole reason it is here and not in trddgrep.
  if (!VALID_COLUMNS.includes(column)) {
    return { ok: false, error: `Invalid column "${column}" — not one of the ratified values`, status: 400 }
  }
  const wantZone = expectedZone(column, trdd.frontmatter ?? {})
  if (wantZone && wantZone !== trdd.zone) {
    return {
      ok: false,
      error: `Column "${column}" belongs in design/${wantZone}/, not ${trdd.zone}/ — advance does not move folders; use the promote/refuse/archive verb for that transition`,
      status: 409,
    }
  }
  // THE COMPLETION GATE ON THE IN-PLACE ROUTE (TRDD-GCHCG10O). `complete` on a
  // `release-via: publish|deploy` card stays in tasks/, so `move` reaches it HERE, never
  // through `archiveTrdd` — and this verb gated nothing: `move <id> complete` exited 0 with
  // open eht children and unchecked boxes, and only the post-hoc lint objected. Refused
  // before any byte is written, so the card stays byte-identical. Only completion-claiming
  // targets are gated; a move into human_review or a work column with open boxes or open
  // children is routine and stays legal.
  const completionRefusal = await completionGateRefusal(designDir, trdd, column)
  if (completionRefusal) return { ok: false, status: 409, error: completionRefusal }
  // THE NPT GATE (TRDD-JFD6K4RP, owner golden rule 82): refused before any byte is written, like the
  // completion gate above. It covers dispatch, dev and every later column, so `move <id> dev` can no
  // longer succeed with an open npt and leave only the post-hoc lint to object. See `nptGateRefusal`.
  const nptRefusal = await nptGateRefusal(designDir, trdd, column)
  if (nptRefusal) return { ok: false, status: 409, error: nptRefusal }
  // THE DERIVED-LINK GATE (issue 48, TRDD-Y033P6CY): refused before any byte is written, like the npt gate
  // above. Here it covers the finished columns only. See `derivedLinkGateRefusal`.
  const derivedRefusal = await derivedLinkGateRefusal(designDir, trdd, column)
  if (derivedRefusal) return { ok: false, status: 409, error: derivedRefusal }
  const claimRefusal = await stateClaimGateRefusal(trdd, column) ?? await deadReferenceGateRefusal(designDir, trdd, column)
  if (claimRefusal) return { ok: false, status: 409, error: claimRefusal }
  const pathRefusal = DEFINITIVE_COLUMNS.has(column) ? homePathGateRefusal(trdd, opts.note) : null
  if (pathRefusal) return { ok: false, status: 409, error: pathRefusal }
  const order = orderGate(trdd, column, opts.allowSkip, opts.note)
  if ('refusal' in order) return order.refusal
  // TRDD-1G8FBSKZ: entering `blocked` must be EARNED — 3P-KAN-06 makes `blocked-by`
  // non-empty <=> `column: blocked`, and the move-in side enforced nothing, so a
  // card could park with `blocked-by: []` and no restore point (measured: committed
  // that way after an empty-variable parse, then flagged BLOCKED-NO-RESTORE-POINT by
  // the doctor). Sibling of the ISGUYYLN block above, which owns the EXIT side of
  // this same invariant on this same function.
  // TRDD-FMHX7E2W: both restore records name the last LIFECYCLE column held, so blocked and failed hand it to each other.
  // A record naming an exception column is no record (see restorableColumn).
  const recorded = (k: string): string => restorableColumn(trdd.frontmatter?.[k])
  const heldColumn =
    trdd.column === 'blocked' ? recorded('pre-block-column')
    : trdd.column === 'failed' ? recorded('pre-fail-column')
    : restorableColumn(trdd.column)
  const setPreFailColumn = column === 'failed' && trdd.column !== 'failed' ? heldColumn : ''
  const dropPreFailColumn = column !== 'failed' && trdd.column === 'failed'
  let setPreBlockColumn = ''
  if (column === 'blocked') {
    // 3P-FLD-203: nothing but an open dependency moves a TRDD into blocked, no date and no label.
    if (!dependencies && blockedByRefs(trdd.frontmatter?.['blocked-by']).length === 0) {
      return {
        ok: false,
        error: `cannot move ${trdd.id} into blocked — it names nothing it depends on. Use \`${toolCommand('trddgrep')} set ${trdd.id} depends-on "[TRDD-<id>]"\`, which moves it`,
        status: 409,
      }
    }
    // TRDD-UALRVLPL (owner golden rule 83): a card parks on a blocker that can still hold it. A local ref
    // that is already completed (SHIPPED) or resolves to no card would be flagged by lint right after
    // (danglingBlocker / unknownBlocker), so the move is refused HERE, before any byte is written; for
    // `set blocked-by` the caller restores the card bytes. `decision:`/gh:/cross-project refs are never
    // judged and still park. Same predicate as the graph (closedBlockerRefs), so lint and move agree.
    const { closedBlockerRefs } = await import('./trdd-graph')
    const closed = dependencies ? [] : closedBlockerRefs(trdd.frontmatter?.['blocked-by'], (k) => findTrddAcrossRoots(designDir, k))
    if (closed.length) {
      const why = closed.map((c) =>
        c.reason === 'done'
          ? `${c.ref} is ${c.column} — a completed TRDD cannot hold a block (lint: danglingBlocker)`
          : `${c.ref} resolves to no card (lint: unknownBlocker)`,
      )
      return {
        ok: false,
        error: `cannot move into blocked — ${why.join('; ')} (blocked-by is ${JSON.stringify(trdd.frontmatter?.['blocked-by'])}; refs are shown normalized). Drop those refs from blocked-by (keep only open cards, a decision: or a gh: ref), then move`,
        status: 409,
      }
    }
    // A card already blocked keeps its restore point. Entering from any other column writes the last lifecycle column held
    // (TRDD-FMHX7E2W): a park by review-after or a label leaves the old record behind, which would be stale.
    if (trdd.column !== 'blocked') setPreBlockColumn = heldColumn || 'backburner'
  }
  const before = fs.readFileSync(trdd.filePath, 'utf-8')
  let content = before
  // The same on-touch migration `editAt` runs — advanceColumn writes its own frontmatter
  // rather than going through it, and a migration that fires on three of the four
  // transition verbs is the drift this repo keeps finding in pairs of near-identical paths.
  content = migrateLegacyApprovalTier(content).content
  content = setFrontmatterField(content, 'column', column)
  content = setFrontmatterField(content, 'updated', opts.iso)
  // TRDD-OBBPY6IC (spec 3P-KAN-05): a design review sending the card back is a design revision. A card held in blocked or failed
  // returns from the review it was taken out of (TRDD-0PT9YJC7), hence heldColumn and not the column it is in.
  const designRejected = column === 'design' && (heldColumn === 'design_ai_review' || heldColumn === 'design_human_review')
  if (designRejected) content = setFrontmatterField(content, 'last-design-revision', opts.iso)
  // THE APPROVAL RECORD, WHEN A JUDGE WAS NAMED (ai-maestro#181).
  //
  // `opts.approval` is set ONLY by a caller that was given a judge BY NAME — the
  // CLI's `--approver` flag. It is deliberately NOT `opts.approver`: that one is the
  // identity of whoever ACTED (the "by" in the Approval-log line), and it
  // DEFAULTS to `main-agent@<project-id>` even when nobody
  // named a judge. Deriving the record from it would stamp an approval nobody gave —
  // on every plain `move <id> complete` — and the field would then assert a ruling
  // that never happened. The gate is the FLAG.
  //
  // WHY IT MATTERS ON A WORKING COLUMN TOO. `approved: false` on a card in a working
  // column is ITSELF a lint finding (APPROVAL-UNAPPROVED-IN-WORK-ZONE: the card sits in
  // the authorized-work set while asserting nobody approved it). A move that names a
  // judge and leaves the field at `false` manufactures exactly that contradiction — and
  // on a move to a terminal column the archive FREEZES it, so no verb can ever repair
  // it (the defect the card records).
  const approvalEdits = approvalRecordEdits(
    opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : undefined,
    trdd.frontmatter,
    column,
  )
  for (const [k, v] of approvalEdits) {
    content = setFrontmatterField(content, k, v)
  }
  // status: tasked (or, on the sole proposals/ transition this verb allows —
  // re-proposing back to column 'proposal' — status: proposed), only when the card
  // does not already carry one; advanceColumn never changes zone, so an existing
  // status is never wrong for this move and is left untouched.
  if (!trdd.frontmatter?.status) {
    content = setFrontmatterField(content, 'status', statusForZone(trdd.zone))
  }
  if (setPreBlockColumn) {
    content = setFrontmatterField(content, 'pre-block-column', setPreBlockColumn)
  }
  if (setPreFailColumn) content = setFrontmatterField(content, 'pre-fail-column', setPreFailColumn)
  if (dropPreFailColumn) content = removeFrontmatterField(content, 'pre-fail-column')
  let clearNote = ''
  // `failed` takes the restore point over as `pre-fail-column`; a second copy would go stale.
  const dropPreBlockColumn = trdd.column === 'blocked' && column === 'failed'
  if (dropPreBlockColumn) content = removeFrontmatterField(content, 'pre-block-column')
  if (dependencyWrites.length) {
    content = withFields(content, dependencyWrites)
    if (dependencyWrites[0][0] === 'depends-on') clearNote = ` Took ${textsOf(dependencies!.open)} out of depends-on (--clear-blocker).`
  }
  if (clearBlockedBy) {
    content = setFrontmatterField(content, 'blocked-by', '[]')
    // WHY (TRDD-QZCMPB3C): leaving blocked removes the restore point, never writes it empty. An empty
    // value leaves `pre-block-column: ` with a trailing space, which the TRDD rules forbid on a frontmatter
    // data line. This branch runs only when blocked-by named refs; a card parked by another form
    // (review-after, a label) with an empty blocked-by never reaches it, so its restore point is kept as written.
    content = removeFrontmatterField(content, 'pre-block-column')
    clearNote = opts.clearBlocker
      ? ' Cleared blocked-by (--clear-blocker override).'
      : ' Cleared blocked-by (all blockers terminal).'
  }
  // WHY the stale token is removed: a `verdict-token:` vouches for the ONE move it recorded (TRDD-06G43RK2). No
  // verb of this plugin writes one any more (TRDD-CEZSHEZI), so a token still on a card is a leftover of an earlier
  // move; kept after this move it would read as a stale proof.
  content = removeFrontmatterField(content, 'verdict-token')
  // Every move is logged, with or without a reason (TRDD-KU91EW63): without the line nothing shows when a TRDD changed its column.
  const who = opts.approver ? ` by ${opts.approver}` : ''
  content = appendApprovalLog(
    content,
    `- ${opts.iso} — column → ${column}${who}.${reasonTail(opts.note ?? '')}${clearNote}${order.log}`,
  )
  // THE HEADER GUARD (TRDD-BIARK6KN): the pairs listed here are exactly what this verb wrote above, never caller-chosen keys.
  const writes: Array<[string, string | null]> = [['column', column], ...approvalEdits, ['verdict-token', null]]
  if (setPreBlockColumn) writes.push(['pre-block-column', setPreBlockColumn])
  if (designRejected) writes.push(['last-design-revision', opts.iso])
  if (clearBlockedBy || dropPreBlockColumn || (dependencies && column !== 'blocked')) writes.push(['pre-block-column', null])
  if (setPreFailColumn) writes.push(['pre-fail-column', setPreFailColumn])
  if (dropPreFailColumn) writes.push(['pre-fail-column', null])
  const refused = headerRefusal(before, content, trdd.filePath, 'move', { writes })
  if (refused) return refused
  writeDocumentSync(trdd.filePath, content)
  return { ok: true, id: trdd.id, column, filePath: trdd.filePath }
  })
}

/**
 * The columns that live in `design/archived/`, per `expectedZone`.
 *
 * `complete` is HERE (TRDD-I8UC56GZ). It was missing, and the gap was silent: a caller
 * asking for `complete` on a `release-via: none` card could only reach `advanceColumn`,
 * which never moves folders — so the card sat terminal in `design/tasks/`, which IS the
 * definition of open work, and the open count became a lie. The alternative the shape
 * invited was worse: renaming `complete` → `completed` on the way in, the dual write
 * 3P-ZON-05 was amended to kill after it was measured drifting 232 times fleet-wide.
 *
 * `expectedZone` remains the arbiter of WHETHER a given card archives — `complete` with
 * `release-via: publish` still has stages ahead of it and stays in tasks/. This list is
 * only which column VALUES the archive verb will write.
 */
export type ArchiveState = 'complete' | 'completed' | 'cancelled' | 'superseded' | 'published' | 'live'

/**
 * THE COMPLETION GATE — the write-side twin of lint's false-completion findings
 * (TRDD-GCHCG10O). Returns the refusal message, or null when the card may land in `column`.
 *
 * Only a COMPLETION-CLAIMING column (`COMPLETION_CLAIMING_COLUMNS`: complete, completed,
 * published, live) is gated. `cancelled` and `superseded` are exempt, matching the linter
 * exactly: open boxes and open children are what those columns MEAN, and demanding a
 * finished flock or checklist from abandoned or overtaken work would make honest closure
 * impossible. Every working column is exempt too: work in flight has open boxes.
 *
 * Three parts, each the SAME predicate lint uses, never a second implementation:
 *  - the flock: `openFlockChildren` from lib/trdd-graph.ts, over `toGraphNode` nodes, so
 *    ref normalization, column resolution, the archived-child and recorded-successor
 *    exemptions are lint's own. A child that resolves to NO card is not "open" there;
 *  - the dangling ref: `missingFlockChildren`, the predicate behind lint's `childMissing`
 *    (a v1 derived-task slug, lint's `danglingV1Slug` WARN, is exempt). It used to be
 *    lint-only, so a parent naming a non-existent child could still `move` to complete
 *    (TRDD-GCHCG10O). Both graph helpers come from lib/trdd-graph.ts, which imports this
 *    module, so they are imported LAZILY, at call time, to keep the cycle open.
 *  - the checklist: `countAcceptanceBoxes` from lib/trdd-body.ts, the counter the doctor's
 *    TERMINAL-WITHOUT-CHECKLIST / TERMINAL-WITH-OPEN-BOX rules read.
 */
async function completionGateRefusal(designDir: string, trdd: ParsedTrdd, column: string): Promise<string | null> {
  if (!COMPLETION_CLAIMING_COLUMNS.has(column)) return null
  const { toGraphNode, openFlockChildren, missingFlockChildren, flockChildLookup } = await import('./trdd-graph')
  const parent = toGraphNode(trdd)
  if (parent) {
    // ONE child resolver shared with lint (TRDD-PFLTAJEM): this root first, then — for a LOCAL root
    // only — its PROJECT sibling, so a LOCAL card citing a PROJECT card is judged exactly as lint judges it.
    // Lookup through `toGraphNode`, like lint's byId: a file with no trdd-id is no card there either.
    const childOf = flockChildLookup(designDir, (c) => {
      const child = findTrdd(designDir, c)
      return child ? toGraphNode(child) : null
    })
    const open = openFlockChildren(parent, childOf)
    if (open.length > 0) {
      return `${trdd.id} has open npt/eht children: ${open.join(', ')} — moving it to '${column}' would claim a completion its flock has not reached (a parent cannot reach complete until every child is terminal). Finish or close the children first, or record the successor with superseded-by / supersedes`
    }
    // A ref to no card is a broken promise, not a finished flock: refuse it here too, with the
    // predicate lint's childMissing uses (TRDD-GCHCG10O), so the move cannot outrun the lint.
    const missing = missingFlockChildren(parent, childOf)
    // A child whose frontmatter does not PARSE resolves to no card too (`toGraphNode` gives null for the empty header it
    // reads as), and "resolves to no card" is false for it: the card is there, its header is broken. Say so, and give each
    // such child its OWN repair hint (the same one a write verb gives), one per line, so the parent's owner is not sent
    // looking for a missing card. Children that really are missing are named in the SAME refusal, so one move shows
    // everything to fix instead of revealing the second group only after the first is repaired.
    const resolved = missing.map((ref) => ({ ref, card: findTrddAcrossRoots(designDir, ref) }))
    const unparsed = resolved.flatMap((r) => (r.card?.parseError ? [r.card] : []))
    const absent = resolved.filter((r) => !r.card?.parseError).map((r) => r.ref)
    if (unparsed.length > 0) {
      const ids = unparsed.map((k) => k.id).join(', ')
      const head = `${trdd.id} names npt/eht ${unparsed.length === 1 ? 'child' : 'children'} ${ids} whose frontmatter does not parse${absent.length > 0 ? `, and children that resolve to no card: ${absent.join(', ')}` : ''} — moving it to '${column}' would claim a completion over work that cannot be read. Repair each unparsed child${absent.length > 0 ? ' and fix each ref to a missing card' : ''} first, then move it`
      const perChild = unparsed.map((k) => `${k.id} (${oneLine(k.parseError ?? '')}): ${unparsedRepairHint(k)}`)
      return [head, ...perChild].join('\n')
    }
    if (missing.length > 0) {
      return `${trdd.id} names npt/eht children that resolve to no card: ${missing.join(', ')} — moving it to '${column}' would claim a completion over work that cannot be checked. Fix each ref to the card it means, or remove it with its reason recorded on the card, then move it`
    }
  }
  const body = trdd.body ?? ''
  const boxes = countAcceptanceBoxes(body)
  if (boxes.total === 0) {
    // TRDD-KG9AJOQ2: an existing section with unusable boxes needs repair, not a second heading.
    if (hasAcceptanceHeading(body)) {
      return `${trdd.id} has an Acceptance section but no parseable checkbox. Recover its actual promises, including unmet ones, with a guarded ${toolCommand('trddgrep')} edit, then retry the move`
    }
    return `${trdd.id} has NO acceptance checklist, so moving it to '${column}' would record a completion that proves nothing: nothing states what the card promised or whether it delivered. Add the actual promises with ${toolCommand('trddgrep')} append and --create, or use a guarded ${toolCommand('trddgrep')} edit if an example heading could match. Then retry the move`
  }
  if (boxes.open > 0) {
    return `${trdd.id} has ${boxes.open} of ${boxes.total} acceptance box(es) still unchecked — moving it to '${column}' would be a false completion. Either the work is not done, or the box is obsolete: write it as ${OBSOLETE_BOX_FORM} (never silently ticked)`
  }
  return null
}

/**
 * THE NPT GATE ON `move` (TRDD-JFD6K4RP) — a card cannot be put in development, nor go past it,
 * while a card in its `npt:` is still open. Returns the refusal message, or null.
 *
 * WHY: owner golden rule 82 (2026-12-07) — a card lists the TRDDs that must complete before it
 * can be put in development. Before this, `move <id> dev` (and testing, review) succeeded with an
 * open npt, and only lint's ORDER-NPT-VIOLATED, which started at `testing`, objected after the fact.
 * Gated targets are `NPT_GATED_COLUMNS` (dispatch, dev and every column after); planning columns
 * (todo, plan, ...), `blocked`, `failed` and `superseded` stay legal. The predicate is
 * `openNptRefs` from lib/trdd-graph.ts, the one lint calls, resolved through `findTrddAcrossRoots`
 * like every other ref: a ref that resolves to no card is not counted, exactly as in lint. The graph
 * module imports this one, so it is imported LAZILY, like in `completionGateRefusal`.
 */
async function nptGateRefusal(designDir: string, trdd: ParsedTrdd, column: string): Promise<string | null> {
  if (!NPT_GATED_COLUMNS.includes(column)) return null
  const { openNptRefs } = await import('./trdd-graph')
  const open = openNptRefs(trdd.frontmatter?.['npt'], (k) => findTrddAcrossRoots(designDir, k))
  if (open.length === 0) return null
  return `${trdd.id} cannot move to '${column}' — its npt card(s) ${open.join(', ')} are not complete yet (an NPT must finish BEFORE the card is put in development, owner golden rule 82). Finish them first, or remove them from this card's npt: field if they are not real prerequisites, then move`
}

/**
 * For a gate that asks every TRDD about `id`: names one it cannot ask, and the gate goes on. A refusal would let one broken file stop all work
 * on the others. What it may hold against `id` is then not seen, and the reader is told so.
 */
function notAsked(id: string): (file: string, why: Error | string) => void {
  return (file, why) => {
    // One that moved away between the listing and the read is another writer's, not a broken one.
    if (typeof why !== 'string' && !fs.existsSync(file)) return
    console.error(`trddgrep: ${path.basename(file)} cannot be read, so it was not asked whether it lists TRDD-${id}: ${oneLine(typeof why === 'string' ? why : why.message)}`)
  }
}

/** The open TRDDs that list `id` in `derived-trdds:`. A file that does not hold the id is not parsed, since this runs whenever a TRDD is finished. */
function openHoldersOf(designDir: string, id: string): string[] {
  return (['tasks', 'proposals'] as const).flatMap((zone) =>
    listTrddFiles(designDir, zone).flatMap((file) => {
      let card: ParsedTrdd | null = null
      try {
        const text = fs.readFileSync(file, 'utf-8')
        if (text.toUpperCase().includes(id)) card = parseTrddFile(file, zone)
        // Its fields are not known, so it would seem to list nobody.
        if (card?.parseError && /derived-trdds/.test(text)) notAsked(id)(file, card.parseError)
      } catch (err) {
        notAsked(id)(file, err as Error)
      }
      if (!card || card.id === id || DEFINITIVE_COLUMNS.has(card.column)) return []
      return refValues(card.frontmatter?.['derived-trdds']).map(normalizeBlockerRef).includes(id) ? [card.id] : []
    }),
  )
}

/**
 * THE DERIVED-LINK GATE (issue 48, TRDD-Y033P6CY; TRDD-LESB9C8R). A finished or archived card takes no write, so what is wrong in its own
 * fields about its parent has to be put right before. Afterwards only the lists of open cards can change: the parent drops it, or a second card lists it too. Refused before any write, like the npt gate. Three findings of lint:
 *
 * - DERIVED-FLAG-MISSING: exactly one card lists this one in its `eht:` or `npt:`, `parent-trdd:` names that card, and `derived: true` is
 *   absent. `fix` adds it, but skips an archived card. An ambiguous lineage (two claimers) is not gated: the doctor reports it under another
 *   rule and `fix` does not repair it.
 * - GRAPH-KIND-MISMATCH: `derived-kind` names the other list than the one that holds this card. `set` on the parent moves a child from one
 *   list to the other while it is open, and cannot see that the child is finished later with the old value. Judged by lint's own check.
 * - DERIVED-PARENT-MISMATCH: an open card lists this one in `derived-trdds:`, and this one names no parent (TRDD-AQBQCTH8). A card that names
 *   another parent is not gated: then the list is what is wrong, and the open card can still be corrected.
 *
 * `archiving` says that the card goes to archived/ as it is: then every column counts, not only the finished ones, because every archived
 * card is frozen. The corpus comes from the doctor's own walker `loadCorpus`, imported lazily because trdd-doctor imports this module.
 */
async function derivedLinkGateRefusal(designDir: string, trdd: ParsedTrdd, column: string, archiving = false): Promise<string | null> {
  if (!archiving && !DEFINITIVE_COLUMNS.has(column)) return null
  const derived = trdd.frontmatter?.['derived'] === true
  const cannot = `${trdd.id} cannot ${DEFINITIVE_COLUMNS.has(column) ? `move to '${column}'` : 'be archived'}`
  const namesParent = String(trdd.frontmatter?.['parent-trdd'] ?? '').trim() !== ''
  // One that is archived without having been completed is not judged: its parent drops it anyway.
  // `fix` of the parent comes before `fix` of the child: it puts a child that only derived-trdds: names into eht:, where the second looks for it.
  const holders = namesParent || !SHIPPED.has(column) ? [] : openHoldersOf(designDir, trdd.id)
  if (holders.length > 0) {
    const [who, parent] = holders.length === 1 ? [`TRDD-${holders[0]} lists`, holders[0]] : [`${holders.map((h) => `TRDD-${h}`).join(' and ')} list`, '<one of them>']
    const run = (rest: string): string => `\`${toolCommand('trddgrep')} ${rest}\``
    return `${cannot} — ${who} it in derived-trdds: but it names no parent in parent-trdd:. A finished card cannot be changed, so the two could then only be made to agree by taking it out of the list, which loses the record. If it was created for that TRDD, first run ${run(`set ${trdd.id} parent-trdd ${parent}`)}, ${run(`fix ${parent}`)} and ${run(`fix ${trdd.id}`)}, in this order. If it was not, first take it out of that list`
  }
  // WHY: a card with no parent-trdd can never be the claimed child (no claimer id is empty), so skip the corpus walk.
  if (!derived && !namesParent) return null
  const { loadCorpus } = await import('./trdd-doctor')
  const { normalizeTrddRef, refList, checkTrddInvariants } = await import('./trdd-graph')
  const id = normalizeTrddRef(trdd.id)
  const { cards, nodes } = loadCorpus(designDir, notAsked(id))
  if (derived) {
    const wrong = checkTrddInvariants(nodes, designDir).find((v) => v.kind === 'kindMismatch' && normalizeTrddRef(v.id) === id)
    if (!wrong) return null
    const kind = nodes.find((n) => n.id === wrong.related?.[0])?.npt.map(normalizeTrddRef).includes(id) ? 'npt' : 'eht'
    return `${cannot} — its derived-kind ${wrong.detail}, and a finished card cannot be changed, so its own field could not be put right afterwards. Run \`${toolCommand('trddgrep')} set ${trdd.id} derived-kind ${kind}\` first, then move`
  }
  const claimers: string[] = []
  for (const card of cards) {
    for (const kind of ['npt', 'eht'] as const) {
      for (const child of refList(card.fm[kind])) {
        if (normalizeTrddRef(child.replace(/^TRDD-/i, '')) === id) claimers.push(card.id)
      }
    }
  }
  if (claimers.length !== 1) return null
  if (normalizeTrddRef(String(trdd.frontmatter?.['parent-trdd'] ?? '')) !== claimers[0]) return null
  return `${cannot} — TRDD-${claimers[0]} lists it in its eht:/npt: but it does not declare derived: true, and an archived card cannot be changed: the doctor's DERIVED-FLAG-MISSING could then be cleared only on open cards, by taking it out of the lists of TRDD-${claimers[0]}, which loses the link, or by a second card that lists it too, which names a parent it does not have (issue 48). Run \`${toolCommand('trddgrep')} fix ${trdd.id}\` first, then move`
}

/**
 * THE STATE-CLAIM GATE (issue 78). On an archived TRDD lint only warns of a body that claims another state than `column:`, because nobody may
 * write it any more. So the line has to go while the TRDD can still be written. Judged by the finder and the predicate of lint.
 */
async function stateClaimGateRefusal(trdd: ParsedTrdd, column: string, archiving = false): Promise<string | null> {
  if (!archiving && !DEFINITIVE_COLUMNS.has(column)) return null
  const { currentStateClaim, bodyClaimAgreesWithColumn } = await import('./trdd-doctor')
  const found = currentStateClaim(fs.readFileSync(trdd.filePath, 'utf-8').split('\n'))
  if (found === undefined || bodyClaimAgreesWithColumn(found.claim, column)) return null
  const shown = found.claim.length > 120 ? `${found.claim.slice(0, 119)}…` : found.claim
  return `${trdd.id} cannot ${DEFINITIVE_COLUMNS.has(column) ? `move to '${column}'` : 'be archived'} — line ${found.index + 1} of the file says that its state is "${shown}", and the text of a finished or archived card cannot be changed afterwards (lint: BODY-STATE-CLAIM). Reword that line with \`${toolCommand('trddgrep')} edit ${trdd.id} --at-line ${found.index + 1} --expect "<the whole line>" --replace "<the new line>"\`, or empty it with \`--replace "" --allow-empty-replace\`, then move`
}

/**
 * THE DEAD-REFERENCE GATE (issue 78): the same reason as the state-claim gate, for `superseded-by` and `supersedes` that name no TRDD
 * (lint: DANGLING-REF). `replacedBy` is the id that the call itself writes into `superseded-by`.
 */
async function deadReferenceGateRefusal(designDir: string, trdd: ParsedTrdd, column: string, archiving = false, replacedBy?: string): Promise<string | null> {
  if (!archiving && !DEFINITIVE_COLUMNS.has(column)) return null
  const { normalizeTrddRef, refList } = await import('./trdd-graph')
  const named = { 'superseded-by': replacedBy ? [replacedBy] : refList(trdd.frontmatter?.['superseded-by']), supersedes: refList(trdd.frontmatter?.['supersedes']) }
  for (const [field, refs] of Object.entries(named)) {
    const dead = refs.map(normalizeTrddRef).filter((ref) => !findTrddAcrossRoots(designDir, ref))
    if (dead.length === 0) continue
    return `${trdd.id} cannot ${DEFINITIVE_COLUMNS.has(column) ? `move to '${column}'` : 'be archived'} — ${field}: names ${dead.join(', ')}, and no such TRDD can be found from here. A finished or archived card is history, so that has to be right before (lint: DANGLING-REF). Name a TRDD that is there; what replaced a card and is no TRDD goes into the --reason of a move to cancelled`
  }
  return null
}

/**
 * THE ORDER GATE (issue 50, TRDD-KU91EW63): refuses a move that skips columns, before any write. It runs after the other gates, so that their
 * messages, which name open work, come first. `log` is the text for the Approval log when `--allow-skip` lets such a move through.
 */
function orderGate(trdd: ParsedTrdd, column: string, allowSkip: boolean | undefined, reason: string | undefined): { refusal: TrddResult } | { log: string } {
  if (allowSkip && !reason?.trim()) {
    return { refusal: { ok: false, status: 400, error: '--allow-skip needs --reason <why the columns are skipped>' } }
  }
  // A file without a header has no column either: the write below refuses it for the true cause.
  const headerless = Object.keys(trdd.frontmatter ?? {}).length === 0
  const breach = column === trdd.column || headerless ? null : orderBreach(trdd.column ?? '', column, trdd.frontmatter ?? {})
  if (!breach) return { log: '' }
  if (allowSkip) return { log: ` ${breach.log} (--allow-skip).` }
  return { refusal: { ok: false, status: 409, error: `${trdd.id} cannot move from '${trdd.column || 'no column'}' to '${column}': ${breach.why}. ${breach.instead}, or pass --allow-skip with --reason <why>` } }
}

/** A home folder path; group 1 or 2 is the account. A placeholder in angle brackets or an env variable does not match. */
const HOME_PATH = /\/(?:Users|home)\/([^\\/\s<>"'`$*()[\]{}|]+)\/|[A-Za-z]:[\\/][Uu][Ss][Ee][Rr][Ss][\\/]([^\\/\s<>"'`$*()[\]{}|%]+)/g
/** Names that are no person, as the release check reads them in Markdown: its examples, placeholders and system profiles. */
const NOT_A_PERSON = new Set(`username user yourname your-name your_name yourusername your-username you me name myuser myname your my xxx victim attacker … u tester someone default public shared`.split(` `))
const namesAccount = (text: string): boolean =>
  [...text.matchAll(HOME_PATH)].some((m) => {
    const name = (m[1] ?? m[2]).toLowerCase()
    // `all` is a person unless it is the first word of the "All Users" profile.
    if (name === `all` && /^\s+users(?:[\\/]|$)/i.test(text.slice((m.index ?? 0) + m[0].length))) return false
    return !/^\.+$/.test(name) && !NOT_A_PERSON.has(name.replace(/[.,;:]+$/, ``))
  })

/**
 * Refuses to finish or archive a card that holds a machine-bound home path (issue 63, TRDD-QY0E2KQ8), while the body can
 * still be edited: an archived card takes no write, so a release gate that reports the path could never be satisfied.
 * A finished card still in tasks/ is judged too: move reopens it, so it can be fixed first.
 */
function homePathGateRefusal(trdd: ParsedTrdd, logText: string | undefined): string | null {
  const refuse = (where: string) =>
    `refusing to finish or archive ${trdd.id}: ${where} holds a home folder path, or text a release check reads as one (/Users/<name>/ or /home/<name>/, also inside a longer path); start a relative path at that folder without the leading slash, or write the account segment as <name>, in web links and routes too; a real link cannot be kept as written (reopen a finished card with move first; an archived card can no longer be edited)`
  // The reason lands in the Approval log, so it is judged too.
  if (namesAccount(logText ?? ``)) return refuse(`the reason`)
  const at = fs.readFileSync(trdd.filePath, `utf-8`).split(`\n`).findIndex(namesAccount)
  return at < 0 ? null : refuse(`line ${at + 1}`)
}

/**
 * THE SOLE-CLAIM ARCHIVE GUARD (TRDD-7V7UDHSD). Refuses to archive a card whose own eht: or npt: holds the only
 * claim on an archived child that lacks derived: true, when that child's parent-trdd: names this card. It is the
 * archive-side twin of derivedLinkGateRefusal: the same lineage, checked one card earlier.
 *
 * WHY: while this card is open, removing its claim clears DERIVED-FLAG-MISSING on the archived child. Once this card is
 * archived the claim is frozen, and the only way left is a second claim from another card, which may record a false parent.
 * This guard only stops that archive step: claim-after-archive, and dropping one of two claims, still raise the finding.
 * Claims are counted per list entry, as lintCorpus does, so two entries are not a sole claim.
 */
async function soleClaimArchiveRefusal(designDir: string, trdd: ParsedTrdd): Promise<string | null> {
  const { normalizeTrddRef, refList } = await import('./trdd-graph')
  const ownChildren = [...refList(trdd.frontmatter?.['eht']), ...refList(trdd.frontmatter?.['npt'])]
  if (ownChildren.length === 0) return null
  const { loadCorpus } = await import('./trdd-doctor')
  const id = normalizeTrddRef(trdd.id)
  const cards = loadCorpus(designDir, notAsked(id)).cards
  const kept: string[] = []
  for (const ref of ownChildren) {
    const childId = normalizeTrddRef(ref.replace(/^TRDD-/i, ''))
    const child = cards.find((c) => c.id === childId)
    if (!child || child.zone !== 'archived') continue
    if (child.fm['derived'] === true) continue
    if (normalizeTrddRef(String(child.fm['parent-trdd'] ?? '')) !== id) continue
    kept.push(childId)
  }
  for (const childId of kept) {
    let claimers = 0
    for (const card of cards) {
      for (const kind of ['npt', 'eht'] as const) {
        for (const child of refList(card.fm[kind])) {
          if (normalizeTrddRef(child.replace(/^TRDD-/i, '')) === childId) claimers++
        }
      }
    }
    if (claimers === 1) {
      return `${trdd.id} cannot be archived — its eht:/npt: holds the only claim on archived TRDD-${childId}, which lacks derived: true, so once this card is archived that claim can no longer be removed to clear DERIVED-FLAG-MISSING. Remove TRDD-${childId} from this card's eht:/npt: first, then move`
    }
  }
  return null
}

/**
 * The dependencies a `set` of `depends-on` or `npt` leaves the TRDD with, and which of them are open.
 *
 * `depends-on` replaces the list. `npt` adds its entries to it (3P-FLD-207), and an entry that leaves `npt` leaves both; a header older than `depends-on` first gives up its
 * `blocked-by`, or what it was waiting for would be lost.
 */
async function namedDependencies(
  designDir: string,
  trdd: ParsedTrdd,
  field: 'depends-on' | 'npt',
  value: string,
): Promise<{ ok: true; deps: Dependency[]; open: Dependency[] } | { ok: false; error: string }> {
  const { columnLookup, dependencyProblem } = await import('./trdd-dependency-lookup')
  const fm = trdd.frontmatter ?? {}
  let texts = splitFlowList(value)
  if (field === 'npt') {
    let earlier = dependencyList(fm['depends-on']).deps
    if (!declaresDependencies(fm)) {
      const old = dependenciesFromBlockedBy(fm['blocked-by'], (x) => findTrddAcrossRoots(designDir, x) !== null)
      if (old.stuck.length) return { ok: false, error: `blocked-by names ${old.stuck.join(', ')}, which is no TRDD. Create a TRDD for it, then name it in depends-on` }
      earlier = old.deps
    }
    const prefixed = (refs: string[]): string[] => refs.map((t) => (/^TRDD-/i.test(t) ? t.toUpperCase() : `TRDD-${t.toUpperCase()}`))
    const were = new Set(prefixed(refValues(fm['npt'])))
    texts = [...earlier.map((d) => d.text).filter((t) => !were.has(t)), ...prefixed(texts)]
  }
  const { deps, bad } = dependencyList(texts)
  if (bad.length) return { ok: false, error: `depends-on takes ${DEPENDENCY_FORMS}, not ${bad.map((b) => JSON.stringify(b)).join(', ')}. Something that has no TRDD yet, such as an issue or a decision, gets one first` }
  const problem = dependencyProblem(designDir, trdd.id, deps)
  return problem ? { ok: false, error: problem } : { ok: true, deps, open: openDependencies(deps, columnLookup(designDir)) }
}

type Kind = 'npt' | 'eht'
type FlockLists = Readonly<Record<Kind | 'derived-trdds', readonly string[]>>
type FlockFault = 'in neither list' | 'not in derived-trdds' | 'in the other list' | 'only in the other list'

/**
 * What is wrong with the place of one child in the lists of its parent (TRDD-Z995O7MF). `set` compares the lists before and after, and refuses
 * a fault that is new: so it is the state that is judged, not the step, and no order of steps gets around it.
 *
 * - in neither list, or not in derived-trdds: this TRDD could then be completed without it, and nothing said so. Two faults and not one,
 *   because an older TRDD has no `derived-trdds` yet: with one, taking the child out of `npt` would be nothing new there.
 *   A finished child is no exception, because it can be reopened. Two kinds of archived ones are, because they never come back: one that was
 *   not completed, which the completion gate counts as open (TRDD-DHFJ9WSD: "a parent drops a cancelled child from npt or eht"), and one
 *   without `derived: true`, which lint tells the reader to drop, since nobody can add the flag (issue 48).
 * - in the other list: a finished or archived child cannot change its `derived-kind`, so lint would report GRAPH-KIND-MISMATCH for good.
 *   One without `derived-kind` has no such fault.
 */
function flockFaults(child: ParsedTrdd, lists: FlockLists): Set<FlockFault> {
  const faults = new Set<FlockFault>()
  const inList = (list: Kind | 'derived-trdds'): boolean => lists[list].includes(child.id)
  const mayLeave = isArchivedUndelivered(child) || (child.zone === 'archived' && child.frontmatter?.['derived'] !== true)
  if (!mayLeave && !inList('npt') && !inList('eht')) faults.add('in neither list')
  if (!mayLeave && !inList('derived-trdds')) faults.add('not in derived-trdds')
  const kind = child.frontmatter?.['derived-kind']
  if ((kind === 'npt' || kind === 'eht') && frozenRefusal(child, 'to move') !== null && inList(kind === 'npt' ? 'eht' : 'npt')) {
    faults.add('in the other list')
    if (!inList(kind)) faults.add('only in the other list')
  }
  return faults
}

/** Why a child may not take its new place, and how it could. After the last step of each way, lint has nothing to report about it. */
function flockRefusal(child: ParsedTrdd, parent: string, fault: FlockFault): string {
  const run = (rest: string): string => `\`${toolCommand('trddgrep')} ${rest}\``
  const state = child.zone === 'archived' ? 'archived' : 'finished'
  if (fault === 'in the other list' || fault === 'only in the other list') {
    const kind = String(child.frontmatter?.['derived-kind'])
    return `${child.id} is ${state} and says derived-kind: ${kind}, which cannot be changed there, so it belongs in ${kind} and in no other list`
  }
  const stays = `${child.id} was created for ${parent} (parent-trdd), so it stays in npt or eht and in derived-trdds. `
  if (child.zone === 'archived') return `${stays}It is archived and was completed, so it holds nothing back, and what it says about its parent never changes`
  if (frozenRefusal(child, 'to leave')) return `${stays}It is finished but can be reopened. To take it out, reopen it first with ${run(`move ${child.id} <column>`)}`
  return `${stays}To move it from one list to the other: name it in the new one, take it out of the old one, then run ${run(`set ${child.id} derived-kind <npt or eht>`)}. ` +
    `If it is not for this TRDD any more, first run ${run(`set ${child.id} parent-trdd '""'`)} and ${run(`set ${child.id} derived false`)}`
}

/**
 * What `derived-trdds` and `eht` become once `npt`, `eht` or `derived-trdds` is set, or why the set is refused (3P-FLD-608).
 *
 * A TRDD is derived from this one when its own `parent-trdd` says so; `npt` may also name one that was not created for this one. A
 * new entry of `derived-trdds` goes into `eht`: it covers a hole that this TRDD opens, which is an effect of it. One that has to be
 * completed before the work starts is set in `npt`.
 */
function derivedEdits(designDir: string, trdd: ParsedTrdd, field: Kind | 'derived-trdds', value: string): Array<[string, string]> | string {
  const idsOf = (v: unknown): string[] => [...new Set((typeof v === 'string' ? splitFlowList(v) : refValues(v)).map(normalizeBlockerRef))]
  const parentOf = (id: string): string => idsOf(findTrddAcrossRoots(designDir, id)?.frontmatter?.['parent-trdd'])[0] ?? ''
  const fm = trdd.frontmatter ?? {}
  const wanted = idsOf(value)
  // `npt` is checked with `depends-on`, which holds the same entries.
  if (field !== 'npt') {
    if (wanted.includes(trdd.id)) return `${field}: a TRDD cannot be derived from itself`
    const unknown = wanted.filter((id) => !findTrddAcrossRoots(designDir, id))
    if (unknown.length) return `${field}: ${unknown.join(', ')} names no TRDD of this corpus. Create it first, then name it`
  }
  const was = { npt: idsOf(fm['npt']), eht: idsOf(fm['eht']), 'derived-trdds': idsOf(fm['derived-trdds']) }
  if (field === 'derived-trdds') {
    const strangers = wanted.filter((id) => parentOf(id) !== trdd.id)
    if (strangers.length) return `derived-trdds: ${strangers.join(', ')} does not name ${trdd.id} in parent-trdd. Set that first, or name it in depends-on if it was not created for this TRDD`
  }
  const leaving = field === 'derived-trdds' ? was[field].filter((id) => !wanted.includes(id)) : []
  const is = { ...was, [field]: wanted }
  if (field === 'derived-trdds') is.eht = [...was.eht.filter((id) => !leaving.includes(id)), ...wanted.filter((id) => !was.npt.includes(id) && !was.eht.includes(id))]
  else {
    const kept = was['derived-trdds'].filter((id) => is.npt.includes(id) || is.eht.includes(id) || !was[field].includes(id))
    is['derived-trdds'] = [...new Set([...kept, ...wanted.filter((id) => parentOf(id) === trdd.id)])]
  }
  for (const id of new Set([...was.npt, ...was.eht, ...was['derived-trdds'], ...wanted])) {
    const child = findTrddAcrossRoots(designDir, id)
    if (!child || parentOf(id) !== trdd.id) continue
    const before = flockFaults(child, was)
    const fault = [...flockFaults(child, is)].find((f) => !before.has(f))
    if (fault) return `${field}: ${flockRefusal(child, trdd.id, fault)}`
  }
  const stillFirst = leaving.filter((id) => was.npt.includes(id))
  if (stillFirst.length) return `derived-trdds: ${stillFirst.join(', ')} is in npt too. Take it out of npt first`
  if (field === 'derived-trdds') return [['derived-trdds', idList(wanted)], ['eht', idList(is.eht)]]
  return is['derived-trdds'].length + was['derived-trdds'].length === 0 ? [] : [['derived-trdds', idList(is['derived-trdds'])]]
}

/**
 * SET one frontmatter field, under the document lock, through the same candidate gate
 * `trddgrep edit` is judged by (TRDD-I8UC56GZ).
 *
 * WHY THIS EXISTS. Before it, changing a field meant `trddgrep edit --at-line N --expect
 * … --replace …` — a LINE NUMBER standing in for the field you meant. The staleness
 * guard makes that safe against a moved line, but nothing makes it safe against a field
 * that is simply ABSENT: the card this very session hand-authored was patched twice with
 * a regex anchored on a `created-by:` line it did not have, both inserts failed SILENTLY,
 * and the card then claimed a state it did not carry. `setFrontmatterField` inserts a
 * missing field rather than matching nothing, so the no-op shape cannot occur.
 *
 * `column` is REFUSED here on purpose. A column change is half of a transition — the
 * other half is the zone `git mv` — and a verb that wrote one without the other is how a
 * card ends terminal in the OPEN zone. `moveTrdd` owns that, and pointing at it is more
 * use than performing half of it.
 *
 * `bump` defaults TRUE: a field set changes what the card ASSERTS, and the board sorts on
 * `updated:`. A mechanical repair (a re-spelling that changes no fact) passes false, the
 * same mechanical/semantic split the doctor's fixer already reports.
 */
export function setTrddField(
  designDir: string,
  id: string,
  field: string,
  value: string,
  opts: SetOptions = { iso: isoLocal().iso },
): Promise<TrddResult> {
  const write = () => setTrddFieldOnly(designDir, id, field, value, opts)
  // Each of these is judged by a field of ANOTHER TRDD: its column, or its parent-trdd.
  return ['depends-on', 'npt', 'eht', 'derived-trdds', 'parent-trdd'].includes(field) ? withDependencyLock(designDir, write) : write()
}

/**
 * LOWER a false `mandated-by` (TRDD-3QXDD87D, issue 77): the one write of that field after a TRDD is created. Never upwards or sideways, so
 * it can take a claim back and never make one. It writes the field and one Approval log line, and nothing else, `updated:` included. An
 * archived TRDD is refused, as by every write (order of the USER, 2026-09-24). Who runs it is not proven; the log says who claimed it and
 * why. A lower title may not reach the floor of the TRDD: the write goes through and lint reports the gap (MANDATE-FORGED).
 */
export function lowerMandate(
  designDir: string,
  id: string,
  value: string,
  opts: { approver: string; reason: string; iso: string },
): Promise<TrddResult> {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
    const unparsed = writeRefusal(designDir, trdd, 'set')
    if (unparsed) return { ok: false, status: 409, error: unparsed }
    const archived = archivedWriteRefusal(trdd.zone, 'to lower `mandated-by:`')
    if (archived) return { ok: false, status: 409, error: archived }
    const unsafe = refuseUnsafe([['value', value], ['approver', opts.approver], ['iso', opts.iso]], [['reason', opts.reason]])
    if (unsafe) return unsafe
    const titles = Object.keys(AUTHORITY_RANK).join(', ')
    if (!Object.hasOwn(AUTHORITY_RANK, value)) return { ok: false, status: 400, error: `refusing the set: ${JSON.stringify(value)} is no title. Give one of: ${titles}` }
    if (!opts.reason.trim()) return { ok: false, status: 400, error: 'refusing the set: say why in --reason' }
    const was = String(trdd.frontmatter?.['mandated-by'] ?? '').trim()
    if (!was) return { ok: false, status: 409, error: `refusing the set: ${trdd.id} has no mandated-by, so there is no claim to lower` }
    // `self` is the old spelling of no title.
    const held = was.toLowerCase() === 'self' ? 'none' : was.toLowerCase()
    // A word that is no title has no rank to compare: the one way down from it is none.
    const titled = Object.hasOwn(AUTHORITY_RANK, held)
    if (!titled && value !== 'none') return { ok: false, status: 409, error: `refusing the set: ${JSON.stringify(was)} is no title, so mandated-by can be lowered only to none` }
    if (titled && AUTHORITY_RANK[value] >= AUTHORITY_RANK[held]) {
      return { ok: false, status: 409, error: `refusing the set: ${JSON.stringify(value)} is not lower than ${JSON.stringify(was)}. mandated-by can only be lowered` }
    }
    const floor = String(trdd.frontmatter?.['min-approval-requirement'] ?? TIER_TO_REQUIREMENT[String(trdd.frontmatter?.['approval-tier'])] ?? 'none').trim().toLowerCase()
    const short = AUTHORITY_RANK[value] < (AUTHORITY_RANK[floor] ?? 0)
      ? ` This is below min-approval-requirement: ${floor}, so this TRDD still needs that approval and lint reports it.`
      : ''
    const before = fs.readFileSync(trdd.filePath, 'utf-8')
    const content = appendApprovalLog(
      setFrontmatterField(before, 'mandated-by', value),
      `- ${opts.iso} — mandated-by lowered from ${was} to ${value} by ${opts.approver}.${reasonTail(opts.reason)}${short}`,
    )
    const refused = headerRefusal(before, content, trdd.filePath, 'set', { writes: [['mandated-by', value]] })
    if (refused) return refused
    writeDocumentSync(trdd.filePath, content)
    return { ok: true, id: trdd.id, value, column: trdd.column, filePath: trdd.filePath, ...(short ? { cleanupWarning: short.trim() } : {}) }
  })
}

/** The fields that every TRDD has, and those that are a list of links: `set --unset` takes neither line away (TRDD-043ZEJRF). */
const REQUIRED_FIELDS: ReadonlySet<string> = new Set(['trdd-id', 'title', 'column', 'status', 'created', 'updated', 'current-owner', 'created-by', 'task-type', 'min-approval-requirement'])
const LINK_LISTS: ReadonlySet<string> = new Set(['depends-on', 'npt', 'eht', 'derived-trdds'])

/** Why `--unset` leaves this field, or null when it may take it away. */
function keptFieldRefusal(field: string): string | null {
  if (field === 'blocked-by') return blockedByWriteRefusal(toolCommand('trddgrep'))
  if (REQUIRED_FIELDS.has(field)) return `refusing to remove \`${field}:\`: every TRDD has it`
  if (field === 'approved' || (RECORD_ONLY_FIELDS as readonly string[]).includes(field)) return `refusing to remove \`${field}:\`: it records a decision, and only the command that made the decision writes it`
  if (LINK_LISTS.has(field)) return `refusing to remove \`${field}:\`: empty it instead, with \`${toolCommand('trddgrep')} set <id> ${field} "[]"\``
  return null
}

/** REMOVE a header field with its whole value, under the guards of `set` (TRDD-043ZEJRF, issue 76). */
export function unsetTrddField(designDir: string, id: string, field: string, opts: { iso: string; bump?: boolean }): Promise<TrddResult> {
  const write = (): Promise<TrddResult> => withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
    const unparsed = writeRefusal(designDir, trdd, 'set')
    if (unparsed) return { ok: false, status: 409, error: unparsed }
    const archived = archivedWriteRefusal(trdd.zone, `to remove \`${field}:\``)
    if (archived) return { ok: false, status: 409, error: archived }
    if (!FIELD_KEY_GRAMMAR.test(field)) return { ok: false, status: 400, error: 'refusing the set: a field name is a letter then letters, digits, hyphen or underscore' }
    const kept = keptFieldRefusal(field)
    if (kept) return { ok: false, status: 409, error: kept }
    // `set` may correct the superseded-by of a finished TRDD; taking the link away would lose what replaced it.
    const finished = frozenRefusal(trdd, `to remove \`${field}:\``)
    if (finished) return { ok: false, status: 409, error: finished }
    const before = fs.readFileSync(trdd.filePath, 'utf-8')
    const migrated = migrateLegacyApprovalTier(before).content
    let content = removeFrontmatterField(migrated, field)
    // Judged on the file as it is: the migration takes the old approval-tier away by itself, and that is the removal asked for.
    if (removeFrontmatterField(before, field) === before) return { ok: false, status: 409, error: `refusing the set: ${trdd.id} has no \`${field}:\`, so there is nothing to remove` }
    if (opts.bump !== false) content = setFrontmatterField(content, 'updated', opts.iso)
    const violations = introducedViolations(candidateFrontmatter(before.split('\n')), candidateFrontmatter(content.split('\n')), trdd.zone)
    if (violations.length) return { ok: false, status: 409, error: `refusing the set — it would introduce: ${violations.join('; ')}` }
    const refused = headerRefusal(before, content, trdd.filePath, 'set')
    if (refused) return refused
    writeDocumentSync(trdd.filePath, content)
    return { ok: true, id: trdd.id, column: trdd.column, filePath: trdd.filePath }
  })
  // A parent-trdd that goes is read by the writes of other TRDDs, as one that changes is.
  return field === 'parent-trdd' ? withDependencyLock(designDir, write) : write()
}

/** Where a `superseded-by` that names no TRDD goes: what replaced the card is said in the reason of a cancellation. */
const supersededWay = (): string => `. If what replaced it is no TRDD (an issue of another repository, for one), cancel it and say what replaced it: \`${toolCommand('trddgrep')} move <id> cancelled --reason "<what replaced it>"\``

/** `userOrder`: what the user said when they ordered a change of min-approval-requirement, the only way to lower it (TRDD-9WAVSETD). */
type SetOptions = { iso: string; bump?: boolean; userOrder?: string }

function setTrddFieldOnly(designDir: string, id: string, field: string, value: string, opts: SetOptions): Promise<TrddResult> {
  return withTrddLock(designDir, id, async () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
    // Parse-error guard: see unparsedCardRefusal.
    const unparsed = writeRefusal(designDir, trdd, 'set')
    if (unparsed) return { ok: false, status: 409, error: unparsed }
    // G3 (D8): checked before anything else, so no field of an archived card can land.
    const archived = archivedWriteRefusal(trdd.zone, `to set \`${field}:\``)
    if (archived) return { ok: false, status: 409, error: archived }
    if (field === 'column') {
      return {
        ok: false,
        status: 409,
        error: columnSetRefusal(),
      }
    }
    if (field === 'trdd-id') return { ok: false, status: 409, error: TRDD_ID_REFUSAL }
    if (field === 'blocked-by') return { ok: false, status: 409, error: blockedByWriteRefusal(toolCommand('trddgrep')) }
    // A finished card takes `set` of `superseded-by` and `updated` only (issue 62).
    const finished = field === 'superseded-by' || field === 'updated' ? null : frozenRefusal(trdd, `to set \`${field}:\``)
    if (finished) return { ok: false, status: 409, error: finished }
    // A newline in the value would write ARBITRARY frontmatter — `parent: "X\nmandate:
    // true"` forges the exact approval record the zone routing exists to gate. The same
    // guard createTrdd carries, for the same reason, on the other write path.
    // TRDD-BIARK6KN: the value class is the shared one (C0, DEL, C1, U+2028/9, non-characters, lone surrogates), judged RAW and never trimmed:
    // a value ending in U+2028 passed the identity check (which trims) and was written untrimmed. The name must also fit the key grammar,
    // which refuses a quoted key, a key with a space before the colon and a merge key.
    if (!FIELD_KEY_GRAMMAR.test(field)) {
      return { ok: false, status: 400, error: 'refusing the set: field and value must be one line, and a field name is a letter then letters, digits, hyphen or underscore (no colon, space, quote or control character)' }
    }
    const unsafeSet = refuseUnsafe([['value', value], ['iso', opts.iso]], [['reason', opts.userOrder]])
    if (unsafeSet) return unsafeSet
    // The rule for `updated:` (no future, no impossible date), with or without --no-bump: the automatic stamp no longer
    // overwrites a bad value. Judged on the RAW value (issue 62 review, finding 1): a padded, impossible or empty value ("" is what a
    // failed `$(date)` sends) skipped the future check and reached a gate that trims and skips an empty value, so it was written.
    if (field === 'updated') {
      if (!ISO_OFFSET_RE.test(value)) {
        return { ok: false, status: 409, error: `refusing the set — updated: ${JSON.stringify(value)} is not ISO 8601 with a local offset (YYYY-MM-DDTHH:MM:SS+HHMM)` }
      }
      const badStamp = updatedValueRefusal(value)
      if (badStamp) return { ok: false, status: 409, error: `refusing the set — ${badStamp}` }
    }
    // TRDD-GJDICB30 gap 3: `set superseded-by` refuses prose. It keeps accepting what the readers accept (one or several 8-character ids, each
    // with an optional TRDD- prefix, bare or in brackets; frozen-card-writes pins [TRDD-id]); `move --superseded-by` stays on its narrower one-id
    // grammar. Before, any prose was written and the corpus then read it as a dangling reference.
    const supersededRefusal = field === 'superseded-by' ? supersededByListRefusal(value) : null
    if (supersededRefusal) return { ok: false, status: 400, error: supersededRefusal + supersededWay() }
    if (field === 'key-phrases') {
      const bad = keyPhraseRefusal(value)
      if (bad) return { ok: false, status: 400, error: `refusing the set — ${bad}` }
      value = keyPhrasesValue(value)
    }
    if (field === 'parent-trdd') value = writtenId(value)
    if (field === 'npt' || field === 'eht' || field === 'derived-trdds') value = writtenIdList(value)
    const named = field === 'depends-on' || field === 'npt' ? await namedDependencies(designDir, trdd, field, value) : null
    if (named && !named.ok) return { ok: false, status: 409, error: `refusing the set — ${named.error}; nothing was changed` }
    const derived = field === 'npt' || field === 'eht' || field === 'derived-trdds' ? derivedEdits(designDir, trdd, field, value) : null
    if (typeof derived === 'string') return { ok: false, status: 409, error: `refusing the set — ${derived}; nothing was changed` }
    // ONE read, held as `before`. The first version re-read the file for the gate's
    // "before" side — harmless inside the lock (no other writer) but it made the
    // comparison look like it might be against a different state than the one edited.
    const before = fs.readFileSync(trdd.filePath, 'utf-8')
    let content = migrateLegacyApprovalTier(before).content
    content = setFrontmatterField(content, field, value)
    if (derived) content = withFields(content, derived)
    // `set <id> updated <iso>` writes the caller's value: the automatic stamp would overwrite it (TRDD-LE34YA5F).
    if (opts.bump !== false && field !== 'updated') content = setFrontmatterField(content, 'updated', opts.iso)

    // THE SAME GATE, on the same bytes, inside the same lock. A setter that skipped it
    // would be a second write path with a second (absent) predicate — the drift this
    // card exists to remove.
    // WHAT THIS GATE DOES AND DOES NOT COVER, stated because "the same gate as edit" is
    // true and easy to over-read. It is the same PREDICATE, and that predicate polices
    // seven things: column, a pipeline value in status:, trdd-id shape, a colon in title,
    // the three ISO date fields, and min-approval-requirement. `set` can write ANY field,
    // so `severity: not-a-severity` lands — measured. Field-value vocabularies beyond
    // those seven are the doctor's to report, not this gate's to refuse.
    //
    // The "before" side is POST-migration, so a violation the migration itself introduced
    // would be invisible here. It cannot happen today — the migration only ever writes a
    // decoded ladder title, which the predicate accepts — so this is a latent coupling
    // worth naming, not a defect.
    const violations = introducedViolations(
      candidateFrontmatter(before.split('\n')),
      candidateFrontmatter(content.split('\n')),
      trdd.zone,
    )
    if (violations.length) {
      return { ok: false, status: 409, error: `refusing the set — it would introduce: ${violations.join('; ')}` }
    }
    // 3P-FLD-202 to 204: what the TRDD depends on, what of it is open and the column it stands in are ONE write, so no reader
    // ever sees a list without the state that follows from it.
    let dependencyMove: { from: string; to: string } | undefined
    // `set` prints the value it was given, so it must be what the reader gets: not nothing, where YAML takes the text for syntax (`|`, `&a`,
    // `# x`; TRDD-ABLVTBWT), and nothing else (TRDD-RVOOBX7W). The title has a rule of its own below.
    const [reads, meant] = [headerFields(content, trdd.filePath), headerFields(`---\n${field}: ${value}\n---\n`, trdd.filePath)]
    const nothing = !/^(?:|null|~|\[\s*\]|""|'')$/i.test(value.trim()) && (meant[field] === undefined || meant[field] === null || meant[field] === '')
    if (nothing || (field !== 'title' && fieldDiffers(reads, meant, field))) {
      return { ok: false, status: 409, error: `refusing the set — the header reads ${JSON.stringify(value)} in ${field} as ${nothing ? 'empty' : 'another value'}; put the value in quotes` }
    }
    const dependencyWrites: Array<[string, string | null]> = []
    if (named) {
      const { edits, moved } = dependencyEdits(dependencyCard(trdd), named.open)
      dependencyWrites.push(['depends-on', dependencyValue(named.deps)], ...edits)
      content = withFields(content, dependencyWrites)
      if (moved) {
        dependencyMove = moved
        content = appendApprovalLog(content, `- ${opts.iso} — column → ${moved.to}. ${field} was set; blocked-by is now ${dependencyValue(named.open)}.`)
      }
    }
    const lowersFloor = field === 'min-approval-requirement' && opts.userOrder !== undefined
    if (lowersFloor) {
      const was = headerFields(migrateLegacyApprovalTier(before).content, trdd.filePath)[field]
      content = appendApprovalLog(content, `- ${opts.iso} — ${field} changed from ${was ?? 'nothing'} to ${value || 'nothing'} by user.${reasonTail(opts.userOrder ?? '')}`)
    }
    const headerRefused = headerRefusal(before, content, trdd.filePath, 'set', { writes: dependencyWrites, fill: ['created-by', 'created'], lowersFloor })
    if (headerRefused) return headerRefused


    // ── THE RENAME (ai-maestro#171) ────────────────────────────────────────────────────
    //
    // WHY A TITLE WRITE RENAMES THE FILE. The card's filename carries a slug derived
    // from its title, and the create path derives it that way (`lib/trdd-create.ts`,
    // `trddSlugFromTitle`). `set <id> title …` rewrote the frontmatter and left the OLD
    // slug in the name, so the file no longer said what the card said — a reader, a
    // `ls`, and the create path's own derivation all disagreed. The id is extracted
    // POSITIONALLY from the filename (`TRDD_V2_FILENAME_RE`), so changing only the slug
    // tail cannot change the id: the card stays reachable by the id it always had.
    //
    // THE THREE STATEMENTS OF THE TITLE ARE ONE UNIT: the FILENAME's slug, the
    // FRONTMATTER's `title:`, and the BODY's H1. The create path mints all three from
    // the title, so a title write that updates only one of them leaves the card saying
    // two different things. The H1 is synced only when it is exactly `# <old title>`
    // (the shape the create path writes) — an author's own prose heading is not a
    // mirror of the title and is left alone. See `syncBodyH1`.
    //
    // ONLY FOR `title`. Every other field is metadata about the card, and a card whose
    // name changed because its `severity` changed would be a card nobody could find.
    //
    // THE COLLISION IS REFUSED, NEVER OVERWRITTEN. The guard is on the FULL TARGET PATH
    // (the card's own prefix — stamp and id8 — plus the new slug), not on the slug
    // alone: the id8 is part of the filename prefix, so two cards titled alike get two
    // DIFFERENT paths and coexist harmlessly. What the guard actually protects against
    // is a file already sitting at the exact target path — a stray artefact, or a second
    // card carrying the SAME stamp and id8 (a duplicate id, which the corpus should
    // never hold but which a hand-made fixture does). Overwriting would destroy
    // whatever is there. Refusing changes NOTHING: the refusal happens before the first
    // write, so the card keeps its old name, its old title, and its old bytes.
    //
    // ATOMIC WITH THE CONTENT WRITE. The rename happens FIRST, and everything that
    // follows — the content write AND the index re-stage — is compensated by undoing
    // the rename if it throws. The same find → move → edit → compensate shape
    // {@link editAfterMove} uses for the zone moves. The inverse order (write the
    // content, then rename) would leave a card with the NEW title under the OLD name if
    // the rename failed, which is precisely the half-applied state this must never
    // produce.
    //
    // NOT ENFORCED ON THE `edit` VERB — a KNOWN GAP, named so the next reader does not
    // assume the invariant is corpus-wide. `trddgrep edit` can rewrite a body H1 (or
    // anything else) and does not rename the file, so a card edited that way can carry
    // a heading that disagrees with its filename. Widening the rename to `edit` is a
    // SCOPE CHANGE beyond this fix (an `edit` may touch any line, and deciding which of
    // those is "the title" is a different question); it is recorded here rather than
    // silently left for someone to discover.
    let renamedTo: string | null = null
    let renameTracked = false
    let stagedRename: { from: string; to: string } | undefined
    if (field === 'title') {
      if (!titleSurvivesHeader(value)) {
        return { ok: false, status: 409, error: `refusing title for ${trdd.id} — YAML would not read it back as the same text (a number, a date, true or null, a leading quote, bracket or @, \` #\`, or a space at either end)` }
      }
      const target = renamedTrddPath(trdd, value)
      if (!target) {
        return {
          ok: false,
          status: 409,
          error: `refusing to rename ${trdd.id} — its filename is not a TRDD filename the slug grammar recognises, so the identifying part cannot be preserved`,
        }
      }
      if (target !== trdd.filePath) {
        if (fs.existsSync(target)) {
          return {
            ok: false,
            status: 409,
            error: `refusing to rename ${trdd.id} — ${path.basename(target)} already exists in design/${trdd.zone}/; nothing was changed`,
          }
        }
        try {
          renameTracked = renameTrddFile(trdd.filePath, target).tracked
        } catch (err) {
          return {
            ok: false,
            status: 409,
            error: `refusing to rename ${trdd.id} — ${(err as Error).message}`,
          }
        }
        renamedTo = target
        // The H1 travels with the rename: the card's heading must not keep saying the
        // title the filename and the frontmatter have both moved past.
        content = syncBodyH1(content, trdd.title ?? '', value)
      }
    }

    try {
      writeDocumentSync(renamedTo ?? trdd.filePath, content)
      // The `git mv` renamed the INDEX ENTRY: it carries over the blob already staged
      // for the old path and never re-reads the working tree. The content write above
      // landed in the WORKING TREE only, so without this the index would record a
      // rename carrying none of the edit — the same defect `stageMovedFile` exists for.
      //
      // INSIDE the compensated region, deliberately, AND ITS FAILURE REACHES THE CATCH.
      // A `git add` that fails (a lock, a concurrent writer) would otherwise leave the
      // card renamed and carrying the new content while the index held the OLD blob at
      // the NEW path — a half-applied state the comment above says this must never
      // produce. So the failure is RAISED, not swallowed: `stageMovedFile` REPORTS it
      // (it used to swallow it HERE, which is what made this compensation unreachable
      // for the one failure it was written for), and the throw below lands in the catch
      // that reverses the rename.
      if (renamedTo && renameTracked) {
        // TRDD-FVGJ5Q3D: the rename is STAGED in the caller's index by the `git mv` above and
        // the `git add -u` below; the CLI announces it (b07f5e2 swept an unannounced one into
        // an unrelated commit). The paths are relative to the git TOPLEVEL with both sides
        // realpath'd: on macOS the corpus may be spelled under /var (os.tmpdir) or through a
        // symlink while git reports /private/var/…, and a naive path.relative would then print
        // a ../../ path nobody can paste into `git commit --`. The old path no longer exists,
        // so it is resolved through its directory — the same directory the new path sits in.
        // COMPUTED BEFORE THE RE-STAGE, on purpose: a throw here lands in the catch, whose
        // `git mv` back is exact only while the index entry still carries the blob the first
        // `git mv` moved. After `git add -u` it would carry the NEW content back to the OLD
        // path, leaving a staged edit the undo never reverses.
        const { dir } = gitPlace(renamedTo)
        const top = gitTop(dir)
        if (top === null) throw new Error(`${dir} is in no git repository any more`)
        const announced = {
          from: path.relative(top, path.join(dir, path.basename(trdd.filePath))),
          to: path.relative(top, path.join(dir, path.basename(renamedTo))),
        }
        if (!stageMovedFile(renamedTo)) {
          throw new Error(
            `could not stage the renamed card ${path.basename(renamedTo)} — the index would otherwise hold the OLD blob at the NEW path`,
          )
        }
        stagedRename = announced
      }
    } catch (err) {
      // The bytes go back with the path: `before` is the card as it was before this
      // verb touched it, so the undo restores a card that is byte-identical to how it
      // started — not one that kept its old name and its new title.
      if (renamedTo) undoRenameTrddFile(trdd.filePath, renamedTo, renameTracked, before)
      throw err
    }
    // TRDD-FVGJ5Q3D: the title rename goes through `git mv`, which STAGES the rename in the
    // caller's index. That staging is kept on purpose — the board rule prescribes `git mv`
    // for card moves, and a plain rename leaves the new path untracked, so a later
    // `git commit -- old new` fails on the pathspec. But a staged rename the caller never
    // asked for got swept into an unrelated commit (b07f5e2). So the store REPORTS both
    // repo-relative paths whenever it staged one, and the CLI prints them: never silent.
    return {
      ok: true,
      id: trdd.id,
      value: content.match(new RegExp(`^${escapeRe(field)}: (.*)$`, 'm'))?.[1] ?? value,
      column: dependencyMove?.to ?? trdd.column ?? '',
      filePath: renamedTo ?? trdd.filePath,
      ...(stagedRename ? { stagedRename } : {}),
      ...(dependencyMove ? { dependencyMove } : {}),
    }
  })
}


/**
 * APPEND a line to a named `## ` section of a card's body, under the document lock.
 *
 * Body-only by construction: it never touches frontmatter, so the candidate gate has
 * nothing to judge and is not run — a gate that "passed" every body edit would be
 * decoration, and claiming one would be worse than having none. What IS enforced is the
 * heading shape and the one-line rule, because a `text` carrying a newline could open a
 * `---` fence and everything after it would read as a second frontmatter block.
 *
 * `updated:` is bumped by default for the same reason `set` bumps it: prose appended to a
 * card changes what the card asserts, and the board sorts on `updated:`.
 *
 * #167: this is the CLI `append` verb's backing function. It checks the heading itself and
 * refuses an unmatched one (status 400) unless opts.create is set, then calls
 * `appendToSection`, which makes a section that is not there.
 * An unmatched heading used to silently append a brand-new `## <heading>` at EOF, so
 * `append <id> STATE "x"` on a card whose heading is `## ⏵ STATE — READ THIS FIRST ON
 * RESUME` (no exact-text match) minted a duplicate `## STATE` section instead of erroring —
 * observed 4 times in one session. The caller now must pass `--create` to opt back into
 * that. A finished card takes an append under `## Approval log` only (IND base §12 freezes
 * the body; the Approval log is append-only and exempt from the freeze).
 */
export function appendTrddSection(
  designDir: string,
  id: string,
  heading: string,
  text: string,
  opts: { iso: string; bump?: boolean; create?: boolean },
): Promise<TrddResult> {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
    // Parse-error guard: see unparsedCardRefusal.
    const unparsed = writeRefusal(designDir, trdd, 'append')
    if (unparsed) return { ok: false, status: 409, error: unparsed }
    // G2 (D8): an archived card takes no append at all — not even to `## Approval log`,
    // whose exemption below is IND rule 12's carve-out for a finished card NOT yet archived.
    const archived = archivedWriteRefusal(trdd.zone, 'the append')
    if (archived) return { ok: false, status: 409, error: archived }
    const marker = heading.startsWith('## ') ? heading : `## ${heading}`
    if (/[\r\n\u0000-\u001f]/.test(text) || /[\r\n\u0000-\u001f]/.test(heading)) {
      return { ok: false, status: 400, error: 'the heading and the text must each be one line — a newline here could open a second `---` fence and everything after it would read as frontmatter' }
    }
    // The wider one-line class (TRDD-BIARK6KN): DEL, C1, U+2028/9 and the rest would otherwise reach the throwing backstop in appendToSection and escape this verb as a 500; the tab stays refused here, as above.
    const unsafeAppend = refuseUnsafe([['text', text], ['heading', heading], ['iso', opts.iso]])
    if (unsafeAppend) return unsafeAppend
    // A finished card takes an append under `## Approval log` only (issue 62), into an existing section or a new one. Judged on
    // `marker`, the heading that would be written, and before the missing-section 400 so it never suggests `--create`.
    const isApprovalLog = marker.replace(/^##\s*/, '').trim().toLowerCase() === 'approval log'
    // That exception is for a log line: the text lands raw, so a `#` heading or a setext underline (`---`, `===`) would add a
    // section, and a code fence or a leading `<` (an HTML comment or block) would hide what follows. A task box would add an open box
    // that check-box may not tick on a finished card, so the card would claim unfinished work (issue 62 review, finding 7).
    const addsBlock = /^(#{1,6}(\s|$)|```|~~~|<|[-=]+$|([-*+]|\d+[.)])\s+\[[ xX]\])/.test(text.trim())
    const finished = isApprovalLog && !addsBlock ? null : frozenRefusal(trdd, isApprovalLog ? 'an Approval log line that is a heading, a setext underline, a code fence, an HTML opener or a task box' : 'the append')
    if (finished) return { ok: false, status: 409, error: finished }
    let content = fs.readFileSync(trdd.filePath, 'utf-8')
    const willCreate = findHeadingLine(content.split('\n'), heading) === -1
    if (willCreate && !opts.create) {
      return {
        ok: false,
        status: 400,
        errorClass: 'NOT-FOUND',
        error: `no section named "${heading}"; existing sections: ${existingSectionHeadings(content).join(', ') || '(none)'} — pass --create to add it`,
      }
    }
    const before = content
    content = appendToSection(content, marker, text)
    if (opts.bump !== false) content = setFrontmatterField(content, 'updated', opts.iso)
    const refused = headerRefusal(before, content, trdd.filePath, 'append')
    if (refused) return refused
    writeDocumentSync(trdd.filePath, content)
    return { ok: true, id: trdd.id, column: trdd.column ?? '', filePath: trdd.filePath, created: willCreate }
  })
}

/**
 * TICK (or untick) the Nth acceptance checkbox of a card, addressed by ORDINAL rather
 * than by line number.
 *
 * The line-number route works and is CAS-guarded — `edit --at-line 68 --expect '- [ ]'`
 * — but the caller must first FIND line 68, and the number it finds is a proxy for "the
 * first unchecked box". The terminal-column gate counts these boxes, so getting one wrong
 * is not cosmetic: it is the difference between a card that may archive and one that may
 * not.
 *
 * Fenced code is skipped, exactly as `countAcceptanceBoxes` skips it, so the ordinals
 * this verb accepts and the ones the gate counts are the same ordinals.
 */
export function checkTrddBox(
  designDir: string,
  id: string,
  ordinal: number,
  opts: { iso: string; check?: boolean; bump?: boolean },
): Promise<TrddResult> {
  return withTrddLock(designDir, id, () => {
    const trdd = findTrdd(designDir, id)
    if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
    // Parse-error guard: see unparsedCardRefusal.
    const unparsed = writeRefusal(designDir, trdd, 'check-box')
    if (unparsed) return { ok: false, status: 409, error: unparsed }
    // G1 (D8): ticking a box on an archived card would change the checklist the archive
    // transition was judged on — history, not a to-do list.
    const archived = archivedWriteRefusal(trdd.zone, 'to change a checkbox')
    if (archived) return { ok: false, status: 409, error: archived }
    const finished = frozenRefusal(trdd, 'to change a checkbox')
    if (finished) return { ok: false, status: 409, error: finished }
    const content = fs.readFileSync(trdd.filePath, 'utf-8')
    const lines = content.split('\n')
    const mark = opts.check === false ? ' ' : 'x'
    // ONE walker, shared with the terminal-column gate (lib/trdd-body.ts). The ordinal a
    // caller passes here and the count that gate makes are now the SAME traversal, so
    // they cannot drift into ticking one box while the gate counts another.
    const boxes = acceptanceBoxes(lines)
    const box = boxes[ordinal - 1]
    if (!box) {
      return { ok: false, status: 404, error: `no acceptance box ${ordinal} — the card has ${boxes.length} (fenced code is not counted, matching the terminal gate)` }
    }
    if (box.mark === mark) {
      return { ok: false, status: 409, error: `box ${ordinal} is already \`[${mark}]\` — refusing a write that changes nothing, because a no-op that reports success is how a card comes to claim a state it does not carry` }
    }
    lines[box.index] = `${box.prefix}${mark}${box.suffix}`
    let next = lines.join('\n')
    if (opts.bump !== false) next = setFrontmatterField(next, 'updated', opts.iso)
    const refused = headerRefusal(content, next, trdd.filePath, 'check-box')
    if (refused) return refused
    writeDocumentSync(trdd.filePath, next)
    return { ok: true, id: trdd.id, column: trdd.column ?? '', filePath: trdd.filePath }
  })
}

/**
 * ARCHIVE a TRDD (git mv → archived/). Two modes (TRDD-MQE5D28T D2/D7):
 * - `state` given → the card is archived AS that finished column (the `move <id> completed` path).
 * - `state` omitted → ARCHIVE AS-IS: the column is kept byte-for-byte, because an archived card is
 *   "photographed forever in the state it was when it was archived" (owner ruling 2026-09-24).
 *   This is how a `failed` card is archived: it stays `failed`, now definitive.
 */
export function archiveTrdd(
  designDir: string,
  id: string,
  opts: {
    approver: string
    state?: ArchiveState
    reason?: string
    supersededBy?: string
    iso: string
    clearBlocker?: boolean
    /** Move it although that breaks the order of the columns; needs a reason, and the Approval log names what was skipped (TRDD-KU91EW63). */
    allowSkip?: boolean
    worktreeOnly?: 'move' | 'archive'
    /** Move it only if it stands in this column, else refuse as STALE (TRDD-TP2D0KV5). */
    expectColumn?: string
    /**
     * THE APPROVAL RECORD TO WRITE, when a judge was NAMED (ai-maestro#181).
     *
     * DISTINCT FROM `approver` — see `advanceColumn`'s own note. `approver` is who
     * ACTED and defaults to `main-agent@<project-id>` on a registry-free machine, so
     * it cannot answer "was a judge named?". This option is set ONLY by a caller that
     * received a judge BY NAME (the `move` verb's `--approver` flag).
     *
     * It is an OPTION so the dedicated `archive` verb and the HTTP archive route keep
     * their current behaviour by construction: they pass no judge, so they write no
     * record. (The dedicated `archive` verb DOES record an approver in its log line
     * and in the card's Approval log — that is a DIFFERENT fact from the approval
     * RECORD, and this fix does not change it.)
     */
    approval?: { judge: string }
  },
): Promise<TrddResult> {
  return withDependents(designDir, id, opts.iso, opts.state, () => archiveTrddOnly(designDir, id, opts))
}

function archiveTrddOnly(designDir: string, id: string, opts: Parameters<typeof archiveTrdd>[2]): Promise<TrddResult> {
  return withTrddLock(designDir, id, async () => {
  const trdd = findTrdd(designDir, id)
  if (!trdd) return { ok: false, error: 'TRDD not found', status: 404 }
  // Parse-error guard: see unparsedCardRefusal.
  const unparsed = writeRefusal(designDir, trdd, 'archive')
  if (unparsed) return { ok: false, status: 409, error: unparsed }
  const moved = columnChanged(trdd, opts.expectColumn)
  if (moved) return moved
  // THE SINK CHECKS (TRDD-BIARK6KN), before ANY move or write: moveZone runs far below, and a refusal raised after it would leave the card moved.
  // supersededBy is judged whatever the state is: a state other than superseded drops it silently, and a hostile value must not pass that way.
  let supersededId: string | undefined
  if (opts.supersededBy) {
    const parsed = parseSupersededById(opts.supersededBy)
    if (!parsed.ok) return { ok: false, status: 400, error: parsed.reason + supersededWay() }
    supersededId = parsed.id
  }
  // state is a column name written raw into the header (the CLI limits it to the three finished states, a library caller is not limited), so it gets the same class check before moveZone.
  const unsafe = refuseUnsafe([['approver', opts.approver], ['judge', opts.approval?.judge], ['iso', opts.iso], ['state', opts.state]], [['reason', opts.reason]])
  if (unsafe) return unsafe
  // `refused` is a column, not a zone — a refused proposal is OPEN (not terminal) and
  // archives through this same function like any other proposals/ or tasks/ card, once
  // its author decides to (owner ruling 2026-09-24). An ALREADY-archived card is refused
  // outright, with no exception (D8, G9). The in-place archived → superseded rewrite that
  // TRDD-MUB7NTRF added here is withdrawn: it overwrote the column an archived card was
  // "photographed" in. That a newer card replaces an archived one is recorded on the LIVE
  // replacement, as `supersedes:`.
  if (trdd.zone === 'archived') {
    return {
      ok: false,
      status: 409,
      error: `${trdd.id} is already archived — ${archivedWriteRefusal('archived', 'a second archive')}. To record that a newer card replaces it, set \`supersedes: [${trdd.id}]\` on the replacement`,
    }
  }
  // TRDD-XCQ9TDSK: `advanceColumn` (TRDD-ISGUYYLN) owns the leaving-`blocked`
  // invariant for every WORKING-column move, but a blocked card archiving straight
  // to a terminal column never went through it — `archiveTrdd` had no blocked-by
  // handling at all, so the card landed in archived/ still carrying `blocked-by:`,
  // and a terminal card's body is frozen (IND base step 12), so nothing could ever
  // repair it afterwards. `trddgrep validate` then raises GRAPH-DANGLING-BLOCKER on
  // a card no later edit can fix. Same contract as ISGUYYLN, copied rather than
  // shared (the card says extraction into a helper is not required): refuse while
  // a named blocker is still open or unresolvable, unless `clearBlocker` overrides;
  // otherwise clear it in THIS write, before the card leaves tasks/ for good.
  // The column the card will carry in archived/: the requested finished column, or — archive
  // as-is — the one it has now.
  const finalColumn = opts.state ?? trdd.column ?? ''
  if (opts.worktreeOnly === 'move' && expectedZone(finalColumn, trdd.frontmatter) !== 'archived') {
    return { ok: false, status: 409, error: '--no-stage applies only to moves into archived/' }
  }
  let clearBlockedBy = false
  // Only when a finished column is REQUESTED: archiving a blocked card as-is is giving up on it,
  // so open blockers must not refuse it, and its blocked-by/pre-block-column are part of the
  // photograph (D2) — never cleared.
  // 3P-FLD-203: a blocked TRDD may be cancelled or superseded, so only a column that claims completion is held by an open dependency.
  const claimsCompletion = COMPLETION_CLAIMING_COLUMNS.has(finalColumn)
  const dependencies = claimsCompletion ? await dependencyState(designDir, trdd.frontmatter ?? {}) : null
  if (dependencies && dependencies.open.length > 0 && !opts.clearBlocker) {
    return { ok: false, status: 409, error: `cannot move ${trdd.id} to '${finalColumn}' — it depends on ${textsOf(dependencies.open)}, not completed yet. Complete that first, or take it out of depends-on if this TRDD does not depend on it (\`--clear-blocker\` takes out all that are open)` }
  }
  if (opts.state && (claimsCompletion || opts.clearBlocker) && !dependencies && trdd.column === 'blocked') {
    const refs = blockedByRefs(trdd.frontmatter?.['blocked-by'])
    if (refs.length > 0) {
      if (opts.clearBlocker) {
        clearBlockedBy = true
      } else {
const stillOpen = refs.filter((ref) => {
          // Cross-root (TRDD-SEDTR2J8): the same resolver as the advanceColumn twin, so the two exits agree.
          const blocker = findTrddAcrossRoots(designDir, ref)
          return !blocker || !SHIPPED.has(blocker.column)
        })
        if (stillOpen.length > 0) {
          return {
            ok: false,
            error: `Cannot leave blocked — still open or unresolvable: ${stillOpen.join(', ')} (use --clear-blocker to override)`,
            status: 409,
          }
        }
        clearBlockedBy = true
      }
    }
  }
  // THE CHECKLIST GATE, ON THE WRITE PRIMITIVE (TRDD-I8UC56GZ). It existed only as
  // `rejectIncompleteChecklist` in lib/trdd-authz.ts — which returns a `NextResponse`,
  // so it is reachable from the HTTP route and from nothing else. `trddgrep move` would
  // therefore have archived cards the API refuses, and it gated only the literal string
  // `completed`, never `complete`/`published`/`live`, which the linter treats as the same
  // terminal claim. Guarding the primitive covers every caller, present and future — the
  // lesson this repo learned the other way round when a per-call-site guard could not see
  // a compensation path that wrote through the same function.
  //
  // The gate itself is `completionGateRefusal` (TRDD-GCHCG10O), shared with `advanceColumn`
  // so the archive route and the in-place route of `move` refuse the same cards; it also
  // carries the npt/eht flock gate, the other half of what lint calls a false completion.
  //
  // Keyed on the FINAL column, not the request: a card archived as-is while `complete`
  // (release-via publish, so still in tasks/) still claims completion and must prove it.
  const completionRefusal = await completionGateRefusal(designDir, trdd, finalColumn)
  if (completionRefusal) return { ok: false, status: 409, error: completionRefusal }
  // THE DERIVED-LINK GATE ON THE ARCHIVE WRITE (issue 48, TRDD-Y033P6CY). `move <id> cancelled` routes
  // here through archiveTrdd and never through advanceColumn, so the gate must sit on this primitive too.
  // See `derivedLinkGateRefusal`.
  const derivedRefusal = await derivedLinkGateRefusal(designDir, trdd, finalColumn, true)
  if (derivedRefusal) return { ok: false, status: 409, error: derivedRefusal }
  const claimRefusal = await stateClaimGateRefusal(trdd, finalColumn, true) ?? await deadReferenceGateRefusal(designDir, trdd, finalColumn, true, supersededId)
  if (claimRefusal) return { ok: false, status: 409, error: claimRefusal }
  // Every card entering archived/ is judged, whatever column it keeps (a failed card archived as-is too).
  const archivePathRefusal = homePathGateRefusal(trdd, opts.reason)
  if (archivePathRefusal) return { ok: false, status: 409, error: archivePathRefusal }
  // Archived as it is, the TRDD keeps its column, so there is no move to judge.
  const order = orderGate(trdd, finalColumn, opts.allowSkip, opts.reason)
  if ('refusal' in order) return order.refusal
  // THE SOLE-CLAIM ARCHIVE GUARD (TRDD-7V7UDHSD): refused before any byte is written, like the derived gate above.
  // See soleClaimArchiveRefusal for the WHY.
  const soleClaimRefusal = await soleClaimArchiveRefusal(designDir, trdd)
  if (soleClaimRefusal) return { ok: false, status: 409, error: soleClaimRefusal }
  // The move into archived/ is made further down, once the header guard has judged what would be written (TRDD-BIARK6KN).
  // status: archived, written in the SAME edit that moves the card — before it becomes
  // archived and (per IND base step 12) frozen for good.
  // `column` is written ONLY when a finished column was requested; as-is keeps it untouched.
  const edits: Array<[string, string | null]> = [['updated', opts.iso], ['status', statusForZone('archived')]]
  if (opts.state) edits.unshift(['column', opts.state])
  // THE APPROVAL RECORD, WHEN THE MOVE NAMES AN APPROVER (ai-maestro#181).
  //
  // THE ORDER IS THE WHOLE POINT, and it is INHERENT rather than arranged: these fields
  // go into the SAME `edits` array that `editAfterMove` writes, in the SAME atomic write
  // that moves the card into design/archived/. So they land on disk together with the
  // move — the card is never observed in a state where it is archived but still says
  // `approved: false`, and the archive's freeze (IND rule 12 / D8) never has a
  // contradiction to freeze. A two-write implementation (move, then edit) would put the
  // card in archived/ BEFORE the record was written, and the second write would be
  // REFUSED by the archived-card immutability guard — reproducing the very defect this
  // fixes, one step later.
  //
  // The archive-immutability guard is NOT weakened: it refuses writes to a card that is
  // ALREADY archived, and this write is the archiving transition's own closing write,
  // which the guard's own contract exempts ("The archiving transition's own closing
  // write is not a verb that calls this").
  for (const [k, v] of approvalRecordEdits(
    opts.approval ? { judge: opts.approval.judge, datetime: opts.iso } : undefined,
    trdd.frontmatter,
    finalColumn,
  )) {
    edits.push([k, v])
  }
  // WHY the normalized id (TRDD-BIARK6KN): what is written is the id parseSupersededById accepted (trimmed, UPPER CASE), never the raw caller text.
  if (opts.state === 'superseded' && supersededId) {
    edits.push(['superseded-by', supersededByFlowList(supersededId)])
  }
  let clearNote = ''
  if (dependencies) {
    const { deps, open } = dependencies
    if (open.length) {
      edits.push(['depends-on', dependencyValue(deps.filter((d) => !open.includes(d)))])
      clearNote = ` Took ${textsOf(open)} out of depends-on (--clear-blocker).`
    }
    edits.push(['blocked-by', '[]'])
  }
  // 3P-FLD-204: the restore point goes when the TRDD leaves blocked. A TRDD archived as it is stays in blocked and keeps it.
  if (opts.state && trdd.column === 'blocked') edits.push(['pre-block-column', null])
  if (clearBlockedBy) {
    edits.push(['blocked-by', '[]'])
    clearNote = opts.clearBlocker
      ? ' Cleared blocked-by (--clear-blocker override).'
      : ' Cleared blocked-by (all blockers terminal).'
  }
  const logLine = opts.state
      // WHY (TRDD-CFNN5M55): the old default "archived → <state>" read as a column transition FROM
      // 'archived'; the card's previous column is trdd.column, so name it explicitly; an absent column prints 'none'.
      ? `- ${opts.iso} — ${opts.state.toUpperCase()} by ${opts.approver}.${reasonTail(opts.reason ?? `archived as ${opts.state} (from column ${trdd.column || 'none'})`)}${clearNote}${order.log}`
      : `- ${opts.iso} — ARCHIVED (column kept: ${finalColumn}) by ${opts.approver}.${reasonTail(opts.reason ?? 'archived as-is — definitive')}`
  // THE HEADER GUARD (TRDD-BIARK6KN) judges the rendered card BEFORE any move, for both routes: a refusal after moveZone would leave the card moved.
  const source = fs.readFileSync(trdd.filePath, 'utf-8')
  const refused = headerRefusal(source, renderTrddEdit(source, edits, logLine), trdd.filePath, 'archive', { writes: edits })
  if (refused) return refused
  const stagedMove = opts.worktreeOnly ? undefined : moveZone(designDir, trdd, 'archived')
  if (stagedMove && 'refusal' in stagedMove) return { ok: false, status: 409, errorClass: 'FAILED', error: stagedMove.refusal }
  if (!stagedMove) {
    // The opt-in path publishes the rendered card without invoking git mv or git add.
    const result = await archiveWorktreeOnly(designDir, trdd.filePath, source => renderTrddEdit(source, edits, logLine))
    return { ok: true, id: trdd.id, from: trdd.zone, to: 'archived', column: finalColumn, ...result, tracked: false }
  }
  const { toPath: newPath, tracked } = stagedMove
  editAfterMove(designDir, trdd.filePath, newPath, tracked, edits, logLine)
  const unstaged = tracked && !stageMovedFile(newPath)
  return { ok: true, id: trdd.id, from: trdd.zone, to: 'archived', column: finalColumn, filePath: newPath, tracked, ...(unstaged ? { cleanupWarning: unstagedWarning(newPath) } : {}) }
  })
}
