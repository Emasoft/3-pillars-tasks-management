// Pure decisions of the handoffs mod (TRDD-0AL0B4Z0; its folder is TRDD-X07RDUFF). No `$` here and nothing is
// registered: increment 1 holds only the rules, so each one can be tested as a plain function. The wiring, a
// session.compact hook that writes the file before it calls next, is ./register.ts (increment 2).
//
// USER, 2026-11-18: "create a mod that enforce the saving of an handoff before every compacting in that folder."
// A handoff POINTS to the records, the TRDDs in work by id and the last commits. It copies no state out of a TRDD,
// because the STATE block of each TRDD is the record (TRDD-X07RDUFF, task 3). Every default is one named constant or
// one function, so the USER can change one without a redesign.

import { cleanMasked } from '../debug-log/logic'
import { oneLine } from '../mod-manager/logic'
import { draftId, folderUnder, projectBase, redact, type DraftsFolderFacts, type NoProject } from '../requirements-drafts/logic'

/** Where a handoff goes under the base folder of its project (USER, 2026-11-18: "./design/handoffs/ . All handoffs must go there."). */
export const HANDOFFS_FOLDER = 'design/handoffs'
/** Where the TRDDs a handoff points to are read: a TRDD in work is in the tasks folder, never in proposals or archived. */
export const TASKS_FOLDER = 'design/tasks'
/** The last line of a handoff that was written to its end. */
export const END_LINE = '<!-- handoff:end -->'
/**
 * The triggers of a compaction that get NO handoff: none. A precompute installs nothing by itself (its result is only
 * kept for the compaction that comes, SessionCompactTrigger in the generated types), but no source says that the
 * compaction that follows fires session.compact again, so leaving precompute out could end a compaction with no
 * handoff. So a precompute gets a handoff until a live probe shows the second event. Whether the two events then
 * give one file or two is not known: one only if both carry the same session id, message count and last handle
 * (compactionIdentity), which no source says.
 * The set names what is left out, never what is taken: a trigger a later Claude
 * Code adds must get a handoff, since the order says "before every compacting".
 */
export const NO_HANDOFF_TRIGGERS: ReadonlySet<string> = new Set()
/** Whether a subagent that compacts its own transcript gets a handoff: no, a handoff is of the session's conversation. */
export const HANDOFF_FOR_SUBAGENTS = false
/**
 * The triggers whose compaction is skipped when its handoff could not be saved. Only the person's own /compact: the
 * person is there, reads the reason and can compact again. An automatic compaction is never skipped: nobody may be
 * there to answer, and the hooks reference says of a blocked automatic compaction that the request fails when the
 * context limit was already hit. A trigger not named here goes on, for the same reason.
 */
export const SKIP_WHEN_UNSAVED: ReadonlySet<string> = new Set(['manual'])
/** How many of the last commits a handoff lists. */
export const MAX_COMMITS = 10
/**
 * The kanban columns that count as "in work": a TRDD someone took up and did not finish. backburner, approval, the
 * design columns and todo are not taken up yet; complete and the columns after it are done; blocked, failed and
 * superseded are not worked on.
 */
export const IN_WORK_COLUMNS: ReadonlySet<string> = new Set([
  'verify_assumptions', 'plan', 'dispatch', 'dev', 'testing', 'ai_review', 'human_review',
])
/** The longest reason, in code points, in the line that says why a compaction was skipped. */
export const SKIP_REASON_MAX = 300

/**
 * How long each git call of a handoff may run, in milliseconds, before it is killed and the handoff is written
 * without the commits: the call that reads them (gitLogArgs) and, only after that one failed, the call that asks
 * whether HEAD names a commit (gitHeadArgs) and, only after that one said no, the call that asks whether HEAD names a
 * branch (gitBranchArgs). A person's /compact waits for them, so it is short: three calls, 15 seconds at most. The
 * engine's own default is 30 seconds.
 */
export const GIT_TIMEOUT_MS = 5_000
/**
 * The most bytes read of each file of the tasks folder. Only the frontmatter is asked, and it is at the start: the
 * hook runs before every compaction and a board holds hundreds of TRDDs, so no file is read whole.
 */
