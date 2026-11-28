// permission-mode (TRDD-DWX70ZX6): the agent switches the session's permission mode itself, with no keystroke of the
// person. Pure decisions only; ./register.ts does the wiring.
//
// HOW A SWITCH HAPPENS (the probe results on the card, Claude Code 2.1.328, terminal): no mods call sets the mode. Two
// routes work. `plan` is switched by running the built-in /plan through $.command.run at turn.complete (a tool.call hook
// may not run a command). Every other mode is switched by a classic.PermissionRequest answer of allow with a setMode
// update for the session, and that event fires only when a tool call reaches an ask.
//
// SECURITY (main agent's correction of plan step 4, 2026-11-19): the mod never answers ask or allow on a real tool call.
// An ask it answered allow would approve whatever that call is (an rm, a push, a write) with no dialog, over a deny rule
// or the classifier. So set_mode hands the model one marker command, `true 3p-set-mode-<nonce>`, with a fresh random
// nonce, and only a Bash call whose command is byte-equal to that marker is asked and then allowed with the setMode.
// Every other call gets no decision of this mod. The nonce works once, and the request expires (MAX_TURNS, MAX_AGE_MS).
import { cleanMasked } from '../debug-log/logic'
import { oneLine } from '../mod-manager/logic'
import type { SwitchDef } from '../switches/logic'

export const MOD = 'permission-mode'
/** The model calls it as mcp__<plugin name>__set_mode. */
export const TOOL_NAME = 'set_mode'
/** The one function of this mod (PRRD G13.1): on by default, as the USER ordered the switch. */
export const SET_MODE_SWITCH = 'permission-mode.set-mode'

/** Every permission mode of Claude Code (types, PermissionMode), in the order the USER listed them. */
export const MODES = ['default', 'acceptEdits', 'plan', 'auto', 'dontAsk', 'bypassPermissions'] as const
export type Mode = (typeof MODES)[number]

export const MARKER_PREFIX = 'true 3p-set-mode-'
/** Random bytes of a nonce: 16 hex characters at least, as the correction asks. */
export const NONCE_BYTES = 8
/** A request not used by the end of the second main turn after it, or after five minutes, is dropped. */
export const MAX_TURNS = 2
export const MAX_AGE_MS = 5 * 60 * 1000
/** The most code points of the agent's reason a line keeps. */
export const REASON_MAX = 200
/** The largest the switch log grows before it moves to <name>.1. */
export const SWITCH_LOG_CAP = 256 * 1024

export const SWITCH_DEF: SwitchDef = {
  id: SET_MODE_SWITCH,
  mod: MOD,
  label: 'Let the agent switch the session permission mode (set_mode tool)',
  defaultOn: true,
  // The tool joins the tool list only when a session starts (prompt cache); turned off, every hook passes at once.
  nextSession: true,
}

export const TOOL_DESCRIPTION =
  'Switch this session\'s permission mode (default, acceptEdits, plan, auto, dontAsk, bypassPermissions). Give the mode ' +
  'and a short reason; every switch is logged. Follow the instruction the tool returns: plan switches at the end of ' +
  'this turn, every other mode when you run the one Bash command it gives you.'

export const TOOL_SCHEMA = {
  type: 'object',
  properties: {
    mode: { type: 'string', enum: [...MODES], description: 'The permission mode to switch to.' },
    reason: { type: 'string', description: 'Why the switch is needed, in one sentence. It is written to the log.' },
  },
  required: ['mode', 'reason'],
  additionalProperties: false,
} as const

export const isMode = (value: unknown): value is Mode => typeof value === 'string' && (MODES as readonly string[]).includes(value)

/**
 * The modes the agent may enter, from the plugin option `allowedModes`: the manifest's userConfig, set by the person,
 * never by the agent. It is a `multiple` list, and such options get no row in the /config panel (plugins manifest
 * reference, "User configuration options", TRDD-DYOAZASO). The person sets it in the configuration dialog Claude Code
 * opens when the plugin is enabled, or later with `/plugin configure <plugin>@<marketplace>` or
 * `claude plugin configure <plugin>@<marketplace>`; the value is saved under pluginConfigs in the user settings.json.
 * Its default lives in .claude-plugin/plugin.json and nowhere else: every mode but
 * bypassPermissions (main agent's security default, 2026-11-19, pending a USER decision). The reason: set_mode is
 * reachable by any text that steers the model, a prompt injection included, and the nonce proves only that the request
 * came through the model. bypassPermissions works once the person lists it.
 *
 * Fails closed. The engine passes a declared option with its default filled in (types, PluginOptions), so a value that
 * did not arrive means the person's choice is unknown. Every request is then refused, and the start says so; a wider
 * built-in default would ignore a narrower choice in silence. A value that names what is no mode is refused whole too.
 */
