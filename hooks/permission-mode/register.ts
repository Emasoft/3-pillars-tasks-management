// permission-mode (TRDD-DWX70ZX6): the wiring. Every decision is a function in ./logic.ts; the route and the security
// rule are told at its top. Not wired into hooks/index.ts by this card: hooks/index.ts owns the module's only
// session.start hook and the plugin's options, so it calls startPermissionMode at session.start and passes its
// `options` to registerPermissionMode (the lines are in the build report of TRDD-DWX70ZX6).
//
// Hooks: one tool.call (the set_mode tool), one tool.check narrowed to Bash, one classic.PermissionRequest, one
// turn.complete, and two observers of the mode the session reports (classic.UserPromptSubmit, classic.PostToolUse).
// None of them adds a decision to a call that is not the exact marker of a pending request: each passes such a call on
// with next(e), unchanged. None has a .catch: a hook that fails is absent, and the call goes on with no decision of
// this mod (types, Register), which is the safe side.
import type { EngineInterface, On, PluginOptions } from 'claude-code'

import { appendedFiles, debugLogSwitch, isAbsolutePath, logLine } from '../debug-log/logic'
import { logEvent } from '../debug-log/register'
import { homeFolder } from '../mod-manager/files'
import { type SwitchDef } from '../switches/logic'
import { defineSwitches, isOn } from '../switches/register'
import {
  MOD,
  NONCE_BYTES,
  SET_MODE_SWITCH,
  SWITCH_DEF,
  SWITCH_LOG_CAP,
  TOOL_DESCRIPTION,
  TOOL_SCHEMA,
  type Awaiting,
  type DropReason,
  type Pending,
  allowedModesOf,
  alreadyText,
  confirms,
  droppedLine,
  isExpired,
  isMarkerCall,
  markerCheck,
  markerVerdictLine,
  nonceOf,
  refusedLine,
  reportedMode,
  requestLine,
  routeOf,
  setModeDecision,
  setModeRequestOf,
  switchLine,
  switchLogPath,
  toolResultText,
  unconfirmedLine,
} from './logic'

const SWITCHES: readonly SwitchDef[] = [SWITCH_DEF, debugLogSwitch(MOD)]

// Per session, in this module's memory: a reload of the plugin drops them, so a request made before it is gone and its
// marker gets no decision of this mod (the safe side). One small entry per session of this process.
const pendingBySession = new Map<string, Pending>()
const awaitingBySession = new Map<string, Awaiting>()
// The mode each session reported last (classic events carry permission_mode): the old mode of a request and of a
// switch by /plan, which no event of its own reports.
const modeBySession = new Map<string, string>()
// The modes the agent may enter. The plugin's options are fixed for one activation: a change reloads the plugin and
// registerPermissionMode runs again with the new ones (types, Register).
let allowed: ReturnType<typeof allowedModesOf> = allowedModesOf(undefined) // refuses until registerPermissionMode runs
// The home folder, read at the start, so a reason that quotes a path is masked with it.
let knownHome: string | undefined

const messageOf = (error: unknown): string => (error instanceof Error ? error.message : String(error))

// The last write queued to the switch log: $.fs has no append, so each line reads the file and writes it again, and two
// lines raised close together would drop one without this queue (the same reason as debug-log/register.ts).
let logQueue: Promise<void> = Promise.resolve()

async function appendSwitchLog($: EngineInterface, line: string): Promise<void> {
  // The plugin's data folder, made by this call (types, hookEnv): never the project nor the working folder.
  const data = (await $.process.hookEnv()).CLAUDE_PLUGIN_DATA
  if (data === undefined || !isAbsolutePath(data)) throw new Error('the plugin data folder is not an absolute path, so nothing is written')
  const path = switchLogPath(data)
  const current = (await $.fs.exists(path)) ? await $.fs.read(path) : undefined
  const next = appendedFiles(current, logLine(new Date(await $.clock.now()).toISOString(), MOD, line), SWITCH_LOG_CAP)
  if (next.rotate !== undefined) await $.fs.write(`${path}.1`, next.rotate)
  await $.fs.write(path, next.write)
}