export const TASKS_HEAD_BYTES = 4096
/** The most files of the tasks folder whose head is read for one handoff, newest first (tasksToRead). */
export const TASKS_MAX_FILES = 500
/**
 * The most time, in milliseconds, the reading of the tasks folder may take for one handoff. It is asked before each
 * file, so the step ends at most one read after it. The files not read are counted, and the handoff says so.
 */
export const TASKS_MAX_MS = 2_000

/**
 * `base` is the folder of the project as the session spells it, `realBase` where it lands, `dir` the handoffs folder
 * under `base`. `none` says why the session has no project, as the end of a sentence, for the log line.
 */
export type HandoffsFolder = { base: string; realBase: string; dir: string } | { none: string }

/** Why a session has no project, by the case projectBase names, as the end of a sentence for the log line. */
const NO_PROJECT_WHY: Readonly<Record<NoProject, string>> = {
  empty: 'this session has no project folder',
  home: 'this session runs in the home folder, which is no project',
  top: 'this session runs at the top of the filesystem, which is no project',
}

/**
 * The folder a handoff of this session is saved to, or why there is none. WHY projectBase of
 * ../requirements-drafts/logic.ts (TRDD-QSX4Y1PJ): the project of a session is one rule for the drafts and the
 * handoffs, kept in one place; only the folder under the base and the words of the reason are this mod's.
 */
export function handoffsFolder(facts: DraftsFolderFacts): HandoffsFolder {
  const project = projectBase(facts)
  if ('none' in project) return { none: NO_PROJECT_WHY[project.none] }
  return { base: project.base, realBase: project.realBase, dir: folderUnder(project.base, HANDOFFS_FOLDER) }
}

/** What the decision reads of a session.compact event: `e.trigger` and `e.agentId` (absent for the main conversation). */
export type CompactionFacts = { trigger: string; agentId: string | undefined }

export type Wanted = { wanted: true } | { wanted: false; why: string }

/** Whether this compaction gets a handoff, and if not, why, as the end of a sentence for the log line. */
export function wantsHandoff(facts: CompactionFacts): Wanted {
  if (NO_HANDOFF_TRIGGERS.has(facts.trigger)) return { wanted: false, why: `the trigger ${facts.trigger} is set to get no handoff` }
  if (facts.agentId !== undefined && !HANDOFF_FOR_SUBAGENTS) {
    return { wanted: false, why: 'a subagent compacts its own transcript, not the conversation of the session' }
  }
  return { wanted: true }
}

/**
 * What tells one compaction from another. The event carries no id of the compaction, so the caller reads these from
 * it: the session's id, how many messages the transcript being compacted holds, and the engine's handle of its last
 * message ('' for an empty transcript).
 */
export type CompactionIdentity = { sessionId: string; messageCount: number; lastHandle: string }

/**
 * The text the caller hashes with SHA-256 to get the key of a compaction. A JSON list, so that no two sets of facts
 * give one text by running into each other. The count alone would not do: a compacted conversation grows again and
 * can reach a count it had before, and the later compaction would be taken for one already saved, which is the one
 * mistake this mod may not make. With the handle a wrong answer can only be a second file.
 */
export function compactionIdentity(facts: CompactionIdentity): string {
  return JSON.stringify([facts.sessionId, facts.messageCount, facts.lastHandle])
}

// The part of the key a file name holds: draftId keeps the first 12 characters of the hash.
const KEY_CHARS = 12
const KEY = /^[0-9a-f]{12,}$/
// `<YYYYMMDD_HHMMSS±zzzz>-<key12>.md`, whole: a file of another kind in the folder is never taken for a handoff.
const NAME = /^\d{8}_\d{6}[+-]\d{4}-([0-9a-f]{12})\.md$/

/**
 * The dated file name of a handoff: local time, offset, and the start of the compaction's key, as a draft is named.
 * Throws on a key that is no SHA-256 hex digest: the name built from one would hold no key, and the handoff of the
 * same compaction would be written again at every look.
 */
