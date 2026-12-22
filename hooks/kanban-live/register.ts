// kanban-live (TRDD-RT5X9GDC): the reporter mod of the realtime kanban page. Every 2 s it lists this session's design
// folders, reads only the cards that changed and posts them to the helper the /show-realtime-kanban skill starts, by the
// card's "Wire contract" section. The rules are in ./logic.ts. hooks/index.ts calls startKanbanLive from its one
// session.start hook, after startSwitches, endKanbanLive from its one session.end hook, and registerKanbanLive at load.
//
// The start only sets the timer, awaiting nothing: a session.start that awaited folder listings stalled in a probe.
// Every tick catches its own failures, so nothing is thrown out of the timer.
import type { EngineInterface, SessionEndReason } from 'claude-code'

import { debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { configFolder, homeFolder } from '../mod-manager/files'
import { realPathOf } from '../real-path'
import { type SwitchDef } from '../switches/logic'
import { defineSwitches, isOn } from '../switches/register'
import {
  BYE_LIMIT_MS,
  FETCH_LIMIT_MS,
  HEAD_BYTES,
  HELPER_HOST,
  MOD,
  MORE_BYTES,
  READS_AT_ONCE,
  REPORT_SWITCH,
  STUCK_MS,
  SWITCH_DEF,
  TICK_MS,
  type Card,
  type Command,
  type Folder,
  type Header,
  type ListedEntry,
  type Project,
  type ReportBody,
  type RunFile,
  type Scope,
  type Seen,
  ancestorsOf,
  byeBody,
  cardKey,
  cardOf,
  commandsOf,
  deltaOf,
  designFolders,
  headerOf,
  idOfName,
  isCardName,
  listingDelta,
  needsMore,
  parseJson,
  parseRunFile,
  projectKey,
  projectName,
  reportParts,
  runFilePath,
  slugOf,
  snapshotOf,
} from './logic'

const SWITCHES: readonly SwitchDef[] = [SWITCH_DEF, debugLogSwitch(MOD)]

type Timer = ReturnType<EngineInterface['clock']['every']>
type FileSeen = Seen & { card: Card | undefined }
type Place = { typed: string; project: Project; folders: Folder[] }
type Posted = { ok: true; commands: Command[] } | { ok: false; why: string }

// One reporter per process, in this module's memory: a reload starts from nothing and session.start runs again.
let timer: Timer | undefined
// Bumped by every tick, start and stop: a tick that finds it moved on commits nothing (it was stuck, or stopped).
let generation = 0
// The tick under way; since is when it first read the clock, or when another tick first saw it running.
type Claim = { gen: number; since: number | undefined }
let running: Claim | undefined
let config: string | undefined
let place: Place | undefined
// Per design folder, what each card file stood at when it was read and the card it held. Each read lands here when it
// is done (keepRead); a scan that finishes replaces it with the view of its own listing.
const seen = new Map<string, Map<string, FileSeen>>()
// The cards of the last tick: a file caught mid-write under a new name keeps its card by the id in the name.
let known: ReadonlyMap<string, Card> = new Map()
// What the helper acknowledged with a 200: the cards, the helper, the session id and the project they were for.
let reported: ReadonlyMap<string, Card> | undefined
let helper: RunFile | undefined
let instance: string | undefined
let reportedProject: Project | undefined
let wantFull = false
let seq = 0
let failureLogged = false

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

/** Registers the mod's switches; hooks/index.ts calls it when the module loads. */
export function registerKanbanLive(): void {
  defineSwitches(SWITCHES)
}

/** Called by hooks/index.ts at session.start: sets the timer and returns, awaiting nothing. */
export function startKanbanLive($: EngineInterface): void {
  // A second start in one process (an enable, a worker respawn) replaces the first timer, never adds one.
  timer?.cancel()
  generation += 1
  running = undefined
  forget()
  timer = $.clock.every(TICK_MS, () => void tick($))
}

/**
 * Called by hooks/index.ts at session.end: a bye for the session that ends, best effort and held to BYE_LIMIT_MS, so the
 * exit never waits on the helper. After /clear or a resume the process goes on under another id, and the timer with it.
 */
export async function endKanbanLive($: EngineInterface, sessionId: string, reason: SessionEndReason, remainingMs: number): Promise<void> {
  if (reason !== 'clear' && reason !== 'resume') {
    timer?.cancel()
    timer = undefined
    generation += 1
    running = undefined
  }
  const run = helper
  const project = reportedProject
  if (run === undefined || project === undefined || instance !== sessionId) return
  // The next tick reports the new id in full and sends no second bye.
  instance = undefined
  const limit = Math.min(BYE_LIMIT_MS, Math.floor(remainingMs / 2))
  seq += 1
  if (limit > 0) await post($, run, byeBody(sessionId, project, seq), limit)
}

function forget(): void {
  reported = undefined
  helper = undefined
  instance = undefined
  reportedProject = undefined
  wantFull = false
}

async function tick($: EngineInterface): Promise<void> {
  const held = running
  if (held !== undefined) {
    let now: number
    try {
      now = await $.clock.now()
    } catch {
      return
    }
    // Another tick took over while this one read the clock.
    if (running !== held) return
    // The running tick has not read the clock yet: it is timed from here.
    if (held.since === undefined) {
      held.since = now
      return
    }
    if (now - held.since < STUCK_MS) return
    logEvent($, MOD, `${MOD}: a tick has run for more than ${STUCK_MS / 1000} s; the next one starts without waiting for it`, { to: 'debug' })
  }
  // Claimed before the first await: under load one $ call can outlast a period, and two ticks must never run at once.
  generation += 1
  const claim: Claim = { gen: generation, since: undefined }
  running = claim
  try {
    const now = await $.clock.now()
    claim.since ??= now
    await report($, claim.gen)
  } catch (error) {
    if (claim.gen === generation) fail($, `a tick failed: ${messageOf(error)}`)
  } finally {
    if (running === claim) running = undefined
  }
}

async function report($: EngineInterface, gen: number): Promise<void> {
  // Off: nothing is read and nothing is sent, and what was reported is forgotten, so an on sends everything again.
  if (!(await isOn($, REPORT_SWITCH))) return forget()
  config ??= await configFolder($)
  // One round for the three reads: every $ call is a hop to the host, and the live probe at a host load near 230 saw
  // ticks of 20 to 40 s. The session root moves with /cd or a worktree move (types, session.root), so it is read at every
  // tick; the session id changes after /clear with no new session.start, so it is too.
  const [text, typed, id] = await Promise.all([$.fs.read(runFilePath(config)).catch(() => undefined), $.session.root(), $.session.id()])
  const run = parseRunFile(text)
  // No helper runs: idle and quiet. One that starts later gets a full report.
  if (run === undefined) return forget()
  if (place?.typed !== typed) place = await placeOf($, config, typed)
  const here = place
  const cards = await scan($, here.folders, gen)
  if (gen !== generation) return
  known = cards
  const same = helper?.port === run.port && helper.token === run.token
  // After /clear the session id changes and no session.start fires: the old instance says bye before the new reports.
  if (same && instance !== undefined && instance !== id && reportedProject !== undefined) {
    seq += 1
    await post($, run, byeBody(instance, reportedProject, seq), FETCH_LIMIT_MS)
  }
  const full = !same || reported === undefined || instance !== id || reportedProject?.key !== here.project.key || wantFull
  const delta = full || reported === undefined ? { cards: [...cards.values()], gone: [] } : deltaOf(reported, cards)
  seq += 1
  let snapshot = false
  for (const body of reportParts({ instance: id, project: here.project, seq, full, cards: delta.cards, gone: delta.gone, bye: false })) {
    const posted = await post($, run, body, FETCH_LIMIT_MS)
    if (gen !== generation) return
    // A lost report changes nothing here: the next tick sends it again, in full.
    if (!posted.ok) return fail($, posted.why)
    if (posted.commands.length > 0) snapshot = true
  }
  reported = cards
  helper = run
  instance = id
  reportedProject = here.project
  // A snapshot command (a page connected) makes the next report full, from the cards in memory: nothing is read again.
  wantFull = snapshot
  failureLogged = false
}

/** An unreachable helper: forgotten, so its return gets a full report, and logged once until a report gets through. */
function fail($: EngineInterface, why: string): void {
  forget()
  if (failureLogged) return
  failureLogged = true
  logEvent($, MOD, `${MOD}: no report reached the kanban helper (${why}); this session tries again every ${TICK_MS / 1000} s and says so again only after a report gets through`, { to: 'debug' })
}

async function post($: EngineInterface, run: RunFile, body: ReportBody, limitMs: number): Promise<Posted> {
  const sent = $.http.fetch(`http://${HELPER_HOST}:${run.port}/report`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-kanban-token': run.token },
    body: JSON.stringify(body),
    timeoutMs: limitMs,
  })
  // timeoutMs alone did not hold in probe a (a tick hung 35 s with a 3 s timeout): the race ends the wait here too.
  const late = $.clock.sleep(limitMs).then(() => undefined)
  void sent.catch(() => undefined)
  void late.catch(() => undefined)
  try {
    const answer = await Promise.race([sent, late])
    if (answer === undefined) return { ok: false, why: `no answer within ${limitMs} ms` }
    if (answer.status !== 200) return { ok: false, why: `status ${answer.status}` }
    return { ok: true, commands: commandsOf(parseJson(answer.text)) }
  } catch (error) {
    return { ok: false, why: messageOf(error) }
  }
}