/**
 * One line of this mod's record: to the transcript at once, and to the switch log in the plugin's data folder, written
 * after this returns so no hook waits on the disk. The log is the record the card asks for, so it is written whatever
 * the debug-log switch says; only a failure to write it goes to the debug log. The line is built by ./logic.ts, which
 * masks the agent's reason.
 */
function record($: EngineInterface, line: string): void {
  $.ui.log(line)
  const write = (): Promise<void> => appendSwitchLog($, line)
  logQueue = logQueue.then(write, write).catch((error: unknown) => {
    logEvent($, MOD, `${MOD}: the switch log could not be written: ${messageOf(error)}`, { to: 'debug' })
  })
}

function drop($: EngineInterface, session: string, pending: Pending, why: DropReason): void {
  pendingBySession.delete(session)
  record($, droppedLine(pending, why, knownHome))
}

/** Called by hooks/index.ts at session.start: registers the set_mode tool while its switch is on. */
export async function startPermissionMode($: EngineInterface): Promise<void> {
  try {
    knownHome = await homeFolder($)
  } catch (error) {
    knownHome = undefined
    logEvent($, MOD, `${MOD}: the home folder could not be read, so a reason is masked without it: ${messageOf(error)}`)
  }
  if ('error' in allowed) logEvent($, MOD, `${MOD}: ${allowed.error}; set_mode refuses every request until the person sets allowedModes in this plugin's configuration dialog, shown when the plugin is enabled or opened with /plugin configure`)
  // A tool turned on joins the list only at a session start (prompt cache, nextSession): off, it is not offered at all.
  if (!(await isOn($, SET_MODE_SWITCH))) return
  // Literal name here and in the matcher below, so claude plugin validate can pair the tool with its hook.
  await $.tool.register({ name: 'set_mode', description: TOOL_DESCRIPTION, inputSchema: TOOL_SCHEMA, isDeferred: true })
}

/** The mode a classic event reported: kept as the session's last, and the check of a switch that waits to be seen. */
async function observeMode($: EngineInterface, e: { permission_mode?: string; agent_id?: string }): Promise<void> {
  const seen = reportedMode(e)
  // A subagent's event reports its own loop's mode, not the session's.
  if (seen === undefined || e.agent_id !== undefined) return
  const session = await $.session.id()
  modeBySession.set(session, seen)
  const awaiting = awaitingBySession.get(session)
  if (awaiting === undefined) return
  awaitingBySession.delete(session)
  // The switch line is written only once an event shows the new mode: a setMode that did nothing (bypassPermissions in
  // a session not launched with it, by the docs) must not leave a line that says it switched.
  record($, confirms(awaiting, seen) ? switchLine(awaiting.from, awaiting.to, awaiting.how, awaiting.reason, knownHome) : unconfirmedLine(awaiting.from, awaiting.to, seen, awaiting.reason, knownHome))
}