export function handoffName(ms: number, offsetMinutes: number, keyHex: string): string {
  if (!KEY.test(keyHex)) throw new Error('handoffs: the key of a compaction must be a lowercase hex digest of at least 12 characters')
  return `${draftId(ms, offsetMinutes, keyHex)}.md`
}

/** A handoff's path under the base of its project, the only spelling a handoff or a log line holds: never an absolute path. */
export function relativeHandoffFile(name: string): string {
  return `${HANDOFFS_FOLDER}/${name}`
}

/** The names in the handoffs folder that carry this compaction's key, oldest first within one time zone. */
export function handoffsWithKey(names: readonly string[], keyHex: string): string[] {
  const key = keyHex.slice(0, KEY_CHARS)
  return names.filter((name) => NAME.exec(name)?.[1] === key).sort()
}

/**
 * True when a handoff was written to its end: its last non-blank line is END_LINE. $.fs.write is not atomic, so a
 * file with the right name can be the start of a handoff only.
 */
export function handoffIsComplete(text: string): boolean {
  const kept = text.trimEnd()
  return kept.slice(kept.lastIndexOf('\n') + 1).trim() === END_LINE
}

/**
 * Whether a handoff of this compaction already exists. `texts` are the contents of the files handoffsWithKey named.
 * Only a complete one counts: a file cut short is no handoff, and taking it for one would let the compaction end
 * without any.
 */
export function alreadySaved(texts: readonly string[]): boolean {
  return texts.some(handoffIsComplete)
}

/**
 * What a session last saved, kept by the wiring between two dispatches of the event (in the memory of the module, so
 * it is gone after a reload of the plugin: the next dispatch then writes a new file).
 */
export type SavedHandoff = {
  /** The name of the handoff file. */
  name: string
  /** The key of the compaction whose handoff the file now holds. After an update it is not the key in the name. */
  key: string
  /**
   * True when the compaction the file was saved for did not happen: next(e) came back with a skip (compactionRefused).
   * False again once a later dispatch of the session went through with no handoff saved (afterUnsavedDispatch).
   */
  refused: boolean
}

/**
 * Where the handoff of the compaction with `key` goes, given what this session saved last:
 * - `same`: the last save was for this very compaction. Its file counts as the handoff when it is complete on disk,
 *   which the caller reads; the name of that file can hold another key (after an update), so only this answer finds it.
 * - `update`: the compaction of the last save was refused, so it is still pending and this dispatch is it coming back
 *   with more messages. Its file is written again under its name: one file per pending compaction, not one per
 *   dispatch (seen in a run, TRDD-XHHL29MP: a refused automatic compaction is dispatched again at later requests,
 *   each time with a higher message count and another last handle).
 * - `new`: a compaction of its own, a file of its own.
 *
 * The trigger is not asked: a refused precompute computed and kept nothing (the types), so it is pending like any
 * other; one that went through is not taken for pending, since no run shows whether the event fires again before
 * its result is installed, and writing over the handoff of a compaction that did happen would lose it.
 *
 * A default of the main session (2026-11-18) that the USER has not ruled on.
 */
export type HandoffTarget = { kind: 'new' } | { kind: 'same'; name: string } | { kind: 'update'; name: string }

export function handoffTarget(last: SavedHandoff | undefined, key: string): HandoffTarget {
  if (last === undefined) return { kind: 'new' }
  if (last.key === key) return { kind: 'same', name: last.name }
  if (last.refused) return { kind: 'update', name: last.name }
  return { kind: 'new' }
}

/**
 * What a session's last save becomes after one of its dispatches was PASSED ON WITH NO HANDOFF SAVED by that dispatch:
 * the save failed on a trigger that is not skipped, the switch handoffs.save was off, the session had no project
 * folder, or the hook failed before it passed the compaction on (passOnUnsaved in ./register.ts, TRDD-N1AFK0HX); on that
 * last path a save of this very compaction written before the throw follows afterCaughtDispatch (TRDD-SY0JLBZ3).
 * `refusedBelow` says whether that dispatch was then refused further down.
 * - Refused further down, or no pending mark: nothing changes. A refused compaction is still pending.
 * - It went through while the last save was marked pending: the mark is cleared (TRDD-TH0E6PR9). The pending
 *   compaction happened at this dispatch, and the file of its earlier dispatch is the only handoff it has. With the
 *   mark left in place the NEXT compaction of the session would be taken for that pending one coming back
 *   (handoffTarget answers `update`) and would be written over that file: the handoff of a compaction that happened
 *   would be lost. Cleared, the next compaction gets a file of its own, and a wrong answer can only be a second file.
 * Seen in a run of the test kit only (the sequence test of handoffs.test.ts was red before this rule), not live.
 */
