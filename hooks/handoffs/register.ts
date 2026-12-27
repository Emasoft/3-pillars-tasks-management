// handoffs (TRDD-0AL0B4Z0): before the conversation of a session is compacted, save a handoff file into
// <base>/design/handoffs/ of the project (TRDD-X07RDUFF). Thin wiring only: every decision is a function in ./logic.ts.
//
// SEEN IN A RUN (TRDD-XHHL29MP, Claude Code 2.1.327; the probes are tests_dev/compact-probe-plugin and -plugin-2):
// the hook runs before a person's /compact and before an automatic compaction (trigger exactly "auto", which carries
// trigger and messages only); { skip: reason } stops a /compact and the reason is shown; a refused automatic
// compaction is dispatched again at later requests, each time with a higher message count and another last handle
// (in the records; that it shows the person nothing is told by the main session, the records do not show the screen);
// two automatic compactions of one session that go through have a dispatch each;
// every message carries a handle; agentId is not set in the main session; $.fs.write makes the missing design/ and
// design/handoffs/, so no folder is made here; $.process.run, $.fs.exists and $.fs.list answer inside the hook; a
// module's own variable lives across the dispatches of a session. In the chain probes of the same TRDD (manual
// /compact only, throwaway plugins, not this mod): next(e) resolved to an object whose only key is `skip`, a string,
// when a second mod further down, passed after the watching one, refused, and when a classic PreCompact hook blocked
// with exit 2; and $.fs.read with an offset and a length returned the asked range of an ASCII file.
// NOT SHOWN BY A RUN (TRDD-XHHL29MP): a precompute, a compaction a plugin asks for, a subagent's compaction, a write
// that fails, a git that fails, a hook that fails and its catch handler (seen in the test kit only); a skip from
// further down in the reverse order of two mods, on an automatic trigger or through a JSON decision; and a ranged read
// of text whose characters take more than one byte. Each of those paths below is built from the documentation and the
// generated types only, and says so where it starts.
import type { EngineInterface, On, SessionCompactInput, SessionCompactResult } from 'claude-code'

