// design-guard (TRDD-SIADVR8L): the wiring. Every decision is a function in ./logic.ts, which tells who is refused, who
// passes and what gets past the guard. One agent.spawn hook notes the agents that may write; a turn.start and a
// turn.complete hook note which subagent runs are under way. One tool.call hook, on the calls the engine marks with an
// agentId and no other, refuses: a call of the main agent never enters it, and neither does a plain read. The order is the
// safe one: first what the call does (text only), then the switch, then the file system; a call that writes nothing makes
// no call on $ at all. A second tool.call hook, the tool hint (TRDD-5XMB0D22, ./hint.ts), hears the reads and searches
// of every agent, the main one included: it never refuses and never changes a call, and only adds one line for the model
// to the result of a call that reads design/ by hand.
import type { EngineInterface, On } from 'claude-code'

import { dataFolderId, debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { configFolder, homeFolder } from '../mod-manager/files'
import { defineSwitches, isOn } from '../switches/register'
import {
  type Breach,
  type Facts,
  GUARD_SWITCH,
  MOD,
  OPEN,
  type Place,
  type Reading,
  SWITCH_DEF,
  type Source,
  absolute,
  both,
  doesNothing,
  exemptAs,
  failedHandler,
  folded,
  holdsZone,
  knownFolder,
  marketplaceOf,
  messagedIds,
  placeOf,
  pluginTouched,
  projectDesignsOf,
  readCall,
  readCommand,
  refusalText,
  refusedLine,
  unglobbed,
  userRootsOf,
  within,
} from './logic'
import { HINT_DEF, HINT_SWITCH, ZONES_HINTED, binOf, hintText, spotted, touchedZones, zoneOf } from './hint'
import { CHANGE_DEF, CHANGE_SWITCH, type Entry, type Snapshot, changeLine, changedFiles, zoneFolders } from './watch'

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))
/** A path that is not there, as $.fs says it: any other refusal is not "missing" and fails the check. */
const isMissing = (error: unknown): boolean => /\b(?:ENOENT|ENOTDIR|ENAMETOOLONG)\b/.test(messageOf(error))

/** A switch that cannot be read counts as on: the guard fails closed. */
async function switchIsOn($: EngineInterface, id: string): Promise<boolean> {
  try {
    return await isOn($, id)
  } catch (error) {
    logEvent($, MOD, `${MOD}: the switch ${id} could not be read, so it counts as on: ${messageOf(error)}`, { to: 'debug' })
    return true
  }
}

/**
 * Where a path lands, every link followed, the part of it that is not there yet kept as text; undefined when a link in it
 * leads nowhere. realPathOf (../real-path.ts) rejects for a path that is not there, which a new file is.
 */
async function landing($: EngineInterface, path: string): Promise<string | undefined> {
  const parts = path.split('/')
  for (let kept = parts.length; kept > 0; kept--) {
    const head = parts.slice(0, kept).join('/') || '/'
    try {
      const { realPath } = await $.fs.stat(head, { resolve: true })
      return realPath === undefined ? undefined : folded(`${realPath.replace(/\\/g, '/')}/${parts.slice(kept).join('/')}`)
    } catch (error) {
      if (!isMissing(error)) throw error
    }
  }
  return folded(path)
}

async function isCorpus($: EngineInterface, folder: string): Promise<boolean> {
  try {
    return holdsZone(await $.fs.list(folder))
  } catch (error) {
    if (isMissing(error)) return false
    throw error
  }
}