export function afterUnsavedDispatch(last: SavedHandoff | undefined, refusedBelow: boolean): SavedHandoff | undefined {
  if (last === undefined || !last.refused || refusedBelow) return last
  return { ...last, refused: false }
}

/**
 * What a session's last save becomes after its catch handler passed on a dispatch of the compaction with `key`
 * (TRDD-SY0JLBZ3). When the last save is the handoff of this very compaction (written by this dispatch before the hook
 * threw, or by an earlier dispatch of it), it is marked pending when the compaction was refused further down, and the
 * mark is cleared when it went through: the compaction then comes back into one file, not two. Any other last save
 * follows afterUnsavedDispatch, as on every other path with no save.
 */
export function afterCaughtDispatch(last: SavedHandoff | undefined, key: string, refusedBelow: boolean): SavedHandoff | undefined {
  if (last !== undefined && last.key === key) return { ...last, refused: refusedBelow }
  return afterUnsavedDispatch(last, refusedBelow)
}

/**
 * True when what next(e) resolved to is a compaction that was refused: a result whose `skip` is a string
 * (SessionCompactSkipped in the generated types of Claude Code 2.1.327).
 *
 * WHAT RUNS SHOWED (TRDD-XHHL29MP, 2026-11-18, Claude Code 2.1.327, with throwaway plugins and not with this mod;
 * this function itself did not run there): next(e) did not throw and resolved to an object whose only key is
 * `skip`, a string, (a) when a second mod FURTHER DOWN the chain refused a manual /compact (the watching mod was
 * passed before the refusing one; the reverse order was not run), and (b) when a classic PreCompact command hook
 * blocked a manual /compact with exit 2 (the string begins "Compaction blocked by PreCompact hook:").
 * NOT SHOWN by a run: the reverse order of the two mods, an automatic trigger, a block through a JSON decision.
 */
export function compactionRefused(result: unknown): boolean {
  return typeof result === 'object' && result !== null && typeof (result as { skip?: unknown }).skip === 'string'
}

/**
 * `created` of a handoff as its header holds it, or undefined: no header, a header that does not close, no such
 * line, or a value that is no isoLocal stamp. Read back when a handoff is written again, so the stamp is checked by
 * its shape and no other text of an old file can reach the new one.
 */
export function createdOf(text: string): string | undefined {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== '---') return undefined
  const end = lines.indexOf('---', 1)
  if (end < 0) return undefined
  for (const line of lines.slice(1, end)) {
    const stamp = /^created: "(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4})"$/.exec(line)
    if (stamp !== null) return stamp[1]
  }
  return undefined
}

/** A TRDD in work, as a handoff points to it: its id and its file under the base. No column, no title, no state. */
export type TrddPointer = { id: string; file: string }

/**
 * The pointer to a TRDD when its frontmatter says it is in work, or undefined. `name` is the file's name in the tasks
 * folder and `text` its content, or its start down to the end of the frontmatter. Only `trdd-id:` and `column:` are
 * read, and the column only to choose: it is not written into the handoff.
 */
