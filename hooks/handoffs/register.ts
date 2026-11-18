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
// module's own variable lives across the dispatches of a session.
// NOT SHOWN BY A RUN (TRDD-XHHL29MP): a precompute, a compaction a plugin asks for, a subagent's compaction, a write
// that fails, a git that fails, a hook that fails and its catch handler (seen in the test kit only), next(e)
// resolving to a skip because something further down refused (read in the types), and $.fs.read with a range. Each
// of those paths below is built from the documentation and the generated types only, and says so where it starts.
import type { EngineInterface, On, SessionCompactInput } from 'claude-code'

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
  afterUnsavedDispatch,
  alreadySaved,
  compactionIdentity,
  compactionRefused,
  createdOf,
  frontmatterIsOpen,
  gitHeadArgs,
  gitLogArgs,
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
// TRDD-5IK59SQ2 (PRRD G13.1): every function of a mod switches on and off by itself, through the shared registry
// (../switches). This mod has one function, the save, on by default: the order is a handoff before every compaction.
// Its debug log is a switch of its own, off by default like every log a person did not ask for (debugLogSwitch).
const SAVE = 'handoffs.save'
const DEBUG_LOG = 'handoffs.debug-log'
const SWITCHES: readonly SwitchDef[] = [
  { id: SAVE, mod: MOD, label: 'Save a handoff before every compaction', defaultOn: true },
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
 * One line of this mod, and the one place that decides whether it is raised: only while handoffs.debug-log is on
 * (the brief of increment 2). With the switch off, which is its default, nothing is sent anywhere, so a save that
 * failed on a compaction nobody typed leaves no trace: to raise the failure lines always, drop the switch read for
 * them here. The line is masked by handoffLogLine and again by logEvent, which sends it to Claude Code's debug output
 * and adds it to this mod's file in the plugin's data folder.
 */
async function debugLine($: EngineInterface, outcome: HandoffOutcome, home: string | undefined): Promise<void> {
  if (!(await isOn($, DEBUG_LOG))) return
  logEvent($, MOD, handoffLogLine(outcome, home), { to: 'debug' })
}

type InWork = { pointers: TrddPointer[]; unread: number }

/**
 * The TRDDs in work, read from the tasks folder next to `handoffsDir`, and how many TRDD files were not read. The
 * step is bounded, because it runs before every compaction and a board holds hundreds of files: only the head of a
 * file is read (TASKS_HEAD_BYTES), at most TASKS_MAX_FILES files (tasksToRead), and no new read starts once
 * TASKS_MAX_MS have passed. What a bound leaves out is counted, and the handoff then says its list is partial.
 * A project with no tasks folder has no TRDD in work: that is no failure of the save.
 */
async function inWorkOf($: EngineInterface, handoffsDir: string): Promise<InWork> {
  // The tasks folder lies beside the handoffs folder, under the same base and behind the same separator.
  const dir = `${handoffsDir.slice(0, handoffsDir.length - HANDOFFS_FOLDER.length)}${TASKS_FOLDER}`
  if (!(await $.fs.exists(dir))) return { pointers: [], unread: 0 }
  // Only a regular file is read: a link is listed as `other` (types, FsEntry), and it can lead out of the project.
  const sizes = new Map<string, number>()
  for (const entry of await $.fs.list(dir)) if (entry.kind === 'file') sizes.set(entry.name, entry.size)
  const plan = tasksToRead([...sizes.keys()])
  const pointers: TrddPointer[] = []
  let unread = plan.left
  const started = await $.clock.now()
  for (let at = 0; at < plan.names.length; at += 1) {
    // Asked before each read, on the engine's clock: the hook's own budget does not count a $ call (types,
    // HookBudget), so nothing else would end a slow listing, and the person's /compact waits for this hook.
    if ((await $.clock.now()) - started > TASKS_MAX_MS) {
      unread += plan.names.length - at
      break
    }
    const name = plan.names[at]!
    // A read with a range is in the generated types and the documentation; not shown by a run (TRDD-XHHL29MP).
    const head = await $.fs.read(`${dir}/${name}`, { offset: 0, length: TASKS_HEAD_BYTES })
    const pointer = inWorkPointer(name, head)
    if (pointer !== undefined) pointers.push(pointer)
    // A file longer than the head whose frontmatter did not close in it: its column was not seen, so it is not
    // counted as "not in work".
    else if ((sizes.get(name) ?? 0) > TASKS_HEAD_BYTES && frontmatterIsOpen(head)) unread += 1
  }
  return { pointers, unread }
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
 * hook: for both calls, when the first one fails, so for twice that time at most.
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
  // A repository with no commit yet is no failure (TRDD-BBWS28YG): git log fails there too, so a second, cheap call
  // asks whether HEAD names a commit, and only its answer "none" (headSaysNoCommit) gives the empty list, for which
  // the handoff says "The repository has no commit." It is made only after the first call failed. The exit code is
  // asked and not the text of the failed log: that text holds the branch name and changes with the git version.
  // NOT SEEN as $.process.run reports it inside a hook: the two exit codes (128 of the log, 1 of this call) are
  // reported by the main session from git 2.56.0 in a shell; here they are answers of the test kit only.
  let head: { exitCode: number; stdout: string }
  try {
    head = await $.process.run(['git', ...gitHeadArgs()], { cwd: base, timeoutMs: GIT_TIMEOUT_MS })
  } catch {
    // The second call could not start or ran out of time: nothing says the repository is empty, so the commits
    // stay unread, with the reason of the first call.
    return failed
  }
  return headSaysNoCommit(head.exitCode, head.stdout) ? { commits: [] } : failed
}

/** What one dispatch did, one outcome per debug line, and the handoff its session now holds as its last, if any. */
type Saved = { outcomes: HandoffOutcome[]; kept?: { session: string; handoff: SavedHandoff } }

/**
 * Saves the handoff of one compaction and answers what happened. Everything that rejects here (a path that does not
 * resolve, a listing or a read a hook refused, a write that fails) reaches the hook as a save that failed. Nothing
 * here may be passed off as saved: the only failure that is absorbed is git's (lastCommits).
 */
async function saveHandoff($: EngineInterface, e: SessionCompactInput, home: string): Promise<Saved> {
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

  const session = await $.session.id()
  // The trigger, the messages and the handle of a message are read as the probes read them (TRDD-XHHL29MP,
  // tests_dev/compact-probe-plugin-2/hooks/register.js). A last message with no handle (one a mod above built, by
  // the types) gives ''.
  const last = e.messages.length > 0 ? e.messages[e.messages.length - 1] : undefined
  const identity = compactionIdentity({ sessionId: session, messageCount: e.messages.length, lastHandle: last?.handle ?? '' })
  const key = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(identity)))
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