async function factsOf($: EngineInterface): Promise<Facts> {
  // Inside the hook of a subagent's call this is the subagent's own folder, a worktree say (types, $.session.cwd).
  const cwd = await $.session.cwd()
  const home = await homeFolder($).catch(() => undefined)
  const root = await $.session.root()
  // The folders that are a corpus whatever they hold: the USER root, and the project's own design/ at the session root and
  // at the root of its git repository (projectDesignsOf). Both are the session's, never the subagent's own folder or the
  // .git file of its worktree (main agent, 2026-12-07): $.session.root() is the session's project root, where it started,
  // and $.session.repo() answers the main working tree's root for a worktree (types, SessionRepo.root). A worktree's own
  // design/ counts by its zones. A failed read here throws, and the call is refused (breachOf).
  const roots = [...userRootsOf(await $.env.get('PILLARS_USER_DESIGN_DIR'), home, cwd), ...projectDesignsOf([root, (await $.session.repo())?.root])]
  // Each may stand behind a link, and a write that went through it is compared by where it landed.
  const real = await Promise.all(roots.map((one) => landing($, one).catch(() => undefined)))
  return { cwd, root, home, roots: [...new Set([...roots, ...real.filter((one) => one !== undefined)])] }
}

async function found($: EngineInterface, place: Place): Promise<'corpus' | 'guard' | undefined> {
  if (typeof place === 'string') return place
  for (const folder of place.look) if (await isCorpus($, folder)) return 'corpus'
  return undefined
}

/** What a path is, by its spelling and by where it lands: either one refuses it. */
async function whatIs($: EngineInterface, facts: Facts, spelled: string): Promise<'corpus' | 'guard' | 'unplaced' | undefined> {
  const { path, sure } = unglobbed(absolute(spelled, facts))
  const known = knownFolder(path)
  const bySpelling = await found($, placeOf(folded(path), facts.roots, sure))
  if (bySpelling !== undefined || known === undefined) return bySpelling
  const landed = await landing($, known)
  if (landed === undefined) return 'unplaced'
  return found($, placeOf(landed, facts.roots, sure))
}

/** Whether a corpus stands under a folder: in it, or where the session works. What a delete or a move of the folder takes along. */
async function holdsCorpus($: EngineInterface, facts: Facts, spelled: string, repo: boolean): Promise<boolean> {
  const known = knownFolder(unglobbed(absolute(spelled, facts)).path)
  if (known === undefined) return false
  let folder = folded(known)
  for (let up = folder; repo && up !== '/'; up = folded(`${up}/..`)) {
    if (!(await $.fs.exists(`${up}/.git`))) continue
    folder = up
    break
  }
  const landed = await landing($, folder)
  const here = landed === undefined ? [folder] : [folder, landed]
  const repoRoot = (await $.session.repo())?.root
  const projects = [...here, facts.cwd, facts.root, ...(repoRoot === undefined ? [] : [repoRoot])]
  const corpora = [...projects.flatMap((project) => [`${project}/design`, `${project}/.claude/local/design`]), ...facts.roots]
  for (const corpus of new Set(corpora.map(folded))) {
    if (!here.some((top) => within(corpus, top))) continue
    // placeOf, not the bare name: a design folder under a design_dev is open to a subagent.
    const place = placeOf(`${corpus}/.`, facts.roots)
    // A corpus by its place (one of facts.roots, or the LOCAL root) counts once it is there, whatever it holds; any other
    // folder named design counts by its zones.
    if (place === 'corpus' ? await $.fs.exists(corpus) : typeof place !== 'string' && place.look.length > 0 && (await isCorpus($, corpus))) return true
  }
  return false
}

/**
 * At most this many shell files are read for one call, this long each and this long together; past any of them the call
 * is unsure. WHY these sizes: the reader took 0.38 s on a 64 KiB file under a load of 225 (2026-12-27), and the hook's
 * own time is bounded; a script of a task is a few KiB. TRDD-F3A04NRW: a larger file, nvm.sh (144 KB) say, stays unsure
 * and refuses a call that names a design folder; reading it in one command and writing in another passes.
 */
const MAX_SOURCES = 8
const MAX_SOURCE_CHARS = 16 * 1024
const MAX_SOURCES_CHARS = 32 * 1024

/**
 * TRDD-SIADVR8L point 6: the call's reading with the text of each shell file it sources or runs joined to it, and theirs
 * in turn. A batch of a reviewer wrote in design from functions of a sourced file, and only the file's name was read. A
 * file that cannot be read (not there yet, refused, too long, one too many) makes the call unsure, so a design path it
 * names refuses it. TRDD-F3A04NRW point 3: each file is read in the folder the command stood in when it named the file.
 */