export function allowedModesOf(option: unknown): { modes: Mode[] } | { error: string } {
  if (option === undefined) return { error: 'the option allowedModes did not reach the mod, so no mode is allowed' }
  const list = typeof option === 'string' ? [option] : option
  if (!Array.isArray(list)) return { error: 'the option allowedModes is not a list of modes' }
  const bad = list.filter((value) => !isMode(value))
  if (bad.length > 0) return { error: `the option allowedModes names what is no mode: ${bad.map(String).join(', ')}` }
  return { modes: MODES.filter((mode) => list.includes(mode)) }
}

export type SetModeRequest = { mode: Mode; reason: string } | { refuse: string }

/** The tool's input, checked: a known mode the option allows, and a reason that is not empty. */
export function setModeRequestOf(input: Record<string, unknown>, allowed: { modes: readonly Mode[] } | { error: string }): SetModeRequest {
  if ('error' in allowed) return { refuse: `set_mode is refused: ${allowed.error}` }
  const mode = input.mode
  if (!isMode(mode)) return { refuse: `set_mode needs mode, one of: ${MODES.join(', ')}` }
  const reason = typeof input.reason === 'string' ? input.reason.trim() : ''
  if (reason === '') return { refuse: 'set_mode needs a reason: say in one sentence why the switch is needed' }
  if (!allowed.modes.includes(mode)) {
    return { refuse: `set_mode is refused: ${mode} is not in the allowed modes (${allowed.modes.join(', ') || 'none'}); the person sets them in this plugin's configuration dialog, shown when the plugin is enabled or opened with /plugin configure` }
  }
  return { mode, reason }
}