import {
  GIT_TIMEOUT_MS,
  HANDOFFS_FOLDER,
  TASKS_FOLDER,
  TASKS_HEAD_BYTES,
  TASKS_MAX_MS,
  type Commit,
  type HandoffOutcome,
  type SavedHandoff,
  type TrddPointer,
  afterCaughtDispatch,
  afterUnsavedDispatch,
  alreadySaved,
  branchIsUnborn,
  compactionIdentity,
  compactionRefused,
  createdOf,
  frontmatterIsOpen,
  gitGrepArgs,
  gitBranchArgs,
  gitHeadArgs,
  gitLogArgs,
  grepHits,
  handoffLogLine,
  handoffName,
  handoffTarget,
  handoffsFolder,
  handoffsWithKey,
  headSaysNoCommit,
  inWorkPointer,
  parseCommits,
  relativeHandoffFile,
  renderHandoff,
  tasksToRead,
  unsavedAnswer,
  wantsHandoff,
} from './logic'
import { debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { realPathOf } from '../real-path'
import { hex, isoLocal } from '../requirements-drafts/logic'
import { type SwitchDef } from '../switches/logic'
import { defineSwitches, isOn } from '../switches/register'

const MOD = 'handoffs'
// TRDD-5IK59SQ2 (PRRD G58.1): every function of a mod switches on and off by itself, through the shared registry
// (../switches). This mod has one function, the save, on by default: the order is a handoff before every compaction.
// Its debug log is a switch of its own, off by default like every log a person did not ask for (debugLogSwitch).
const SAVE = 'handoffs.save'
const DEBUG_LOG = 'handoffs.debug-log'
const SWITCHES: readonly SwitchDef[] = [
  // mainAgentOnly: a handoff is a write in design/, so a subagent may not switch the save on (TRDD-SIADVR8L).
  { id: SAVE, mod: MOD, label: 'Save a handoff before every compaction', defaultOn: true, mainAgentOnly: true },
  debugLogSwitch(MOD),
]

// What each session saved last, by session id: the one thing this mod keeps between two dispatches, so that a
// compaction that was refused and comes back gets one file and not one per dispatch (handoffTarget). It lives in the
// memory of this module: a module's own variable lives across the dispatches of a session (seen in a run, the
// counter of tests_dev/compact-probe-plugin-2, TRDD-XHHL29MP), and is gone after a reload of the plugin, after which
// the next dispatch writes a new file. It is never taken for a file: what is on the disk is read each time.
// One small entry per session id of this process, never removed: that growth is accepted.
const lastSaved = new Map<string, SavedHandoff>()

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/**
 * One line of this mod for the debug log: raised only while handoffs.debug-log is on (the brief of increment 2). The
 * line is masked by handoffLogLine and again by logEvent, which sends it to Claude Code's debug output and adds it to
 * this mod's file in the plugin's data folder. A handoff that could not be saved is told to the person instead
 * (personLine).
 */
async function debugLine($: EngineInterface, outcome: HandoffOutcome, home: string | undefined): Promise<void> {
  if (!(await isOn($, DEBUG_LOG))) return
  logEvent($, MOD, handoffLogLine(outcome, home), { to: 'debug' })
}

/**
 * One line for the person, whatever the debug-log switch says: a handoff that could not be saved before a compaction
 * that goes on (TRDD-EQ4X0XL3, decided by the main agent of this project: the person gets one line, whoever started
 * the compaction; a person's own /compact is skipped with the reason instead). Masked by handoffLogLine and again by
 * logEvent, which also adds it to this mod's debug file while that switch is on.
 */
function personLine($: EngineInterface, outcome: HandoffOutcome, home: string | undefined): void {
  logEvent($, MOD, handoffLogLine(outcome, home))
}

/**
 * The TRDDs in work, how many TRDD files were not read, and the oldest file read when the reading stopped short of the
 * oldest one (TRDD-VLYRJJ78).
 */
type InWork = { pointers: TrddPointer[]; unread: number; oldestRead?: string }

/**
 * The files of the tasks folder that hold a column line of a work column, by one git grep in that folder (TRDD-E5UTGA3X,
 * decided 2026-12-26: in the probe of TRDD-XHHL29MP it took 22 to 39 ms against 247 to 296 ms for the reading of every
 * head, and it is the only way that finds a card in work past the cap of files). Undefined when git cannot start, still
 * runs at TASKS_MAX_MS, or gives an answer grepHits cannot take: the bounded reading of every head then runs as before,
 * with its line that the list is partial when a bound cut it. WHY TASKS_MAX_MS as the timeout: the person's /compact
 * waits for this hook, so a git that hangs costs at most one bound more than before.
 */
async function grepped($: EngineInterface, tasks: string, files: readonly string[]): Promise<string[] | undefined> {
  try {
    return grepHits(await $.process.run(['git', ...gitGrepArgs()], { cwd: tasks, timeoutMs: TASKS_MAX_MS }), files)
  } catch {
    return undefined
  }
}

/**
 * The TRDDs in work, read from the tasks folder next to `handoffsDir`, and how many TRDD files were not read. The
 * step is bounded, because it runs before every compaction and a board holds hundreds of files: only the head of a
 * file is read (TASKS_HEAD_BYTES), only the files the git grep filter finds (grepped), or with no answer of it at most
 * TASKS_MAX_FILES files (tasksToRead), and no new read starts once TASKS_MAX_MS have passed. What a bound leaves out is
 * counted, and the handoff then says its list is partial. A project with no tasks folder has no TRDD in work: that is no
 * failure of the save.
 */
async function inWorkOf($: EngineInterface, handoffsDir: string): Promise<InWork> {
  // The tasks folder lies beside the handoffs folder, under the same base and behind the same separator.
  const base = handoffsDir.slice(0, handoffsDir.length - HANDOFFS_FOLDER.length)
  const dir = `${base}${TASKS_FOLDER}`
  if (!(await $.fs.exists(dir))) return { pointers: [], unread: 0 }
  // Only a regular file is read: a link is listed as `other` (types, FsEntry), and it can lead out of the project.
  const sizes = new Map<string, number>()
  for (const entry of await $.fs.list(dir)) if (entry.kind === 'file') sizes.set(entry.name, entry.size)
  // TRDD-F3A04NRW point 10: in the tasks folder itself, so that a design folder that is a link is followed.
  const hits = await grepped($, dir, [...sizes.keys()])
  const plan = hits === undefined ? tasksToRead([...sizes.keys()]) : { names: hits, left: 0 }
  const pointers: TrddPointer[] = []
  let unread = plan.left
  let reached = 0
  const started = await $.clock.now()
  for (let at = 0; at < plan.names.length; at += 1) {
    // Asked before each read, on the engine's clock: the hook's own budget does not count a $ call (types,
    // HookBudget), so nothing else would end a slow listing, and the person's /compact waits for this hook.
    if ((await $.clock.now()) - started > TASKS_MAX_MS) {
      unread += plan.names.length - at
      break
    }
    reached = at + 1
    const name = plan.names[at]!
    // A read with a range answered the asked range inside a hook (TRDD-XHHL29MP, Claude Code 2.1.327, a throwaway
    // plugin, an ASCII file of 10000 bytes); text whose characters take more than one byte was not run.
    const head = await $.fs.read(`${dir}/${name}`, { offset: 0, length: TASKS_HEAD_BYTES })
    const pointer = inWorkPointer(name, head)
    if (pointer !== undefined) pointers.push(pointer)
    // A file longer than the head whose frontmatter did not close in it: its column was not seen, so it is not
    // counted as "not in work".
    else if ((sizes.get(name) ?? 0) > TASKS_HEAD_BYTES && frontmatterIsOpen(head)) unread += 1
  }
  // The reading stopped short of the oldest TRDD file (a cap): the handoff names the oldest one read (TRDD-VLYRJJ78).
  const short = plan.left > 0 || reached < plan.names.length
  return short && reached > 0 ? { pointers, unread, oldestRead: plan.names[reached - 1]! } : { pointers, unread }
}

type CommitsRead = { commits: Commit[] } | { unread: string }

/**
 * The last commits of the repository at `base`, or why they could not be read. The degrade path of the brief: a git
 * that is missing, fails or runs out of time must not cost the handoff, so the failure is returned, never thrown; the
 * handoff then says the commits were not read, and the debug line says why.
 *
 * Seen in a run, on the automatic and on the manual path (TRDD-XHHL29MP, tests_dev/compact-probe-plugin-2): the
 * first call with these arguments and { cwd, timeoutMs } answers inside the hook, exit 0, in 13 to 59 ms on a loaded
 * host. A git that fails was not tried there. From the API chapter and the generated types: no shell; the call
 * resolves whatever the exit code, so a failed git is asked for by its exit code and is no rejection; it rejects
 * when git cannot start or still runs at the timeout. The hook's own budget does not count a $ call (types,
 * HookBudget), so GIT_TIMEOUT_MS is the only thing that ends a git that hangs, and the compaction waits for this
 * hook: for all three calls when the first two fail, so for three times that time at most.
 */
async function lastCommits($: EngineInterface, base: string): Promise<CommitsRead> {
  let result: { exitCode: number; stdout: string; stderr: string }
  try {
    result = await $.process.run(['git', ...gitLogArgs()], { cwd: base, timeoutMs: GIT_TIMEOUT_MS })
  } catch (error) {
    return { unread: `git could not be started or ran out of time: ${messageOf(error)}` }
  }
  if (result.exitCode === 0) return { commits: parseCommits(result.stdout) }
  const failed = { unread: `git exited with ${result.exitCode}: ${result.stderr.trim()}` }
  // A branch with no commit yet is no failure (TRDD-BBWS28YG): git log fails there too. A second, cheap call asks
  // whether HEAD names a commit; its answer "none" (headSaysNoCommit) comes from a branch with no commit AND from a
  // branch ref file that holds no hash or is empty (TRDD-RQBX73CD), so a third call, made only after that answer,
  // asks whether HEAD names a branch: only its exit 0 (branchIsUnborn) gives the empty list, for which the handoff
  // says "The current branch has no commit yet."; a broken ref keeps the reason of the log. The exit codes are asked
  // and not the text of the failed log: that text holds the branch name and changes with the git version.
  // NOT SEEN as $.process.run reports them inside a hook: the exit codes of the three calls (128 of the log; 1 with no
  // output of the second; 0 of the third for a branch with no commit, 128 for a broken ref) were measured by the main
  // session with git 2.56.0 in a shell (the matrix of TRDD-RQBX73CD); here they are answers of the test kit only.
  let head: { exitCode: number; stdout: string }
  try {
    head = await $.process.run(['git', ...gitHeadArgs()], { cwd: base, timeoutMs: GIT_TIMEOUT_MS })
  } catch {
    // The second call could not start or ran out of time: nothing says the branch is empty, so the commits stay
    // unread, with the reason of the first call.
    return failed
  }
  if (!headSaysNoCommit(head.exitCode, head.stdout)) return failed
  let branch: { exitCode: number }
  try {
    branch = await $.process.run(['git', ...gitBranchArgs()], { cwd: base, timeoutMs: GIT_TIMEOUT_MS })
  } catch {
    // The third call could not start or ran out of time: the same, a git that failed, with the reason of the log.
    return failed
  }
  return branchIsUnborn(branch.exitCode) ? { commits: [] } : failed
}

/**
 * The key of a compaction: the SHA-256 hex of its identity, the session id, how many messages the transcript holds and
 * the handle of the last one (compactionIdentity). The trigger, the messages and the handle of a message are read as the
 * probes read them (TRDD-XHHL29MP, tests_dev/compact-probe-plugin-2/hooks/register.js). A last message with no handle
 * (one a mod above built, by the types) gives ''.
 */
async function compactionKey(session: string, e: SessionCompactInput): Promise<string> {
  const last = e.messages.length > 0 ? e.messages[e.messages.length - 1] : undefined
  const identity = compactionIdentity({ sessionId: session, messageCount: e.messages.length, lastHandle: last?.handle ?? '' })
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity)))
}