/** The project root and its design folders: the session root, or its nearest ancestor with design/tasks. */
async function placeOf($: EngineInterface, configDir: string, typed: string): Promise<Place> {
  const real = await realPathOf($, typed)
  const root = await projectRootOf($, real)
  const spelling = await typedSpellingOf($, root, typed, real)
  return { typed, project: { key: await projectKey(root), name: projectName(root) }, folders: designFolders(root, configDir, slugOf(spelling)) }
}

async function projectRootOf($: EngineInterface, real: string): Promise<string> {
  if (await $.fs.exists(`${real}/design`)) return real
  const home = await homeFolder($)
  const stop = await realPathOf($, home).catch(() => home)
  for (const dir of ancestorsOf(real, stop)) {
    if (await $.fs.exists(`${dir}/design/tasks`)) return dir
  }
  return real
}

/**
 * The spelling the LOCAL slug is made from, as src/lib/pillar/state-dir.ts does it (DD14): CLAUDE_PROJECT_DIR when it
 * names the root, else the session root's own spelling of it, else the real path.
 */
async function typedSpellingOf($: EngineInterface, root: string, typed: string, real: string): Promise<string> {
  const levels = root === real ? 0 : ancestorsOf(real, '').indexOf(root) + 1
  const env = await $.env.get('CLAUDE_PROJECT_DIR').catch(() => undefined)
  const walked = levels === 0 ? typed : ancestorsOf(typed, '')[levels - 1]
  for (const candidate of [env, walked]) {
    if (candidate === undefined || candidate === '') continue
    if (await realPathOf($, candidate).then((path) => path === root, () => false)) return candidate
  }
  return root
}