export function inWorkPointer(name: string, text: string): TrddPointer | undefined {
  const lines = text.split(/\r?\n/)
  if (lines[0] !== '---') return undefined
  const end = lines.indexOf('---', 1)
  // No closing line: the file is no TRDD, or it was cut short, and what follows the opening line is not known to be
  // frontmatter.
  if (end < 0) return undefined
  let id: string | undefined
  let column: string | undefined
  for (const line of lines.slice(1, end)) {
    if (line.startsWith('trdd-id:')) id = line.slice('trdd-id:'.length).trim()
    if (line.startsWith('column:')) column = line.slice('column:'.length).trim()
  }
  if (id === undefined || !/^[A-Za-z0-9]{8}$/.test(id)) return undefined
  if (column === undefined || !IN_WORK_COLUMNS.has(column)) return undefined
  // An id is always written uppercase (the TRDD rule, step 3); a lookup takes either case.
  return { id: id.toUpperCase(), file: `${TASKS_FOLDER}/${name}` }
}

/** A TRDD file by its name: `TRDD-<stamp>-<id>-<slug>.md`. Any other file of the tasks folder is never read. */
const TRDD_FILE = /^TRDD-.+\.md$/

/**
 * The files of the tasks folder whose head is read, and how many TRDD files the cap leaves out. Newest first: a
 * TRDD's name starts with the time it was made, and when a board holds more than TASKS_MAX_FILES the ones left out
 * are the oldest. A TRDD in work can be among those, which is why the handoff then says its list is partial.
 */
export function tasksToRead(names: readonly string[]): { names: string[]; left: number } {
  const cards = names.filter((name) => TRDD_FILE.test(name)).sort().reverse()
  return { names: cards.slice(0, TASKS_MAX_FILES), left: Math.max(0, cards.length - TASKS_MAX_FILES) }
}

/**
 * The git call that finds the files of the tasks folder with a line that puts them in a work column (TRDD-E5UTGA3X,
 * decided 2026-12-26): no index, so it reads the files as they are, tracked or not; names only; one level deep. It runs
 * in the tasks folder itself with the pathspec '.', so the names come without a folder (TRDD-F3A04NRW point 10: with
 * design/ a link, `-- design/tasks` from the project printed nothing and exited 1, since git does not follow a link in a
 * pathspec, and the handoff said that no TRDD was in work; a process started in the folder stands where the link leads).
 * Its hits are a superset of the files in work: a column line in a body is a hit too, which the head read then leaves out.
 */
export function gitGrepArgs(): string[] {
  return ['grep', '--no-index', '--max-depth', '0', '-l', '-E', `^column:[[:space:]]*(${[...IN_WORK_COLUMNS].join('|')})[[:space:]]*$`, '--', '.']
}

/**
 * The files whose head is read after the git grep filter: its hits that are regular TRDD files of the listing, newest
 * name first, with no cap of files, since only cards in work are hits (this finds one past the cap of TRDD-VLYRJJ78).
 * Exit 1 is no hit: the folder was seen to exist first, so it is not the 1 of a missing folder. Undefined for an answer
 * it cannot take (another exit, an answer cut short, or a line with a folder in it, which this call does not print), so
 * the bounded reading of every head runs instead: a filter that misses a card in work would make the handoff wrong
 * without saying so.
 */
export function grepHits(run: { exitCode: number; stdout: string; isStdoutTruncated: boolean }, files: readonly string[]): string[] | undefined {
  if (run.isStdoutTruncated || (run.exitCode !== 0 && run.exitCode !== 1)) return undefined
  if (run.exitCode === 1) return []
  const lines = run.stdout.split(/\r?\n/).filter((line) => line !== '')
  if (lines.some((line) => /[\\/]/.test(line))) return undefined
  const listed = new Set(files)
  return [...new Set(lines.filter((name) => listed.has(name) && TRDD_FILE.test(name)))].sort().reverse()
}

/**
 * True when `head` opens a frontmatter that does not close within it. For a file longer than the head that was read,
 * its column was then not seen, so the caller counts the file as not read and never as "not in work".
 */
export function frontmatterIsOpen(head: string): boolean {
  const lines = head.split(/\r?\n/)
  return lines[0] === '---' && lines.indexOf('---', 1) < 0
}

export type Commit = { sha: string; subject: string }

/** The arguments of the git call that reads the last commits: one line each, the short hash, a tab, the subject. No author, no e-mail. */
export function gitLogArgs(): string[] {
  return ['log', '-n', String(MAX_COMMITS), '--format=%h%x09%s']
}