async function withSources($: EngineInterface, read: Reading, facts: Facts): Promise<Reading> {
  let joinedRead = read
  const todo: Source[] = [...read.sources]
  const seen = new Set<string>()
  let spent = 0
  while (todo.length > 0) {
    const source = todo.shift()!
    const path = folded(absolute(source.path, facts))
    if (seen.has(path)) continue
    seen.add(path)
    const text = seen.size > MAX_SOURCES || path.includes(OPEN) ? undefined : await $.fs.read(path).catch(() => undefined)
    if (typeof text !== 'string' || text.length > MAX_SOURCE_CHARS || (spent += text.length) > MAX_SOURCES_CHARS) {
      joinedRead = { ...joinedRead, unsure: true }
      continue
    }
    const inner = readCommand(text, source.cwd)
    joinedRead = both(joinedRead, inner)
    todo.push(...inner.sources)
  }
  return joinedRead
}

/**
 * TRDD-SIADVR8L point 2: where this plugin's files are here (GUARD_FILES of logic.ts), so that a write that takes a folder
 * holding one along (a recursive delete or a move of a parent) is refused too: the data folder, the list of installed
 * plugins, the store folder that keeps the switches, and the installed copies when this copy is one.
 */
async function guardRoots($: EngineInterface): Promise<string[]> {
  const config = folded((await configFolder($)).replace(/\\/g, '/'))
  const roots = [`${config}/plugins/data/${dataFolderId($.plugin.name, $.plugin.root)}`, `${config}/plugins/installed_plugins.json`, `${config}/plugins/store`]
  if (marketplaceOf($.plugin.root, $.plugin.name) !== undefined) roots.push(folded(`${$.plugin.root.replace(/\\/g, '/')}/..`))
  return roots
}

/** What the call would do that this agent may not, or undefined. An exempt agent may write in design, and no more. */
async function breachOf($: EngineInterface, given: Reading, mayWrite: boolean): Promise<Breach | undefined> {
  let known: Facts | undefined
  const factsNow = async (): Promise<Facts> => (known ??= await factsOf($))
  const read = given.sources.length > 0 ? await withSources($, given, await factsNow()) : given
  const change = pluginTouched(read.claudePlugin, $.plugin.name, marketplaceOf($.plugin.root, $.plugin.name))
  if (change !== undefined) return { why: 'plugin', change }
  if (read.cli !== undefined && !mayWrite) return { why: 'cli', verb: read.cli }
  if (read.starts !== undefined && (read.starts.switch === undefined || (await switchIsOn($, read.starts.switch)))) return { why: 'automation', command: read.starts.command }
  const facts = await factsNow()
  let unsure = read.unsure
  let roots: string[] | undefined
  for (const write of read.writes) {
    const what = await whatIs($, facts, write.path)
    if (what === 'corpus') {
      if (!mayWrite) return { why: read.by }
    } else if (what !== undefined) return { why: what }
    if (write.tree) {
      // A folder that cannot be read stays as before: unsure, refused when the call names a design path.
      // TRDD-F3A04NRW point 12: a path cut at a part that cannot be read (part-$N), in a folder that holds this plugin's
      // files, may reach them, since the value may hold /../ or the rest of a name (.cl$N): it stays refused, as unsure,
      // which is the true reason. A path read whole that holds them is refused as the plugin's own.
      const spelled = unglobbed(absolute(write.path, facts)).path
      const top = knownFolder(spelled)
      roots ??= await guardRoots($)
      if (top !== undefined && roots.some((root) => within(root, folded(top)))) return { why: top === spelled ? 'guard' : 'unsure' }
    }
    const below = !mayWrite && (write.tree || knownFolder(write.path) !== write.path)
    if (below && (await holdsCorpus($, facts, write.path, write.repo))) {
      if (write.tree) return { why: read.by }
      unsure = true
    }
  }
  if (read.session && (await holdsCorpus($, facts, facts.root, true))) return { why: 'session' }
  if (!unsure) return undefined
  // TRDD-F3A04NRW point 2: a program the call runs by its path (the plugin's own trddgrep, say) is no change of the plugin:
  // it counts only as a design path, and as any other name when the call reads $_, which hands that path on.
  for (const name of read.usesLast ? [...read.names, ...read.ran] : read.names) {
    // Not a path the call is known to write: one that cannot be looked at is no design path.
    const what = await whatIs($, facts, name).catch(() => undefined)
    if (what === 'guard' || (what === 'corpus' && !mayWrite)) return { why: what === 'guard' ? 'guard' : 'unsure' }
  }
  if (!read.usesLast && !mayWrite) for (const name of read.ran) if ((await whatIs($, facts, name).catch(() => undefined)) === 'corpus') return { why: 'unsure' }
  return undefined
}

