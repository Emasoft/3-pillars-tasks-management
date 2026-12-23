// kanban-live (TRDD-RT5X9GDC): the reporter mod of the realtime kanban page. Every 3 s it tells the helper the
// /show-realtime-kanban skill starts that this session runs, with its root, CLAUDE_PROJECT_DIR and the config folder;
// the helper reads the card folders itself (Wire contract, revision 2; ./logic.ts says why). hooks/index.ts calls
// startKanbanLive from its one session.start hook, after startSwitches, endKanbanLive from its one session.end hook, and
// registerKanbanLive at load.
//
// The helper finds the running sessions itself in <config dir>/sessions/*.json, so this report is its second source; it
// stays because it carries the off switch (a bye keeps a listed session off the page) and it still works should that
// undocumented list change.
//
// The start only sets the timer, awaiting nothing: a session.start that awaited folder listings stalled in a probe.
// Every tick catches its own failures, so nothing is thrown out of the timer.
import type { EngineInterface, SessionEndReason } from 'claude-code'

import { debugLogSwitch } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { configFolder } from '../mod-manager/files'
import { type SwitchDef } from '../switches/logic'
import { defineSwitches, isOn } from '../switches/register'
import {
  FETCH_LIMIT_MS,
  HELPER_HOST,
  MOD,
  REPORT_SWITCH,
  STUCK_MS,
  SWITCH_DEF,
  TICK_MS,
  type ReportBody,
  type RunFile,
  byeLimit,
  parseRunFile,
  reportBody,
  runFilePath,
} from './logic'

const SWITCHES: readonly SwitchDef[] = [SWITCH_DEF, debugLogSwitch(MOD)]

type Timer = ReturnType<EngineInterface['clock']['every']>
// The tick under way; since is when it first read the clock, or when another tick first saw it running.
type Claim = { gen: number; since: number | undefined }
type Fixed = { configDir: string; projectDir: string }

// One reporter per process, in this module's memory: a reload starts from nothing and session.start runs again.
let timer: Timer | undefined
// Bumped by every tick, start and stop: a tick that finds it moved on sends nothing (it was stuck, or stopped).
let generation = 0
let running: Claim | undefined
// The config folder and CLAUDE_PROJECT_DIR, read at the first tick and kept: neither changes in a running process.
let fixed: Fixed | undefined
// The helper and the report it last answered 200: the bye of that instance repeats its paths.
let helper: RunFile | undefined
let reported: ReportBody | undefined
// Switched off: the helper (port and token) and the id whose bye it answered 200; until one of them changes, no bye.
let said: { port: number; token: string; instance: string } | undefined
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
  // Switched off, a new start says its bye once more: one post, and the helper may have missed the last one.
  said = undefined
  timer = $.clock.every(TICK_MS, () => void tick($))
}

/**
 * Called by hooks/index.ts at session.end: a bye for the session that ends, best effort, held to byeLimit so the exit
 * never waits long on the helper, and with nothing read first. After /clear or a resume the process goes on under
 * another id, and the timer with it.
 */
export async function endKanbanLive($: EngineInterface, sessionId: string, reason: SessionEndReason, remainingMs: number): Promise<void> {
  if (reason !== 'clear' && reason !== 'resume') {
    timer?.cancel()
    timer = undefined
    generation += 1
    running = undefined
  }
  const run = helper
  const last = reported
  if (run === undefined || last === undefined || last.instance !== sessionId) return
  // The next tick reports the new id and sends no second bye.
  reported = undefined
  const limit = byeLimit(remainingMs)
  if (limit > 0) await post($, run, { ...last, bye: true }, limit)
}

function forget(): void {
  helper = undefined
  reported = undefined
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
  if (fixed === undefined) {
    const [configDir, projectDir] = await Promise.all([configFolder($), $.env.get('CLAUDE_PROJECT_DIR')])
    fixed = { configDir, projectDir: projectDir ?? '' }
  }
  const { configDir, projectDir } = fixed
  // One round: every $ call is a hop through the plugin worker, which the live checks found slow under load.
  const [on, text, root, id] = await Promise.all([isOn($, REPORT_SWITCH), $.fs.read(runFilePath(configDir)).catch(() => undefined), $.session.root(), $.session.id()])
  if (gen !== generation) return
  const run = parseRunFile(text)
  // Switched off: the helper lists this session by itself from Claude Code's list, and only a bye keeps it off the page
  // until it reports again. So one bye to each helper and for each id (a /clear changes it), also when this session never
  // reported to it; a failed one is tried again at the next tick. forget() drops the last report, so the session end
  // sends no second bye, and on again the reports start anew.
  if (!on) {
    forget()
    // No helper runs: nothing is sent.
    if (run === undefined) return
    if (said !== undefined && said.port === run.port && said.token === run.token && said.instance === id) return
    const bye = reportBody(id, root, projectDir, configDir, true)
    if (bye === undefined) return fail($, `a path is longer than the helper takes`)
    const posted = await post($, run, bye, FETCH_LIMIT_MS)
    if (gen !== generation) return
    if (posted !== undefined) return fail($, posted)
    said = { port: run.port, token: run.token, instance: id }
    failureLogged = false
    return
  }
  // On again: the reports put the session back on the page, so the next switch-off says bye again.
  said = undefined
  // No helper runs: nothing is sent. A helper that starts later gets the next report.
  if (run === undefined) return forget()
  const body = reportBody(id, root, projectDir, configDir, false)
  if (body === undefined) return fail($, `a path is longer than the helper takes`)
  // After /clear the session id changes and no session.start fires: the old instance says bye before the new reports.
  const old = reported
  if (old !== undefined && old.instance !== id && helper?.port === run.port && helper.token === run.token) {
    reported = undefined
    await post($, run, { ...old, bye: true }, FETCH_LIMIT_MS)
    if (gen !== generation) return
  }
  const posted = await post($, run, body, FETCH_LIMIT_MS)
  if (gen !== generation) return
  if (posted !== undefined) return fail($, posted)
  helper = run
  reported = body
  failureLogged = false
}

/** An unreachable helper is logged once, and again only after a report got through. */
function fail($: EngineInterface, why: string): void {
  forget()
  if (failureLogged) return
  failureLogged = true
  logEvent($, MOD, `${MOD}: no report reached the kanban helper (${why}); this session tries again every ${TICK_MS / 1000} s and says so again only after a report gets through`, { to: 'debug' })
}

/** Posts one report; undefined when the helper answered 200, else why not. */
async function post($: EngineInterface, run: RunFile, body: ReportBody, limitMs: number): Promise<string | undefined> {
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
    if (answer === undefined) return `no answer within ${limitMs} ms`
    return answer.status === 200 ? undefined : `status ${answer.status}`
  } catch (error) {
    return messageOf(error)
  }
}