export function registerPermissionMode(on: On, options: PluginOptions): void {
  defineSwitches(SWITCHES)
  allowed = allowedModesOf(options.allowedModes)

  // RegExp literal: the matcher's string form takes only built-in tool names. The name is mcp__<plugin>__<tool>.
  on('tool.call', { tool: /^mcp__3-pillars-tasks-management__set_mode$/ }, async ($, e) => {
    const by = e.agentId ?? 'the main agent'
    if (!(await isOn($, SET_MODE_SWITCH))) return { deny: 'set_mode is switched off (/pillars-switches, mod permission-mode)' }
    // The marker is matched on the main loop only: a subagent's Bash call could never switch the session.
    if (e.agentId !== undefined) {
      const text = 'set_mode switches the session, so only the main agent may call it'
      record($, refusedLine(text, by))
      return { deny: text }
    }
    const request = setModeRequestOf(e as unknown as Record<string, unknown>, allowed)
    if ('refuse' in request) {
      record($, refusedLine(request.refuse, by))
      return { deny: request.refuse }
    }
    const session = await $.session.id()
    const from = modeBySession.get(session) ?? 'unknown'
    if (from === request.mode) return { result: alreadyText(request.mode) }
    // A second request replaces the first, and with it the first nonce (the correction, item 4).
    const replaced = pendingBySession.get(session)
    if (replaced !== undefined) drop($, session, replaced, 'replaced')
    const pending: Pending = {
      mode: request.mode,
      reason: request.reason,
      nonce: nonceOf(crypto.getRandomValues(new Uint8Array(NONCE_BYTES))),
      at: await $.clock.now(),
      turns: 0,
      from,
      by,
    }
    pendingBySession.set(session, pending)
    record($, requestLine(pending, knownHome))
    return { result: toolResultText(pending) }
  }).catch(async ($, e, next) => ({ deny: `set_mode failed: ${next.error.message || next.error.kind}` }))

  // Only Bash reaches this hook, and of it only the exact marker of the session's pending request gets this mod's ask.
  on('tool.check', { tool: 'Bash' }, async ($, e, next) => {
    if (pendingBySession.size === 0 || e.agentId !== undefined) return next(e)
    const session = await $.session.id()
    const pending = pendingBySession.get(session)
    if (pending === undefined || !isMarkerCall(e.tool, e.input, pending, e.agentId)) return next(e)
    if (isExpired(pending, await $.clock.now())) {
      drop($, session, pending, 'expired')
      return next(e)
    }
    if (!(await isOn($, SET_MODE_SWITCH))) {
      drop($, session, pending, 'switched off')
      return next(e)
    }
    // Core's verdict first: a deny (a deny rule, the organization's ceiling) is never turned into an ask.
    const core = await next(e)
    if (markerCheck(core.decision) === 'keep') {
      record($, markerVerdictLine(core.decision, core.reason, knownHome))
      return core
    }
    // Where nobody can be asked (types, ToolCheckInput.approver absent), this mod's ask would be a deny of the marker and
    // no PermissionRequest would come: the request is dropped with its reason and core's verdict stands.
    if (e.approver === undefined) {
      drop($, session, pending, 'nobody can be asked')
      return core
    }
    return { decision: 'ask', reason: `permission-mode: switch the session to ${pending.mode}` }
  })

  // Answers the marker's ask, and nothing else: every other request goes on to the dialog or the next hook unchanged.
  on('classic.PermissionRequest', async ($, e, next) => {
    if (pendingBySession.size === 0 || e.agent_id !== undefined) return next(e)
    const session = await $.session.id()
    const pending = pendingBySession.get(session)
    if (pending === undefined || !isMarkerCall(e.tool_name, e.tool_input, pending, undefined)) return next(e)
    // The nonce works once: cleared before the answer, whatever follows.
    pendingBySession.delete(session)
    if (!(await isOn($, SET_MODE_SWITCH))) {
      record($, droppedLine(pending, 'switched off', knownHome))
      return next(e)
    }
    const from = reportedMode(e) ?? pending.from
    awaitingBySession.set(session, { from, to: pending.mode, how: 'marker', reason: pending.reason })
    // destination session: the mode of this session only, never a settings file (card, Design, ruling 1).
    return { decision: setModeDecision(pending.mode) }
  })

  // plan by /plan once the turn is over (a tool.call hook may not run a command: probe L5b); every other request counts
  // the main turns it outlives.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    if (pendingBySession.size === 0 || e.agentId !== undefined) return result
    const session = await $.session.id()
    const pending = pendingBySession.get(session)
    if (pending === undefined) return result
    if (!(await isOn($, SET_MODE_SWITCH))) {
      drop($, session, pending, 'switched off')
      return result
    }
    if (routeOf(pending.mode) === 'command') {
      pendingBySession.delete(session)
      awaitingBySession.set(session, { from: modeBySession.get(session) ?? pending.from, to: pending.mode, how: 'command', reason: pending.reason })
      try {
        await $.command.run({ command: 'plan' })
      } catch (error) {
        awaitingBySession.delete(session)
        record($, `${MOD}: /plan could not be run, so the session stays as it is: ${messageOf(error)}`)
      }
      return result
    }
    const counted: Pending = { ...pending, turns: pending.turns + 1 }
    if (isExpired(counted, await $.clock.now())) drop($, session, counted, 'expired')
    else pendingBySession.set(session, counted)
    return result
  })

  on('classic.UserPromptSubmit', async ($, e, next) => {
    await observeMode($, e)
    return next(e)
  })
  on('classic.PostToolUse', async ($, e, next) => {
    await observeMode($, e)
    return next(e)
  })
}