// The agents that may write in design, by id, as their start showed (exemptAs). Kept in this module alone: after a reload
// of the plugin an agent that started before it is refused, which is the safe side.
const exempt = new Set<string>()
// What a subagent is doing now, so that a mod it may have set off starts no exempt agent: the runs under way of the agents
// that are not exempt (a run is one turn, from turn.start to turn.complete), and the calls running through this guard.
// Seen live on 2.1.337: a mod's tool.call hook seated before this plugin runs before this guard sees the call, and before
// the permission check, so only the run itself comes first whatever the order of the plugins.
const running = new Set<string>()
let busy = 0
const subagentAtWork = (): boolean => busy > 0 || running.size > 0

/** A subagent's message to an exempt agent would have that one write for it, so from then on that one is refused too. */
async function messaged($: EngineInterface, to: unknown): Promise<void> {
  if (exempt.size === 0 || typeof to !== 'string') return
  for (const id of messagedIds(exempt, await $.agent.list().catch(() => undefined), to)) {
    exempt.delete(id)
    logEvent($, MOD, `${MOD}: agent ${id} may no longer write in a design folder: a subagent sent it a message`)
  }
}

// ---- The tool hint (TRDD-5XMB0D22, ./hint.ts) ------------------------------------------------------------------------

// The zones each agent of each session was told about, as `<session> <agent> <zone>`: once per zone in each context the
// model reads, the main agent's and each subagent's, since a subagent never sees a line the main agent got.
const told = new Set<string>()
// The shim folder the rules name: the same for every session of this module, so it is found once.
let binDir: Promise<string | undefined> | undefined

/** The line for a call's result; undefined when the call reads no design folder by hand, the hint is off, or all is told. */
async function hintFor($: EngineInterface, tool: string, call: Record<string, unknown>, output: string, readOnly: boolean, agentId: string | undefined): Promise<string | undefined> {
  const paths = spotted(tool, call, output, readOnly)
  // WHY the text first: a call that names no design path makes no call on $ at all, not even the switch's.
  if (paths === undefined) return undefined
  // WHY a switch that cannot be read throws on to the hook, which leaves the call as it was: a hint that is not given
  // costs nothing, where the guard's own switch counts as on (switchIsOn) because a missed refusal would.
  if (!(await isOn($, HINT_SWITCH))) return undefined
  const who = `${await $.session.id()} ${agentId ?? 'main'}`
  if (ZONES_HINTED.every((zone) => told.has(`${who} ${zone}`))) return undefined
  const facts = await factsOf($)
  const placed = (list: readonly string[]) => list.map((path) => zoneOf(folded(absolute(path, facts)), facts.roots)).filter((found) => found !== undefined)
  const [named, hits] = [placed(paths.named), placed(paths.hits)]
  // WHY a look at the corpus: a project without a design folder has nothing for the tools to find, and a Glob there
  // answers without an error. Each corpus is looked at once.
  const there = new Map<string, boolean>()
  for (const corpus of new Set([...named, ...hits].map((found) => found.corpus))) there.set(corpus, await $.fs.exists(corpus))
  const kept = (list: typeof named) => list.filter((found) => there.get(found.corpus) === true).map((found) => found.zone)
  const zones = new Set([...touchedZones(kept(named), kept(hits))].filter((zone) => !told.has(`${who} ${zone}`)))
  if (zones.size === 0) return undefined
  // A folder that cannot be found leaves the bare names, which the shim folder on PATH answers (hintText).
  binDir ??= configFolder($)
    .then((config) => binOf(config, $.plugin.name, $.plugin.root))
    .catch(() => undefined)
  const bin = await binDir
  // TRDD-F3A04NRW point 8: reads that run side by side each passed the check above before any of them got here. Asked again
  // after the last await, with none between this and the add, so that only the first of them names the tool.
  const fresh = new Set([...zones].filter((zone) => !told.has(`${who} ${zone}`)))
  if (fresh.size === 0) return undefined
  for (const zone of fresh) told.add(`${who} ${zone}`)
  return hintText(fresh, bin)
}