/** The commits in the output of the call gitLogArgs names, newest first, as git wrote them. */
export function parseCommits(stdout: string): Commit[] {
  const commits: Commit[] = []
  for (const line of stdout.split(/\r?\n/)) {
    const tab = line.indexOf('\t')
    const sha = tab < 0 ? line : line.slice(0, tab)
    // A line that does not start with a hash is not a commit of this format, and listing it would show text nobody
    // committed as a commit.
    if (!/^[0-9a-f]{4,64}$/.test(sha)) continue
    commits.push({ sha, subject: tab < 0 ? '' : line.slice(tab + 1) })
  }
  return commits
}

/**
 * The arguments of the second git call of a handoff, made only after the call of gitLogArgs exited with a failure
 * (TRDD-BBWS28YG): whether HEAD names a commit. With -q it writes nothing when HEAD names none.
 */
export function gitHeadArgs(): string[] {
  return ['rev-parse', '--verify', '-q', 'HEAD']
}

/**
 * True when the answer of the call gitHeadArgs names says that HEAD names no commit: exit code 1 and nothing on stdout.
 * That is not enough to say the branch has no commit (TRDD-RQBX73CD): a branch ref file that holds text that is no
 * hash, or that is empty, gives the same answer, so only after it is the third call made (gitBranchArgs). Every other
 * answer says no such thing, and the commits then stay "not read": exit 0 means HEAD names a commit, so the log failed
 * for another reason; any other code is a git call that failed. The text git writes for the failed log is not asked:
 * it holds the branch name and changes with the version.
 * MEASURED by the main session in a shell, not through $.process.run (git 2.56.0, the matrix of TRDD-RQBX73CD,
 * 2026-11-18): exit 1 with no output for a repository with no commit, an orphan branch, a ref file of text and an
 * empty ref file, loose refs and reftable alike.
 */
export function headSaysNoCommit(exitCode: number, stdout: string): boolean {
  return exitCode === 1 && stdout.trim() === ''
}

/**
 * The arguments of the third git call of a handoff, made only after the log failed AND headSaysNoCommit (TRDD-RQBX73CD):
 * whether HEAD names a branch. With -q it writes nothing on stderr for a HEAD that names none.
 */
export function gitBranchArgs(): string[] {
  return ['symbolic-ref', '-q', 'HEAD']
}

/**
 * True when the exit code of the call gitBranchArgs names says that the current branch has no commit yet: exit 0, HEAD
 * names a branch whose ref does not exist. Every other exit keeps the case a git that failed: 128 is a ref that exists
 * and holds no hash ("fatal: No such ref: HEAD"), and a code nobody measured is no proof of an empty branch either.
 * MEASURED by the main session in a shell, not through $.process.run (git 2.56.0, the matrix of TRDD-RQBX73CD, runs 1
 * and 2, 2026-11-18): exit 0 for a repository with no commit, an orphan branch beside a branch with commits and a
 * reftable repository with no commit; exit 128 for a ref file of text and an empty ref file. Not measured: a broken
 * reftable repository.
 */
export function branchIsUnborn(exitCode: number): boolean {
  return exitCode === 0
}

export type HandoffFacts = {
  /** The file's name without `.md`. */
  id: string
  /** isoLocal of the moment the handoff was first written. */
  created: string
  /**
   * isoLocal of the moment the file is written again, when it is: the compaction it was first saved for was refused
   * and came back (handoffTarget). Absent in a handoff written once.
   */
  updated?: string
  session: string
  trigger: string
  inWork: readonly TrddPointer[]
  /**
   * How many TRDD files of the tasks folder were not read to their column: left out by TASKS_MAX_FILES, not reached
   * within TASKS_MAX_MS, or with a frontmatter longer than TASKS_HEAD_BYTES. Absent or 0 when every one was read.
   */
  tasksUnread?: number
  /**
   * The name of the oldest TRDD file read, when the reading stopped before the oldest one (TASKS_MAX_FILES or
   * TASKS_MAX_MS); absent when every TRDD file was reached (TRDD-VLYRJJ78).
   */
  oldestRead?: string
  /**
   * The last commits; [] when the current branch has no commit yet (branchIsUnborn); undefined when the project is no
   * git repository and so none could be read; 'unread' when it is one and a git call failed, was missing or ran out of
   * time (GIT_TIMEOUT_MS).
   */
  commits: readonly Commit[] | undefined | 'unread'
}

