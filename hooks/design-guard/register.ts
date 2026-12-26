// design-guard (TRDD-SIADVR8L): the wiring. Every decision is a function in ./logic.ts, which tells who is refused, who
// passes and what gets past the guard. One agent.spawn hook notes the agents that may write; a turn.start and a
// turn.complete hook note which subagent runs are under way. One tool.call hook, on the calls the engine marks with an
// agentId and no other, refuses: a call of the main agent never enters it, and neither does a plain read. The order is the
// safe one: first what the call does (text only), then the switch, then the file system; a call that writes nothing makes
// no call on $ at all. A second tool.call hook, the tool hint (TRDD-5XMB0D22, ./hint.ts), hears the reads and searches
// of every agent, the main one included: it never refuses and never changes a call, and only adds one line for the model
// to the result of a call that reads design/ by hand.
import type { EngineInterface, On } from 'claude-code'

import { debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { configFolder, homeFolder } from '../mod-manager/files'
import { defineSwitches, isOn } from '../switches/register'
import {
  type Breach,
  type Facts,
  GUARD_SWITCH,
  MOD,
  type Place,
  type Reading,
  SWITCH_DEF,
  absolute,
  doesNothing,
  exemptAs,
  folded,
  holdsZone,
  knownFolder,
  maybeWrites,
  messagedIds,
  placeOf,
  projectDesignsOf,
  readCall,
  refusalText,
  refusedLine,
  unglobbed,
  userRootsOf,
  within,
} from './logic'
import { HINT_DEF, HINT_SWITCH, ZONES_HINTED, type Zone, binOf, hintText, spotted, zoneOf } from './hint'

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

/** What the call would do that this agent may not, or undefined. An exempt agent may write in design, and no more. */
async function breachOf($: EngineInterface, read: Reading, mayWrite: boolean): Promise<Breach | undefined> {
  if (read.cli !== undefined && !mayWrite) return { why: 'cli', verb: read.cli }
  if (read.starts !== undefined && (read.starts.switch === undefined || (await switchIsOn($, read.starts.switch)))) return { why: 'automation', command: read.starts.command }
  const facts = await factsOf($)
  let unsure = read.unsure
  for (const write of read.writes) {
    const what = await whatIs($, facts, write.path)
    if (what === 'corpus') {
      if (!mayWrite) return { why: read.by }
    } else if (what !== undefined) return { why: what }
    const below = !mayWrite && (write.tree || knownFolder(write.path) !== write.path)
    if (below && (await holdsCorpus($, facts, write.path, write.repo))) {
      if (write.tree) return { why: read.by }
      unsure = true
    }
  }
  if (read.session && (await holdsCorpus($, facts, facts.root, true))) return { why: 'session' }
  if (!unsure) return undefined
  for (const name of read.names) {
    // Not a path the call is known to write: one that cannot be looked at is no design path.
    const what = await whatIs($, facts, name).catch(() => undefined)
    if (what === 'guard' || (what === 'corpus' && !mayWrite)) return { why: what === 'guard' ? 'guard' : 'unsure' }
  }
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
  const corpora = new Map<Zone, Set<string>>()
  for (const path of paths) {
    const found = zoneOf(folded(absolute(path, facts)), facts.roots)
    if (found === undefined) continue
    for (const zone of found.zone === 'all' ? ZONES_HINTED : [found.zone]) {
      if (!told.has(`${who} ${zone}`)) corpora.set(zone, (corpora.get(zone) ?? new Set<string>()).add(found.corpus))
    }
  }
  // WHY a look at the corpus: a project without a design folder has nothing for the tools to find, and a Glob there
  // answers without an error.
  const zones = new Set<Zone>()
  for (const [zone, folders] of corpora) {
    for (const folder of folders) {
      if (!(await $.fs.exists(folder))) continue
      zones.add(zone)
      break
    }
  }
  if (zones.size === 0) return undefined
  // A folder that cannot be found leaves the bare names, which the shim folder on PATH answers (hintText).
  binDir ??= configFolder($)
    .then((config) => binOf(config, $.plugin.name, $.plugin.root))
    .catch(() => undefined)
  const bin = await binDir
  for (const zone of zones) told.add(`${who} ${zone}`)
  return hintText(zones, bin)
}

export function registerDesignGuard(on: On): void {
  defineSwitches([SWITCH_DEF, HINT_DEF, debugLogSwitch(MOD)])

  // Which subagent runs are under way. A run is one turn of the agent's loop; the main loop's turns do not count.
  on('turn.start', { agentId: /^/ }, async ($, e, next) => {
    if (e.agentId !== undefined && !exempt.has(e.agentId)) running.add(e.agentId)
    return next(e)
  }).catch(async ($, e, next) => {
    if (e.agentId !== undefined && !exempt.has(e.agentId)) running.add(e.agentId)
    return next(e)
  })
  on('turn.complete', { agentId: /^/ }, async ($, e, next) => {
    if (e.agentId !== undefined) running.delete(e.agentId)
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
      // Its run may have started before next settled: an exempt run sets off nothing a subagent would.
      running.delete(started.agentId)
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
    // the call was passed on, so what came back stands (next is replay-safe here).
    if (next.called || e.agentId === undefined || !maybeWrites(e.tool, e as unknown as Record<string, unknown>)) return next(e)
    const breach: Breach = { why: 'failed', error: next.error.kind }
    logEvent($, MOD, `${refusedLine(e.tool, e.agentId, breach)}: ${next.error.message}`)
    return { deny: refusalText(breach) }
  })

  // The tool hint (TRDD-5XMB0D22): its own matcher, since the guard's hook above hears neither the reads nor the main
  // agent's calls. It runs the call first and changes nothing of it: the line goes into the result's context. The tools
  // whose calls only read or search, Bash too when the command does (spotted). A RegExp, written here so that claude
  // plugin validate shows it: the string form takes only the names of this build, and Claude Code 2.1.358 has no Grep and
  // no Glob (its types, and the tool list of a session, 2026-12-26); they stay for a build that has them.
  on('tool.call', { tool: /^(?:Read|Grep|Glob|Bash)$/ }, async ($, e, next) => {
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