/** The cards of every folder: one list per folder, and a read only for a file that is new or changed. */
async function scan($: EngineInterface, folders: readonly Folder[], gen: number): Promise<Map<string, Card>> {
  const listed = await Promise.all(folders.map((folder) => listOf($, folder.path)))
  const next = new Map<string, Map<string, FileSeen>>()
  const jobs: { folder: Folder; entry: ListedEntry; old: FileSeen | undefined; into: Map<string, FileSeen> }[] = []
  folders.forEach((folder, at) => {
    const prev = seen.get(folder.path) ?? new Map<string, FileSeen>()
    const entries = listed[at]
    // A folder that could not be listed keeps what it held: its cards are not gone.
    if (entries === undefined) {
      next.set(folder.path, prev)
      return
    }
    const delta = listingDelta(prev, entries)
    const into = new Map<string, FileSeen>(delta.keep)
    for (const entry of delta.read) jobs.push({ folder, entry, old: prev.get(entry.name), into })
    next.set(folder.path, into)
  })
  // Each read is kept as soon as it is done, not at the end of the scan: a first scan of some 700 cards on a host at load
  // 230 can outlast STUCK_MS, and the tick that takes over then reads only what is still missing. A superseded tick
  // starts no more reads and never reports (the generation checks below and in report).
  await inPool(
    jobs,
    READS_AT_ONCE,
    async (job) => {
      const file = await readSeen($, job.folder, job.entry, job.old)
      job.into.set(job.entry.name, file)
      keepRead(job.folder.path, job.entry.name, file)
    },
    () => gen !== generation,
  )
  if (gen !== generation) return new Map()
  seen.clear()
  for (const [path, files] of next) seen.set(path, files)
  const files: { card: Card; mtimeMs: number; path: string }[] = []
  for (const [dir, into] of next) {
    for (const [name, file] of into) if (file.card !== undefined) files.push({ card: file.card, mtimeMs: file.mtimeMs, path: `${dir}/${name}` })
  }
  return snapshotOf(files)
}