/** `redacted` is how many secret values were replaced by their label in the text. */
export type Handoff = { text: string; redacted: number }

/**
 * The text of a handoff. It points: every TRDD in work by its id and its file, every one of the last commits by its
 * short hash. The only free text in it is the subject of a commit, written by whoever committed, so each subject is
 * redacted before it is put in (the redactor of the requirements-drafts mod, shared, not copied). The file is not
 * redacted as a whole: its own fields and ids are the engine's and the project's, and a rule that took one for a
 * secret would cut a pointer. Header values are JSON-quoted, so an id cannot break the YAML. No absolute path is
 * written: design/ is tracked and pushed, and the redactor masks no home folder.
 */
export function renderHandoff(f: HandoffFacts): Handoff {
  const field = (key: string, value: string) => `${key}: ${JSON.stringify(value)}`
  let redacted = 0
  const inWork = [...f.inWork].sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
  const unread = f.tasksUnread ?? 0
  const columns = [...IN_WORK_COLUMNS].join(', ')
  let work: string[]
  if (inWork.length > 0) work = inWork.map((pointer) => `- TRDD-${pointer.id}: ${pointer.file}`)
  // With files not read, "no TRDD is in a work column" would be a claim about files nobody looked at.
  else if (unread > 0) work = [`No TRDD in a work column (${columns}) is among the files of ${TASKS_FOLDER} that were read.`]
  else work = [`No TRDD in ${TASKS_FOLDER} is in a work column (${columns}).`]
  // The list is cut short, so it says so: a reader must not take a TRDD that is missing here for one not in work.
  if (unread > 0) {
    work.push(
      '',
      `This list is partial: ${unread} TRDD ${unread === 1 ? 'file' : 'files'} of ${TASKS_FOLDER} ${unread === 1 ? 'was' : 'were'} not read (at most ${TASKS_MAX_FILES} files, ${TASKS_MAX_MS} ms and the first ${TASKS_HEAD_BYTES} bytes of each are read), so a TRDD in work can be missing from it.`,
    )
    // WHY the oldest file read is named (TRDD-VLYRJJ78): the files are read newest first, so a TRDD in work that has
    // stayed in work for long lies in an older file; named, the reader knows which TRDDs this list cannot hold.
    if (f.oldestRead !== undefined) work.push('', `The files are read newest first, and the oldest one read is ${TASKS_FOLDER}/${f.oldestRead}: a TRDD in work in an older file is not listed.`)
  }
  let commits: string[]
  // 'unread' is asked first: it is a string, and its length must never be taken for a number of commits. The reason
  // git gave is not written here: it can quote a path, and this file is pushed. The debug-log line holds it, masked.
  if (f.commits === 'unread') commits = ['Not read: the git call failed or ran out of time, so the last commits are not listed here.']
  else if (f.commits === undefined) commits = ['Not read: this project is no git repository.']
  // TRDD-RQBX73CD: the current branch, not the repository. An orphan branch beside a branch that has commits gives the
  // same answers as a repository with no commit (the git matrix of that TRDD), and this line is true for both.
  else if (f.commits.length === 0) commits = ['The current branch has no commit yet.']
  else {
    commits = f.commits.map((commit) => {
      const subject = redact(commit.subject)
      redacted += subject.count
      return `- ${commit.sha} ${subject.text}`
    })
  }
  const listed = f.commits === undefined || f.commits === 'unread' ? 0 : f.commits.length
  const text = [
    '---',
    field('id', f.id),
    field('created', f.created),
    ...(f.updated === undefined ? [] : [field('updated', f.updated)]),
    field('session', f.session),
    field('trigger', f.trigger),
    '---',
    '',
    '# Handoff before a compaction',
    '',
    'Written by the handoffs mod before the conversation of this session was compacted. It points to the records and',
    'copies no state out of them: the STATE block of each TRDD below is the record, so read that first.',
    '',
    `## TRDDs in work (${inWork.length})`,
    '',
    ...work,
    '',
    `## Last commits (${listed})`,
    '',
    ...commits,
    '',
    END_LINE,
    '',
  ].join('\n')
  return { text, redacted }
}