// ---- The change check (TRDD-SIADVR8L point 1, ./watch.ts) ------------------------------------------------------------

// What each watched subagent run saw at its start, by agent id; dropped at its end, or when its agent turns out exempt.
const watched = new Map<string, { corpora: string[]; folders: string[]; seen: Snapshot }>()
// The first look of each watched run, by agent id, which the end of the run waits for (watchStart never rejects).
const firstLooks = new Map<string, Promise<void>>()
/** How long the start of a subagent run waits for its first look before the look goes on beside it. */
const FIRST_LOOK_WAIT_MS = 100

/** The corpora the check looks at: the project's own design/ (session root and repository), its LOCAL root, the USER root. */
async function corporaOf($: EngineInterface): Promise<string[]> {
  // At the same time: none of these waits on another (coordinator, 2026-12-27).
  const [cwd, root, home, repo, override] = await Promise.all([
    $.session.cwd(),
    $.session.root(),
    homeFolder($).catch(() => undefined),
    (async () => (await $.session.repo())?.root)(),
    $.env.get('PILLARS_USER_DESIGN_DIR'),
  ])
  return [...new Set([...projectDesignsOf([root, repo]), folded(`${root}/.claude/local/design`), ...userRootsOf(override, home, cwd)])]
}

/**
 * One listing of each folder: each corpus, the zone folders it holds, and `also` (the zone folders of the start, so one
 * gone since shows as gone). The corpora are listed at the same time, then all their zone folders at the same time
 * (coordinator, 2026-12-27). A folder that is not there is undefined; any other refusal throws, so nothing is said.
 */
async function lookAt($: EngineInterface, corpora: readonly string[], also: readonly string[] = []): Promise<{ folders: string[]; seen: Snapshot }> {
  const list = async (folder: string): Promise<readonly [string, Entry[] | undefined]> => [
    folder,
    await $.fs.list(folder).then(
      (rows) => rows.map((row): Entry => ({ name: row.name, kind: row.kind, size: row.size, mtimeMs: row.mtimeMs })),
      (error: unknown) => {
        if (isMissing(error)) return undefined
        throw error
      },
    ),
  ]
  const tops = await Promise.all(corpora.map(list))
  const inner = [...new Set([...tops.flatMap(([corpus, entries]) => zoneFolders(corpus, entries).slice(1)), ...also])].filter((folder) => !corpora.includes(folder))
  const seen = new Map<string, ReadonlyMap<string, Entry> | undefined>()
  for (const [folder, entries] of [...tops, ...(await Promise.all(inner.map(list)))]) seen.set(folder, entries === undefined ? undefined : new Map(entries.map((entry) => [entry.name, entry])))
  return { folders: [...seen.keys()], seen }
}