/** What one dispatch did, one outcome per debug line, and the handoff its session now holds as its last, if any. */
type Saved = { outcomes: HandoffOutcome[]; kept?: { session: string; handoff: SavedHandoff } }

/**
 * What a save learned of its session id before it ended (TRDD-LJCSHLPO): the id, null when its read was refused, or
 * nothing when the save ended before it asked. The branch of a failed save passes the compaction on with it.
 */
type SessionSeen = { session?: string | null }

/**
 * Saves the handoff of one compaction and answers what happened. Everything that rejects here (a path that does not
 * resolve, a listing or a read a hook refused, a write that fails) reaches the hook as a save that failed. Nothing
 * here may be passed off as saved: the only failure that is absorbed is git's (lastCommits).
 */
async function saveHandoff($: EngineInterface, e: SessionCompactInput, home: string, seen: SessionSeen): Promise<Saved> {
  const root = await $.session.root()
  const repo = await $.session.repo()
  const realHome = await realPathOf($, home)
  // An empty root is not statted: it names no path, and handoffsFolder refuses it by its text.
  const realRoot = root === '' ? '' : await realPathOf($, root)
  const folder = handoffsFolder(
    repo === null
      ? { root, realRoot, realHome, repoRoot: null, realRepoRoot: null }
      : { root, realRoot, realHome, repoRoot: repo.root, realRepoRoot: await realPathOf($, repo.root) },
  )
  // No project, no handoff (default D3 of the card): the compaction goes on, and nothing is listed or written.
  if ('none' in folder) return { outcomes: [{ kind: 'no-project', why: folder.none }] }

  let session: string
  try {
    session = await $.session.id()
  } catch (error) {
    // Kept, so that the branch of the failed save does not ask again and fail a second time (TRDD-LJCSHLPO).
    seen.session = null
    throw error
  }
  seen.session = session
  const key = await compactionKey(session, e)
  // What this session saved last decides where this handoff goes: a file of its own, or the file of a compaction
  // that was refused and is this one coming back (handoffTarget).
  const target = handoffTarget(lastSaved.get(session), key)

  // A project with no handoff yet has no handoffs folder, and a folder that is not there cannot be listed.
  const names = (await $.fs.exists(folder.dir)) ? (await $.fs.list(folder.dir)).map((entry) => entry.name) : []
  // The files that can already hold the handoff of this compaction: the ones its key names and, after an update,
  // the one the session's memory names, whose name holds the key of the first dispatch.
  const candidates = handoffsWithKey(names, key)
  if (target.kind === 'same' && names.includes(target.name) && !candidates.includes(target.name)) candidates.push(target.name)
  for (const name of candidates) {
    // One event can reach this hook twice for one compaction (a precompute and the compaction after it, if both
    // carry the same identity: not shown by a run, TRDD-XHHL29MP). Only a file written to its end counts, and it is
    // read from the disk each time: the memory of the module is never taken for a file.
    if (alreadySaved([await $.fs.read(`${folder.dir}/${name}`)])) {
      return {
        outcomes: [{ kind: 'already-saved', file: relativeHandoffFile(name), trigger: e.trigger }],
        kept: { session, handoff: { name, key, refused: false } },
      }
    }
  }

  const outcomes: HandoffOutcome[] = []
  const work = await inWorkOf($, folder.dir)
  // Git is asked only where the base IS the root of the repository. With a repository at the home folder the base
  // is the session's root (handoffsFolder), and the commits of the home folder's repository are not this project's.
  let commits: readonly Commit[] | undefined | 'unread' = undefined
  if (repo !== null && folder.base === repo.root) {
    const read = await lastCommits($, folder.base)
    if ('unread' in read) {
      commits = 'unread'
      outcomes.push({ kind: 'commits-unread', reason: read.unread })
    } else commits = read.commits
  }

  const now = await $.clock.now()
  // Minutes east of UTC; getTimezoneOffset counts the other way.
  const offset = -new Date(now).getTimezoneOffset()
  const stamp = isoLocal(now, offset)
  let name = handoffName(now, offset, key)
  let created = stamp
  let updated: string | undefined
  if (target.kind === 'update' && names.includes(target.name)) {
    // The compaction this session saved last was refused and is back: its file is written again, under its name and
    // with its `created` read back from it. A file that is gone, or holds no `created`, is left alone and this
    // handoff gets a file of its own.
    const first = createdOf(await $.fs.read(`${folder.dir}/${target.name}`))
    if (first !== undefined) {
      name = target.name
      created = first
      updated = stamp
    }
  }
  const handoff = renderHandoff({
    id: name.slice(0, -'.md'.length),
    created,
    updated,
    session,
    trigger: e.trigger,
    inWork: work.pointers,
    tasksUnread: work.unread,
    oldestRead: work.oldestRead,
    commits,
  })
  // A new file of this very name is one of this compaction written in this very second and not to its end (a
  // complete one was found above), so writing over it loses nothing; an update writes over the handoff of a
  // compaction that did not happen. $.fs.write makes the missing folders (seen in a run).
  await $.fs.write(`${folder.dir}/${name}`, handoff.text)
  outcomes.push({
    kind: 'saved',
    file: relativeHandoffFile(name),
    trigger: e.trigger,
    inWork: work.pointers.length,
    commits: commits === undefined || commits === 'unread' ? commits : commits.length,
    redacted: handoff.redacted,
    tasksUnread: work.unread,
    updated: updated !== undefined,
  })
  return { outcomes, kept: { session, handoff: { name, key, refused: false } } }
}