export type UnsavedAnswer = { skip: string } | { proceed: true }

/**
 * What the hook answers when the handoff of a compaction could not be saved: `skip` with the line the person reads
 * (the reason masked and on one line, since it can quote an error from outside), or go on. SKIP_WHEN_UNSAVED decides.
 */
export function unsavedAnswer(trigger: string, reason: string, home: string | undefined): UnsavedAnswer {
  if (!SKIP_WHEN_UNSAVED.has(trigger)) return { proceed: true }
  return { skip: `Not compacted: the handoff of this compaction could not be saved (${oneLine(cleanMasked(reason, home), SKIP_REASON_MAX)}).` }
}

/** What happened to the handoff of one compaction, for the debug log. `file` is relativeHandoffFile's answer. */
export type HandoffOutcome =
  | { kind: 'saved'; file: string; trigger: string; inWork: number; commits: number | undefined | 'unread'; redacted: number; tasksUnread?: number; updated?: boolean }
  | { kind: 'already-saved'; file: string; trigger: string }
  | { kind: 'not-wanted'; why: string }
  | { kind: 'no-project'; why: string }
  | { kind: 'unsaved'; trigger: string; reason: string; skipped: boolean }
  | { kind: 'commits-unread'; reason: string }
  | { kind: 'hook-failed'; reason: string; unsaved?: boolean }

/**
 * The debug-log line of one compaction, masked here and not only where it is written (PRRD G60.1: the debug log is
 * redacted from secrets): every secret shape, every e-mail address and the home folder, on one line, through
 * cleanMasked of the debug log. A reason can quote an error of Claude Code or of the file system, so what it carries
 * is masked, not known.
 */
export function handoffLogLine(outcome: HandoffOutcome, home: string | undefined): string {
  let line: string
  switch (outcome.kind) {
    case 'saved': {
      const commits = outcome.commits === undefined ? 'no git repository' : outcome.commits === 'unread' ? 'commits not read' : `commits listed: ${outcome.commits}`
      const unread = (outcome.tasksUnread ?? 0) > 0 ? `; TRDD files not read: ${outcome.tasksUnread}` : ''
      // "updated" is the same file written again: the compaction it was first saved for was refused (handoffTarget).
      const verb = outcome.updated === true ? 'updated' : 'saved'
      line = `${verb} ${outcome.file} before the compaction (trigger ${outcome.trigger}; TRDDs in work: ${outcome.inWork}${unread}; ${commits}; secret values masked: ${outcome.redacted})`
      break
    }
    case 'already-saved':
      line = `${outcome.file} already holds the handoff of this compaction (trigger ${outcome.trigger}); nothing written`
      break
    case 'not-wanted':
      line = `no handoff for this compaction: ${outcome.why}`
      break
    case 'no-project':
      line = `no handoff, the compaction goes on: ${outcome.why}`
      break
    case 'unsaved':
      line = `the handoff could not be saved, the compaction ${outcome.skipped ? 'was skipped' : 'goes on'} (trigger ${outcome.trigger}): ${outcome.reason}`
      break
    case 'commits-unread':
      line = `the last commits could not be read, so the handoff is written without them: ${outcome.reason}`
      break
    case 'hook-failed':
      // No claim on the save: a hook that throws after its save (a debug line, TRDD-OJJB1BE8) raises this line too.
      // unsaved: no handoff of this compaction is known to be saved, and the person reads this line (TRDD-EQ4X0XL3).
      line = `the hook failed before it passed the compaction on, ${outcome.unsaved === true ? 'so the handoff of this compaction may be missing, ' : ''}and the compaction goes on: ${outcome.reason}`
      break
  }
  return cleanMasked(`handoffs: ${line}`, home)
}