/** The first look of a run that is not exempt. A failure is logged and leaves the run unwatched: the check is a report, not a guard. */
async function watchStart($: EngineInterface, agentId: string): Promise<void> {
  try {
    if (!(await isOn($, CHANGE_SWITCH))) return
    const corpora = await corporaOf($)
    const seen = await lookAt($, corpora)
    // The look may end after the run started (turn.start waits for it a short while only), and after its agent turned out
    // to be one a mod started, which is not watched.
    if (!exempt.has(agentId)) watched.set(agentId, { corpora, ...seen })
  } catch (error) {
    logEvent($, MOD, `${MOD}: the change check could not look at the design folders as subagent ${agentId} started: ${messageOf(error)}`, { to: 'debug' })
  }
}

/** The second look, at the end of the run, and one line for the main agent when something changed; nothing otherwise. */
async function watchEnd($: EngineInterface, agentId: string): Promise<void> {
  const start = watched.get(agentId)
  watched.delete(agentId)
  if (start === undefined) return
  try {
    if (!(await isOn($, CHANGE_SWITCH))) return
    const changes = changedFiles(start.seen, (await lookAt($, start.corpora, start.folders)).seen)
    if (changes.length === 0) return
    const line = changeLine(agentId, changes, folded(await $.session.root()), await homeFolder($).catch(() => undefined))
    // A row of the main conversation, which the model reads at its next request (types, SessionAppendArgs).
    await $.session.append({ message: { type: 'user', content: [{ type: 'text', text: line }] } })
    logEvent($, MOD, `${MOD}: told the main agent that ${changes.length} file(s) in a design folder changed while subagent ${agentId} ran`, { to: 'debug' })
  } catch (error) {
    logEvent($, MOD, `${MOD}: the change check of subagent ${agentId} failed, and nothing was said: ${messageOf(error)}`, { to: 'debug' })
  }
}