/** How a hook passes a compaction on: its `next`. */
type Pass = (e: SessionCompactInput) => Promise<SessionCompactResult>

/** The session id, or null when it cannot be read: a path with no save then passes the compaction on all the same. */
async function sessionOrNull($: EngineInterface): Promise<string | null> {
  try {
    return await $.session.id()
  } catch {
    return null
  }
}

/**
 * Passes on a compaction for which this dispatch saved no handoff, and keeps what the session saved last true after
 * it (TRDD-N1AFK0HX). The one rule of every path that passes a compaction on with no save of its own: the save that
 * failed on a trigger that is not skipped (TRDD-TH0E6PR9), the switch handoffs.save turned off, a session with no
 * project folder, and the catch handler. If the compaction goes through while the session's last save is marked
 * pending, the mark is cleared (afterUnsavedDispatch): the pending compaction then happened here, the file of its
 * earlier dispatch is its only handoff, and with the mark left in place the next compaction of the session would be
 * written over that file. Refused further down, it is still pending, and the mark stays.
 *
 * `known` is the session id when the caller has it, null when it is not known, and absent when it is read here. WHY an
 * unknown session clears every session's mark when the compaction goes through (TRDD-5AXZ03WK, TRDD-J29UO1OT): left in
 * place, the mark of this session would let its next compaction be written over the handoff of one that happened, and a
 * mark cleared for a session whose compaction is still pending can only give that compaction a second file, never lose
 * one. So a session id that cannot be read, or one that is not read while handoffs.save is off, never keeps a mark
 * after a compaction that went through.
 * A subagent's compaction is passed on as it is: what happens to it changes nothing in what the session saved last
 * (default D5), on these paths as on the one of wantsHandoff. Nothing here throws but next(e) itself: after it only a
 * Map is read and written.
 */