async function listOf($: EngineInterface, path: string): Promise<ListedEntry[] | undefined> {
  try {
    return await $.fs.list(path)
  } catch (error) {
    // A missing folder is empty; any other failure keeps the folder as it was.
    return /ENOENT|ENOTDIR/.test(messageOf(error)) ? [] : undefined
  }
}

/** Runs the jobs, `width` at a time; once `stop` holds, no job is started, and those under way finish. */
async function inPool<T>(jobs: readonly T[], width: number, run: (job: T) => Promise<void>, stop: () => boolean): Promise<void> {
  let next = 0
  const worker = async (): Promise<void> => {
    while (next < jobs.length && !stop()) {
      const job = jobs[next] as T
      next += 1
      await run(job)
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, jobs.length) }, worker))
}

/** A finished read, kept at once in the files seen, so a tick that takes over does not read the file again. */
function keepRead(dir: string, name: string, file: FileSeen): void {
  const files = seen.get(dir) ?? new Map<string, FileSeen>()
  files.set(name, file)
  seen.set(dir, files)
}

async function headerAt($: EngineInterface, path: string, size: number): Promise<Header | undefined> {
  try {
    const head = await $.fs.read(path, { length: HEAD_BYTES })
    // The closing fence past the first 4 KB: this file alone is read further.
    const text = needsMore(head) && size > HEAD_BYTES ? await $.fs.read(path, { length: MORE_BYTES }) : head
    return headerOf(text)
  } catch {
    return undefined
  }
}

async function readSeen($: EngineInterface, folder: Folder, entry: ListedEntry, old: FileSeen | undefined): Promise<FileSeen> {
  const stat = { mtimeMs: entry.mtimeMs, size: entry.size }
  const header = await headerAt($, `${folder.path}/${entry.name}`, entry.size)
  if (header !== undefined) return { ...stat, retry: false, card: cardOf(header, folder.scope, entry.name) }
  if (!isCardName(entry.name)) return { ...stat, retry: false, card: undefined }
  // Caught mid-write or unreadable: the last known card stays and the file is read again at the next tick. Found so
  // twice at the same time and size, it is taken as it stands: a file with no card.
  if (old?.retry === true && old.mtimeMs === entry.mtimeMs && old.size === entry.size) return { ...stat, retry: false, card: undefined }
  return { ...stat, retry: true, card: old?.card ?? carried(folder.scope, entry.name) }
}

function carried(scope: Scope, name: string): Card | undefined {
  const id = idOfName(name)
  return id === undefined ? undefined : known.get(cardKey(scope, id))
}