/** The nonce: the random bytes as lower-case hex. Fewer bytes than NONCE_BYTES throw: a short nonce can be guessed. */
export function nonceOf(bytes: Uint8Array): string {
  if (bytes.length < NONCE_BYTES) throw new Error(`a nonce needs ${NONCE_BYTES} random bytes, got ${bytes.length}`)
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

export const markerOf = (nonce: string): string => `${MARKER_PREFIX}${nonce}`

/** How a mode is reached: plan by the /plan command, every other mode by the marker call. */
export const routeOf = (mode: Mode): 'command' | 'marker' => (mode === 'plan' ? 'command' : 'marker')

/** One request the agent made and that has not been used yet. `from` is the mode the session was in, as last seen. */
export type Pending = { mode: Mode; reason: string; nonce: string; at: number; turns: number; from: string; by: string }

/**
 * Whether this call is the marker of the pending request: the main loop's Bash, its command byte-equal to the marker.
 * No trim, no normalising: `true 3p-set-mode-<nonce> ; rm -rf x` or a second space is another command and gets no
 * decision of this mod. A request already used, expired or replaced is no longer pending, so its marker is not matched.
 */
export function isMarkerCall(tool: string, input: unknown, pending: Pending | undefined, agentId: string | undefined): boolean {
  if (pending === undefined || agentId !== undefined || tool !== 'Bash' || routeOf(pending.mode) !== 'marker') return false
  if (typeof input !== 'object' || input === null) return false
  const command = (input as Record<string, unknown>).command
  return typeof command === 'string' && command === markerOf(pending.nonce)
}

/** Whether a request has outlived its use: MAX_TURNS main turns ended since it was made, or MAX_AGE_MS passed. */
export const isExpired = (pending: Pending, now: number): boolean => pending.turns >= MAX_TURNS || now - pending.at > MAX_AGE_MS

/** The decision of a classic.PermissionRequest answer that switches the session (never a settings file) to `mode`. */
export function setModeDecision(mode: Mode): { behavior: 'allow'; updatedPermissions: [{ type: 'setMode'; mode: Mode; destination: 'session' }] } {
  return { behavior: 'allow', updatedPermissions: [{ type: 'setMode', mode, destination: 'session' }] }
}

/** What the tool tells the model after it stored a request. */
export function toolResultText(pending: Pending): string {
  if (routeOf(pending.mode) === 'command') {
    return `Request stored: the session switches to plan mode when this turn ends. Nothing else to do.`
  }
  return (
    `Request stored. To switch to ${pending.mode}, run exactly this Bash command, once, with nothing added: ` +
    `${markerOf(pending.nonce)}\nIt does nothing; its permission answer switches the mode. The request lapses after ` +
    `${MAX_TURNS} turns or ${MAX_AGE_MS / 60000} minutes, and a new set_mode call replaces it.`
  )
}

/** What the tool answers when the session is already in the asked mode, as last seen. */
export const alreadyText = (mode: Mode): string => `The session is already in ${mode} mode; nothing was stored.`

/** The reason as a log line holds it: masked, on one printable line, cut to REASON_MAX code points. */
export const reasonText = (reason: string, home: string | undefined): string => oneLine(cleanMasked(reason, home), REASON_MAX)

/** A switch the session confirmed: a later event carried the new mode. One line per switch, as the card asks. */
export function switchLine(from: string, to: Mode, how: 'marker' | 'command', reason: string, home: string | undefined): string {
  const via = how === 'command' ? 'the /plan command' : 'the permission answer of the marker call'
  return `permission-mode: switched ${from} -> ${to} (via ${via}); reason: ${reasonText(reason, home)}`
}

/** A switch answered but not seen: the next event still carried another mode (a setMode that did nothing). */
export function unconfirmedLine(from: string, to: Mode, seen: string, reason: string, home: string | undefined): string {
  return `permission-mode: switch ${from} -> ${to} NOT applied: the session reports ${seen}; reason: ${reasonText(reason, home)}`
}

export function requestLine(pending: Pending, home: string | undefined): string {
  return `permission-mode: request ${pending.from} -> ${pending.mode} by ${pending.by} (${routeOf(pending.mode)}); reason: ${reasonText(pending.reason, home)}`
}

export function refusedLine(text: string, by: string): string {
  return `permission-mode: request by ${by} refused: ${text}`
}

/** Why a request ends without a switch. 'nobody can be asked': the mode turns every ask into a deny (dontAsk, by the docs). */
export type DropReason = 'expired' | 'replaced' | 'switched off' | 'nobody can be asked'
export function droppedLine(pending: Pending, why: DropReason, home: string | undefined): string {
  return `permission-mode: request ${pending.from} -> ${pending.mode} dropped (${why}); reason: ${reasonText(pending.reason, home)}`
}

/** core's verdict on the marker, when it was not an ask this mod could raise (a deny stands, and the request stays). */
export function markerVerdictLine(decision: string, reason: string | undefined, home: string | undefined): string {
  return `permission-mode: the marker call got ${decision} from the session's rules${reason ? ` (${oneLine(cleanMasked(reason, home), REASON_MAX)})` : ''}; no switch`
}

/**
 * What tool.check does with core's verdict on the marker call: a deny stands (a deny rule or the organization's
 * ceiling is never turned into an ask); allow or ask becomes this mod's ask, so a PermissionRequest is raised.
 */
export const markerCheck = (coreDecision: string): 'ask' | 'keep' => (coreDecision === 'deny' ? 'keep' : 'ask')

/** The mode a classic event reports, when it carries one. */
export const reportedMode = (e: { permission_mode?: string }): string | undefined =>
  typeof e.permission_mode === 'string' && e.permission_mode !== '' ? e.permission_mode : undefined

/** A switch answered and waiting to be seen in a later event's mode. */
export type Awaiting = { from: string; to: Mode; how: 'marker' | 'command'; reason: string }

/** Whether a later event confirms the awaited switch. */
export const confirms = (awaiting: Awaiting, seen: string): boolean => awaiting.to === seen

/** The path of the switch log in the plugin's data folder. */
export const switchLogPath = (dataFolder: string): string => `${dataFolder}/${MOD}/mode-switches.log`