export function registerHandoffs(on: On): void {
  defineSwitches(SWITCHES)

  // The handoff is saved BEFORE next(e): after it the conversation is already compacted, and the order is a handoff
  // before every compaction. A compaction is refused in one case only, a person's own /compact whose handoff could
  // not be saved (unsavedAnswer); on every other path this hook returns what next(e) returns, unchanged.
  on('session.compact', async ($, e, next) => {
    // Read at every compaction, never kept (B4): a switch turned off in any session holds from the next one.
    if (!(await isOn($, SAVE))) return next(e)
    // A subagent that compacts its own transcript gets no handoff (default D5), and what happens to its compaction
    // changes nothing in what the session saved last. Not shown by a run (TRDD-XHHL29MP).
    const wanted = wantsHandoff({ trigger: e.trigger, agentId: e.agentId })
    if (!wanted.wanted) {
      await debugLine($, { kind: 'not-wanted', why: wanted.why }, undefined)
      return next(e)
    }
    let home: string | undefined
    let saved: Saved
    try {
      // The env names are string literals: the host refuses an $.env.get whose name the module does not spell.
      home = (await $.env.get('HOME')) || (await $.env.get('USERPROFILE'))
      // Without the home folder the folder rule cannot tell it from a project, and a handoff must never land in
      // ~/design: the save fails rather than the home folder is guessed.
      if (home === undefined || home === '') throw new Error('neither HOME nor USERPROFILE is set, so the home folder cannot be told from a project folder')
      saved = await saveHandoff($, e, home)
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
      await debugLine($, { kind: 'unsaved', trigger: e.trigger, reason, skipped }, home)
      // The reason in the answer is masked, on one line and cut to SKIP_REASON_MAX by unsavedAnswer.
      if (skipped) return { skip: answer.skip }
      // The compaction goes on with no handoff of this dispatch. If it goes through while this session's last save
      // is marked pending, that mark is cleared (afterUnsavedDispatch, TRDD-TH0E6PR9): the pending compaction then
      // happened here, the file of its earlier dispatch is its only handoff, and with the mark left in place the
      // next compaction of the session would be written over that file. The session id is read BEFORE next(e): a
      // read that fails then fails the hook before it passed the compaction on, the catch handler below says so and
      // passes it on, and the mark stays, since nothing names the session to clear it for. After next(e) only a Map
      // is read and written, which cannot fail.
      const session = await $.session.id()
      const result = await next(e)
      const last = afterUnsavedDispatch(lastSaved.get(session), compactionRefused(result))
      if (last !== undefined) lastSaved.set(session, last)
      return result
    }
    for (const outcome of saved.outcomes) await debugLine($, outcome, home)
    const kept = saved.kept
    if (kept !== undefined) lastSaved.set(kept.session, kept.handoff)
    const result = await next(e)
    // Something further down refused the compaction (another mod, or core for a classic PreCompact hook that
    // blocks): it is still pending and comes back, so the next dispatch of this session writes into the same file
    // (handoffTarget). That next(e) resolves to a skip then is READ in the types and not shown by a run. Only a Map
    // is written here, which cannot fail, and the result goes back as it came.
    if (kept !== undefined && compactionRefused(result)) lastSaved.set(kept.session, { ...kept.handoff, refused: true })
    return result
  }).catch(async ($, e, next) => {
    // Asked when the hook above threw outside its save (a switch that cannot be read), ran out of its budget or
    // answered a wrong shape. A compaction is never refused because this mod failed. Seen in the test kit only, not
    // in a live run (TRDD-XHHL29MP). When the hook had already passed the compaction on, next is replay-safe (types,
    // Caught): next(e) settles as that call did and compacts nothing a second time.
    if (next.called) return next(e)
    // If this line cannot be raised either (the same store that failed the hook), the handler fails, and the engine
    // then treats the hook as absent and runs next(e) on its behalf (events chapter, "Handle a hook that fails").
    await debugLine($, { kind: 'hook-failed', reason: next.error.message || next.error.kind }, undefined)
    return next(e)
  })
}