export function registerDesignGuard(on: On): void {
  defineSwitches([SWITCH_DEF, HINT_DEF, CHANGE_DEF, debugLogSwitch(MOD)])

  // Which subagent runs are under way. A run is one turn of the agent's loop; the main loop's turns do not count.
  on('turn.start', { agentId: /^/ }, async ($, e, next) => {
    if (e.agentId !== undefined && !exempt.has(e.agentId)) {
      running.add(e.agentId)
      // Before next, for at most FIRST_LOOK_WAIT_MS: the first look should come before the run writes anything, and on a
      // loaded machine it took 391 ms (2026-12-27); past the wait it ends beside the start of the run (./watch.ts says
      // what that can miss), and the end of the run waits for it.
      const first = watchStart($, e.agentId)
      firstLooks.set(e.agentId, first)
      // A wait the end of the event cuts short rejects; it only ends the wait (the look reports its own failures).
      await Promise.race([first, $.clock.sleep(FIRST_LOOK_WAIT_MS, { signal: next.signal })]).catch(() => undefined)
    }
    return next(e)
  }).catch(async ($, e, next) => {
    if (e.agentId !== undefined && !exempt.has(e.agentId)) running.add(e.agentId)
    return next(e)
  })
  on('turn.complete', { agentId: /^/ }, async ($, e, next) => {
    if (e.agentId !== undefined) {
      running.delete(e.agentId)
      const first = firstLooks.get(e.agentId)
      firstLooks.delete(e.agentId)
      await first
      await watchEnd($, e.agentId)
    }
    return next(e)
  }).catch(async ($, e, next) => next(e))

  // Who may write, seen as each agent starts: the row $.agent.list() keeps of it does not say who started it (exemptAs).
  on('agent.spawn', async ($, e, next) => {
    // Before next: what is running now is what can have set this off.
    const mayWrite = exemptAs(e, next.origin, subagentAtWork())
    const started = await next(e)
    // A subagent that wakes an exempt agent sets it off.
    if (e.resume !== undefined && e.parentAgentId !== undefined) exempt.delete(e.resume.agentId)
    if (mayWrite && started.deny === undefined && started.agentId !== undefined) {
      exempt.add(started.agentId)
      // Its run may have started before next settled: an exempt run sets off nothing a subagent would, and is not watched.
      running.delete(started.agentId)
      watched.delete(started.agentId)
      logEvent($, MOD, `${MOD}: agent ${started.agentId} may write in a design folder: the mod ${next.origin.plugin} started it`, { to: 'debug' })
    }
    return started
  }).catch(async ($, e, next) => next(e))

  // Not matched: the tools that only read, so a failed check can never refuse a read; and every call without an agentId,
  // so the main agent's calls run as if this mod were not there (tool.call is heard per tool: types, the remarks of
  // tool.run). RegExp: the string form of a matcher takes only built-in tool names.
  on('tool.call', { tool: /^(?!(?:Read|Grep|Glob|LS|LSP|NotebookRead|WebFetch|WebSearch|ToolSearch)$)/, agentId: /^/ }, async ($, e, next) => {
    if (e.agentId === undefined) return next(e)
    const call = e as unknown as Record<string, unknown>
    const mayWrite = exempt.has(e.agentId)
    if (e.tool === 'SendMessage' && !mayWrite) await messaged($, call.to)
    const read = readCall(e.tool, call)
    if (!doesNothing(read) && (await switchIsOn($, GUARD_SWITCH))) {
      // A check that fails is a refusal here, where the call is known to write: the .catch below knows only its text.
      const breach = await breachOf($, read, mayWrite).catch((error: unknown): Breach => {
        logEvent($, MOD, `${MOD}: the check of a call failed: ${messageOf(error)}`, { to: 'debug' })
        return { why: 'failed', error: 'error' }
      })
      if (breach !== undefined) {
        logEvent($, MOD, refusedLine(e.tool, e.agentId, breach))
        return { deny: refusalText(breach) }
      }
    }
    busy += mayWrite ? 0 : 1
    try {
      return await next(e)
    } finally {
      busy -= mayWrite ? 0 : 1
    }
  }).catch(async ($, e, next) => {
    // The reader itself threw, or ran out of time. Fails closed for a subagent's write and for nothing else. next.called:
    // the call was passed on, so what came back stands (next is replay-safe here). The decision is failedHandler of
    // logic.ts, so that a test can call it (TRDD-SIADVR8L point 3): the kit cannot make this handler throw.
    const breach = failedHandler(e.tool, e.agentId, e as unknown as Record<string, unknown>, next.called, next.error.kind)
    if (breach === undefined || e.agentId === undefined) return next(e)
    logEvent($, MOD, `${refusedLine(e.tool, e.agentId, breach)}: ${next.error.message}`)
    return { deny: refusalText(breach) }
  })

  // The tool hint (TRDD-5XMB0D22): its own matcher, since the guard's hook above hears neither the reads nor the main
  // agent's calls. It runs the call first and changes nothing of it: the line goes into the result's context. The tools
  // whose calls only read or search, Bash too when the command does (spotted). A RegExp, written here so that claude
  // plugin validate shows it: the string form takes only the names of this build, and Claude Code 2.1.358 has no Grep and
  // no Glob (its types, and the tool list of a session, 2026-12-26); they stay for a build that has them.
  on('tool.call', { tool: /^(?:Bash|Read|Grep|Glob)$/ }, async ($, e, next) => {
    const result = await next(e)
    if (result.deny !== undefined || result.isError === true) return result
    try {
      const line = await hintFor($, e.tool, e as unknown as Record<string, unknown>, result.text ?? '', result.isReadOnly === true, e.agentId)
      if (line === undefined) return result
      logEvent($, MOD, `${MOD}: the result of ${e.tool} of ${e.agentId === undefined ? 'the main agent' : `subagent ${e.agentId}`} names the tool that reads it`, { to: 'debug' })
      return { ...result, context: [...(result.context ?? []), line] }
    } catch (error) {
      logEvent($, MOD, `${MOD}: the tool hint failed, and the call is left as it was: ${messageOf(error)}`, { to: 'debug' })
      return result
    }
  }).catch(async ($, e, next) => {
    // Out of time or thrown: the call stands as it ran, or runs now when it had not (next is replay-safe here).
    return next(e)
  })
}
