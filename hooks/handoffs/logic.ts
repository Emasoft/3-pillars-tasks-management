// Pure decisions of the handoffs mod (TRDD-0AL0B4Z0; its folder is TRDD-X07RDUFF). No `$` here and nothing is
// registered: increment 1 holds only the rules, so each one can be tested as a plain function. The wiring, a
// session.compact hook that writes the file before it calls next, is a later increment.
//
// USER, 2026-11-18: "create a mod that enforce the saving of an handoff before every compacting in that folder."
// A handoff POINTS to the records, the TRDDs in work by id and the last commits. It copies no state out of a TRDD,
// because the STATE block of each TRDD is the record (TRDD-X07RDUFF, task 3). Every default is one named constant or
// one function, so the USER can change one without a redesign.

import { cleanMasked } from '../debug-log/logic'
import { oneLine } from '../mod-manager/logic'
import { draftId, parentPath, redact, type DraftsFolderFacts } from '../requirements-drafts/logic'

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
 * `base` is the folder of the project as the session spells it, `realBase` where it lands, `dir` the handoffs folder
 * under `base`. `none` says why the session has no project, as the end of a sentence, for the log line.
 */
export type HandoffsFolder = { base: string; realBase: string; dir: string } | { none: string }

/**
 * The folder a handoff of this session is saved to, or why there is none. The project rule is the one of draftsFolder
 * in ../requirements-drafts/logic.ts (TRDD-4CMN5E0B), written out here because that function answers the drafts
 * folder and its own toast texts: in a repository the base is the root of the repository, in a repository whose root
 * is the home folder and outside a repository it is the root of the session. A test holds the two rules together.
 */
export function handoffsFolder(facts: DraftsFolderFacts): HandoffsFolder {
  let base = facts.root
  let realBase = facts.realRoot
  // A repository whose root is the home folder holds dotfiles, not a project. Real paths are compared, never
  // spellings: the home folder can be reached through a link, and by spelling it would pass and get ~/design.
  if (facts.repoRoot !== null && facts.realRepoRoot !== facts.realHome) {
    base = facts.repoRoot
    realBase = facts.realRepoRoot
  }
  // An empty base names no folder: the path built from it would be relative, and the write would land wherever the
  // engine runs.
  if (base === '') return { none: 'this session has no project folder' }
  // The home folder is no project: a handoff there would make ~/design. By real path, for the reason given above.
  if (realBase === facts.realHome) return { none: 'this session runs in the home folder, which is no project' }
  // A filesystem root is no project. The real path is asked because a link can lead to the root; the spelling is
  // asked because the folder is built from it, and a drive name alone or a bare name has no parent either.
  if (parentPath(base) === undefined || parentPath(realBase) === undefined) {
    return { none: 'this session runs at the top of the filesystem, which is no project' }
  }
  // Exactly one separator between the base and the folder: a base that ends with one gets none added.
  const last = base.charAt(base.length - 1)
  const joint = last === '/' || last === '\\' ? '' : '/'
  return { base, realBase, dir: `${base}${joint}${HANDOFFS_FOLDER}` }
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

export type HandoffFacts = {
  /** The file's name without `.md`. */
  id: string
  /** isoLocal of the moment the handoff is written. */
  created: string
  session: string
  trigger: string
  inWork: readonly TrddPointer[]
  /** The last commits, or undefined when the project is no git repository and so none could be read. */
  commits: readonly Commit[] | undefined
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
  const work = inWork.length === 0
    ? [`No TRDD in ${TASKS_FOLDER} is in a work column (${[...IN_WORK_COLUMNS].join(', ')}).`]
    : inWork.map((pointer) => `- TRDD-${pointer.id}: ${pointer.file}`)
  let commits: string[]
  if (f.commits === undefined) commits = ['Not read: this project is no git repository.']
  else if (f.commits.length === 0) commits = ['The repository has no commit.']
  else {
    commits = f.commits.map((commit) => {
      const subject = redact(commit.subject)
      redacted += subject.count
      return `- ${commit.sha} ${subject.text}`
    })
  }
  const text = [
    '---',
    field('id', f.id),
    field('created', f.created),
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
    `## Last commits (${f.commits?.length ?? 0})`,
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
  | { kind: 'saved'; file: string; trigger: string; inWork: number; commits: number | undefined; redacted: number }
  | { kind: 'already-saved'; file: string; trigger: string }
  | { kind: 'not-wanted'; why: string }
  | { kind: 'no-project'; why: string }
  | { kind: 'unsaved'; trigger: string; reason: string; skipped: boolean }

/**
 * The debug-log line of one compaction, masked here and not only where it is written (PRRD G14.1: a log line is
 * redacted from secrets): every secret shape, every e-mail address and the home folder, on one line, through
 * cleanMasked of the debug log. A reason can quote an error of Claude Code or of the file system, so what it carries
 * is masked, not known.
 */
export function handoffLogLine(outcome: HandoffOutcome, home: string | undefined): string {
  let line: string
  switch (outcome.kind) {
    case 'saved': {
      const commits = outcome.commits === undefined ? 'no git repository' : `commits listed: ${outcome.commits}`
      line = `saved ${outcome.file} before the compaction (trigger ${outcome.trigger}; TRDDs in work: ${outcome.inWork}; ${commits}; secret values masked: ${outcome.redacted})`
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
  }
  return cleanMasked(`handoffs: ${line}`, home)
}