async function passOnUnsaved($: EngineInterface, e: SessionCompactInput, next: Pass, known?: string | null, caught = false): Promise<SessionCompactResult> {
  if (e.agentId !== undefined) return next(e)
  const session = known === undefined ? await sessionOrNull($) : known
  // WHY the key on the path of the catch handler alone (TRDD-SY0JLBZ3): the hook may have saved the handoff of this
  // very compaction before it threw (a debug line after the save, TRDD-OJJB1BE8), and that save must be marked pending
  // when the compaction is refused further down (afterCaughtDispatch). The other paths with no save stay as they are.
  const key = caught && session !== null ? await compactionKey(session, e) : undefined
  const result = await next(e)
  const refused = compactionRefused(result)
  if (session === null) {
    for (const [id, saved] of lastSaved) {
      const after = afterUnsavedDispatch(saved, refused)
      if (after !== undefined) lastSaved.set(id, after)
    }
    return result
  }
  const last = key === undefined ? afterUnsavedDispatch(lastSaved.get(session), refused) : afterCaughtDispatch(lastSaved.get(session), key, refused)
  if (last !== undefined) lastSaved.set(session, last)
  return result
}

export function registerHandoffs(on: On): void {
  defineSwitches(SWITCHES)

  // The handoff is saved BEFORE next(e): after it the conversation is already compacted, and the order is a handoff
  // before every compaction. A compaction is refused in one case only, a person's own /compact whose handoff could
  // not be saved (unsavedAnswer); on every other path this hook returns what next(e) returns, unchanged.
  on('session.compact', async ($, e, next) => {
    // Read at every compaction, never kept (B4): a switch turned off in any session holds from the next one. Off, the
    // save lists, reads and writes nothing, and the compaction is passed on by the rule of a dispatch with no save
    // (passOnUnsaved, TRDD-N1AFK0HX): a pending mark left from before must not make the save, once it is on again,
    // write over the handoff of a compaction that went through while it was off. WHY null: off, the mod reads no session
    // id either (TRDD-J29UO1OT), so the compaction is passed on as one of a session that is not known.
    if (!(await isOn($, SAVE))) return passOnUnsaved($, e, next, null)
    // A subagent that compacts its own transcript gets no handoff (default D5), and what happens to its compaction
    // changes nothing in what the session saved last. Not shown by a run (TRDD-XHHL29MP).
    const wanted = wantsHandoff({ trigger: e.trigger, agentId: e.agentId })
    if (!wanted.wanted) {
      await debugLine($, { kind: 'not-wanted', why: wanted.why }, undefined)
      // The rule of every path with no save (TRDD-N1AFK0HX). Today only a subagent reaches this line, which passOnUnsaved
      // passes on as it is; a trigger put into NO_HANDOFF_TRIGGERS would then clear a pending mark like the switch off.
      return passOnUnsaved($, e, next)
    }
    let home: string | undefined
    let saved: Saved
    const seen: SessionSeen = {}
    try {
      // The env names are string literals: the host refuses an $.env.get whose name the module does not spell.
      home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
      // Without the home folder the folder rule cannot tell it from a project, and a handoff must never land in
      // ~/design: the save fails rather than the home folder is guessed.
      if (home === undefined || home === '') throw new Error('neither HOME nor USERPROFILE is set, so the home folder cannot be told from a project folder')
      saved = await saveHandoff($, e, home, seen)
    } catch (error) {
      // The save failed. Only the person's own /compact is skipped: the person is there, reads the reason and can
      // compact again or turn the switch off. Every other trigger (auto, plugin, precompute, one of a later release)
      // goes on: nobody may be there to answer, and a refused automatic compaction shows the person nothing and
      // comes back at every later request while the context stays over the threshold (the coming back is in the
      // records of TRDD-XHHL29MP; that nothing is shown is told by the main session).
      // A write that fails is not shown by a run (TRDD-XHHL29MP).
      const reason = messageOf(error)
      const answer = unsavedAnswer(e.trigger, reason, home)
      const skipped = 'skip' in answer
      // The reason in the answer is masked, on one line and cut to SKIP_REASON_MAX by unsavedAnswer. The person reads
      // it as the reason of the skip, so it is a debug line here.
      if (skipped) {
        await debugLine($, { kind: 'unsaved', trigger: e.trigger, reason, skipped }, home)
        return { skip: answer.skip }
      }
      // The compaction goes on, so nothing else would tell the person that it has no handoff (TRDD-EQ4X0XL3).
      personLine($, { kind: 'unsaved', trigger: e.trigger, reason, skipped }, home)
      // The compaction goes on with no handoff of this dispatch (TRDD-TH0E6PR9), by the rule of every such path, with
      // the session id the save read, or the refusal of that read, so it is not asked twice (TRDD-LJCSHLPO).
      return passOnUnsaved($, e, next, seen.session)
    }
    const kept = saved.kept
    // Recorded BEFORE the debug lines are raised (TRDD-OJJB1BE8). A debug line can throw (its switch is read from the
    // store), and the hook then goes to its catch handler with this handoff on disk. If the memory did not name it
    // yet, a dispatch that UPDATED the file of a pending compaction would leave the memory at the key of the earlier
    // dispatch, still marked pending: the catch handler clears that mark when the compaction goes through, and the
    // same compaction dispatched once more would then get a second file, since the name of the file holds the earlier
    // key. Recorded first, the memory holds this compaction's key, and that dispatch finds its file.
    if (kept !== undefined) lastSaved.set(kept.session, kept.handoff)
    for (const outcome of saved.outcomes) await debugLine($, outcome, home)
    // Nothing saved, because the session has no project folder (the one answer of saveHandoff without `kept`): passed
    // on by the same rule (TRDD-N1AFK0HX).
    if (kept === undefined) return passOnUnsaved($, e, next)
    const result = await next(e)
    // Something further down refused the compaction (another mod, or core for a classic PreCompact hook that
    // blocks): it is still pending and comes back, so the next dispatch of this session writes into the same file
    // (handoffTarget). That next(e) then resolves to a skip was SEEN in runs of TRDD-XHHL29MP (Claude Code 2.1.327,
    // throwaway plugins, not this mod) for a manual /compact refused by a mod further down, passed after the watching
    // one, and by a classic PreCompact hook that exits 2. NOT RUN: the reverse order of the two mods, an automatic
    // trigger with a block, a block through a JSON decision. Only a Map is written here, which cannot fail, and the
    // result goes back as it came.
    if (compactionRefused(result)) lastSaved.set(kept.session, { ...kept.handoff, refused: true })
    return result
  }).catch(async ($, e, next) => {
    // Asked when the hook above threw outside its save (a switch that cannot be read), ran out of its budget or
    // answered a wrong shape. A compaction is never refused because this mod failed. WHY this rule wins also for a
    // person's own /compact whose handoff the failure left unsaved, the one case the hook would have skipped: decided
    // by the main agent of this project (TRDD-M8KUORHJ), so a mod that fails never holds a person's /compact back; the
    // compaction goes on without a handoff. Seen in the test kit only, not in a live run (TRDD-XHHL29MP). When the
    // hook had already passed the compaction on, next is replay-safe (types, Caught): next(e) settles as that call did
    // and compacts nothing a second time.
    if (next.called) return next(e)
    // A subagent's compaction gets no handoff (default D5): nothing of it can be missing, and no session id is asked.
    const session = e.agentId === undefined ? await sessionOrNull($) : null
    // Whether the handoff of this compaction is in the memory: written by this dispatch before the hook threw, or by
    // an earlier dispatch of the same compaction. Not known when the session id cannot be read.
    const saved = e.agentId !== undefined || (session !== null && lastSaved.get(session)?.key === (await compactionKey(session, e)))
    const failed: HandoffOutcome = { kind: 'hook-failed', reason: next.error.message || next.error.kind, unsaved: !saved }
    // WHY guarded (TRDD-5AXZ03WK): the debug line reads its switch from the store, which may be what failed the hook.
    // Unguarded, the handler then failed, the engine passed the compaction on by itself, and the session's pending mark
    // stayed, so its next compaction could be written over the handoff of this one.
    try {
      // A handoff that may be missing is told to the person (TRDD-EQ4X0XL3); one that is saved needs a debug line only.
      if (saved) await debugLine($, failed, undefined)
      else personLine($, failed, undefined)
    } catch {
      // The line cannot be raised: nothing is left to tell with, and the compaction is passed on below all the same.
    }
    // The hook threw before it passed the compaction on: the rule of every path with no save (passOnUnsaved,
    // TRDD-N1AFK0HX), except that a save of this very compaction written before the throw (a debug line after it,
    // TRDD-OJJB1BE8) is already in the memory and is marked pending when the compaction is refused further down
    // (TRDD-SY0JLBZ3).
    return passOnUnsaved($, e, next, session, true)
  })
}
