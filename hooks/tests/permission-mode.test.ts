// Kit tests of the permission-mode wiring (hooks/permission-mode/register.ts; card TRDD-WLKSICXR, mod TRDD-DWX70ZX6):
// the set_mode tool, the tool.check gate on the marker call, the classic.PermissionRequest answer, the turn.complete
// hook and the switch log line, through the plugin as it loads (hooks/index.ts hands the mod the manifest's
// allowedModes). The pure rules are tested in permission-mode-logic.test.ts. Every expected text is written out, never
// built from a constant of the module, so a changed text or a changed manifest default turns these red.
//
// What the kit does here, measured on Claude Code 2.1.332 with probe tests before this file was written:
// - $.tool.call on Bash raises tool.check with no approver (the kit runs it as for a background subagent), so that route
//   reaches only the gate's 'nobody can be asked' drop. The ask branch is reached by a $.tool.check query that carries
//   approver: 'person', which ToolCheckArgs does not declare but the kit passes on (askAbout below).
// - The mod's module state (its pending requests, the last mode seen) starts empty in each test.
// - The switch log is written after the hook returns, so a test settles the clock until the file holds its lines.
import { describe, expect, test } from 'claude-code/testing'

import { SLOW } from './slow'
import { HOME, PLUGIN, agentSets, start, world, type World } from './switch-world'

const SET_MODE = `mcp__${PLUGIN}__set_mode`
const SWITCH = 'permission-mode.set-mode'
// The kit runs the plugin from a folder of its own, so its data folder is <name>-inline (as in debug-log.test.ts).
const DATA = `${HOME}/.claude/plugins/data/${PLUGIN}-inline`
const LOG = `${DATA}/permission-mode/mode-switches.log`
// The whole text the tool answers for a marker mode: group 1 the mode, group 2 the marker command.
const MARKER =
  /^Request stored\. To switch to (\w+), run exactly this Bash command, once, with nothing added: (true 3p-set-mode-[0-9a-f]{16})\nIt does nothing; its permission answer switches the mode\. The request lapses after 2 turns or 5 minutes, and a new set_mode call replaces it\.$/
// What stands for the engine's own permission dialog beneath the plugins: a request this mod passes on reaches it as is.
const DIALOG = { decision: { behavior: 'deny' as const, message: 'the dialog beneath the plugins' } }
const ALLOW = (mode: string) => ({ decision: { behavior: 'allow', updatedPermissions: [{ type: 'setMode', mode, destination: 'session' }] } })
const ASK = (mode: string) => ({ decision: 'ask', reason: `permission-mode: switch the session to ${mode}`, plugin: PLUGIN })
const REFUSED_TAIL = "; the person sets them in this plugin's configuration dialog, shown when the plugin is enabled or opened with /plugin configure"

type Verdict = { decision: 'allow' | 'ask' | 'deny'; reason?: string }
type ModeWorld = World & { core: Verdict; commands: string[]; bash: string[] }

/** The switch world, and beneath the plugins what Claude Code itself answers for the events this mod hooks or raises. */
function modeWorld(on: any): ModeWorld {
  const w: ModeWorld = Object.assign(world(on), { core: { decision: 'allow', reason: 'allowed by the session rules' } as Verdict, commands: [] as string[], bash: [] as string[] })
  on('process.hookEnv', () => ({ value: { CLAUDE_PLUGIN_DATA: DATA } }))
  // Core's verdict on every Bash call and query; a test sets w.core to change it.
  on('tool.check', () => w.core)
  on('tool.call', { tool: 'Bash' }, ($: any, e: any) => {
    w.bash.push(e.command)
    return { result: { stdout: '', stderr: '', interrupted: false } }
  })
  on('classic.PermissionRequest', () => DIALOG)
  on('classic.PostToolUse', () => ({}))
  on('classic.UserPromptSubmit', () => ({}))
  on('turn.complete', ($: any, e: any) => ({ text: e.answer }))
  on('command.run', ($: any, e: any) => {
    w.commands.push(e.command)
    return {}
  })
  return w
}

const request = ($: any, mode: string, reason: string, agentId?: string) =>
  $.tool.call({ tool: SET_MODE, mode, reason, ...(agentId === undefined ? {} : { agentId }) } as any)

/** A request the tool stored for a marker mode: its whole answer checked, the marker command returned. */
async function stored($: any, mode: string, reason: string): Promise<string> {
  const found = MARKER.exec(String((await request($, mode, reason)).result))
  expect(found?.[1]).toBe(mode)
  return found?.[2] ?? ''
}

/** A query of the gate where a person can be asked: approver is not in ToolCheckArgs, and the kit passes it on (2.1.332). */
const askAbout = ($: any, command: string) => $.tool.check({ tool: 'Bash', input: { command }, approver: 'person' } as any)
const permissionRequest = ($: any, tool: string, command: string, more: Record<string, unknown> = {}) =>
  $.classic.PermissionRequest({ tool_name: tool, tool_input: { command }, permission_mode: 'default', ...more } as any)
/** A main-loop event that reports the session's mode, or a subagent's that reports its own loop's. */
const reports = ($: any, mode: string, agent?: string) =>
  $.classic.PostToolUse({ tool_name: 'Read', tool_input: { file_path: '/work/a' }, tool_response: {}, tool_use_id: 'tu-1', permission_mode: mode, ...(agent === undefined ? {} : { agent_id: agent }) } as any)
const endTurn = ($: any, agentId?: string) =>
  $.turn.complete({ answer: 'done', durationMs: 1, isAborted: false, turnId: 'turn-1', reason: 'answer', ...(agentId === undefined ? {} : { agentId }) } as any)
/** This mod's transcript lines, without the other mods' (plugin-setup logs once the clock is settled). */
const ours = (w: World): string[] => w.logs.filter((line) => line.startsWith('permission-mode:'))

const AT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z /
/** The switch log's lines once it holds `count`, each without its time; a line with no time fails the test. */
async function switchLog(w: World, count: number): Promise<string[]> {
  const read = (): string[] => (w.files.get(LOG) ?? '').split('\n').filter((line) => line !== '')
  for (let look = 0; look < 2000 && read().length < count; look++) await w.clock.advance(0)
  const lines = read()
  for (const line of lines) expect(AT.test(line)).toBe(true)
  return lines.map((line) => line.replace(AT, ''))
}

describe('set_mode, the tool.call hook', () => {
  test('a mode the manifest default allows is stored: the tool gives the marker, and the request is logged', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await stored($, 'acceptEdits', 'edit the files')
    const line = 'permission-mode: request unknown -> acceptEdits by the main agent (marker); reason: edit the files'
    expect(ours(w)).toEqual([line])
    expect(await switchLog(w, 1)).toEqual([`permission-mode ${line}`])
  })

  test('bypassPermissions, which the manifest default leaves out, is refused and nothing is stored', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const refusal = `set_mode is refused: bypassPermissions is not in the allowed modes (default, acceptEdits, plan, auto, dontAsk)${REFUSED_TAIL}`
    expect((await request($, 'bypassPermissions', 'go fast')).deny).toBe(refusal)
    expect(ours(w)).toEqual([`permission-mode: request by the main agent refused: ${refusal}`])
    // Nothing pends: a turn end runs no command and logs nothing more.
    await endTurn($)
    expect(w.commands).toEqual([])
    expect(ours(w)).toHaveLength(1)
  })

  test('the allowedModes the person set stand in place of the default', { ...SLOW, options: { allowedModes: ['plan', 'bypassPermissions'] } }, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const refusal = `set_mode is refused: acceptEdits is not in the allowed modes (plan, bypassPermissions)${REFUSED_TAIL}`
    expect((await request($, 'acceptEdits', 'edit the files')).deny).toBe(refusal)
    await stored($, 'bypassPermissions', 'run the whole plan')
    expect(ours(w)).toEqual([
      `permission-mode: request by the main agent refused: ${refusal}`,
      'permission-mode: request unknown -> bypassPermissions by the main agent (marker); reason: run the whole plan',
    ])
  })

  test('a call from a subagent, and any call while the switch is off, is refused', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    expect((await request($, 'acceptEdits', 'edit the files', 'agent-7')).deny).toBe('set_mode switches the session, so only the main agent may call it')
    expect(ours(w)).toEqual(['permission-mode: request by agent-7 refused: set_mode switches the session, so only the main agent may call it'])
    await agentSets($, SWITCH, false)
    expect((await request($, 'acceptEdits', 'edit the files')).deny).toBe('set_mode is switched off (/pillars-switches, mod permission-mode)')
    expect(ours(w)).toHaveLength(1)
  })

  test('a mode the session already reports is not stored', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await reports($, 'acceptEdits')
    expect((await request($, 'acceptEdits', 'edit the files')).result).toBe('The session is already in acceptEdits mode; nothing was stored.')
    expect(ours(w)).toEqual([])
  })
})

describe('the tool.check gate', () => {
  test('only the exact marker of the pending request is asked; every other Bash call gets the core verdict unchanged', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    for (const command of ['ls', `${marker} && rm -rf build`, ` ${marker}`, marker.replace('true ', 'true  '), 'true 3p-set-mode-0123456789abcdef']) {
      expect(await askAbout($, command)).toEqual({ decision: 'allow', reason: 'allowed by the session rules' })
    }
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
    // An ask of the mode becomes this mod's ask too, so a PermissionRequest is raised for it.
    w.core = { decision: 'ask', reason: 'the mode asks' }
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
    expect(ours(w)).toHaveLength(1)
  })

  test('a deny of the session rules on the marker stands and is logged, and the request stays pending', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    w.core = { decision: 'deny', reason: 'denied by Bash(true:*)' }
    expect(await askAbout($, marker)).toEqual({ decision: 'deny', reason: 'denied by Bash(true:*)' })
    expect(ours(w).at(-1)).toBe("permission-mode: the marker call got deny from the session's rules (denied by Bash(true:*)); no switch")
    w.core = { decision: 'allow' }
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
  })

  test('where nobody can be asked, the marker call drops the request and the core verdict stands', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'auto', 'let the classifier decide')
    expect((await $.tool.call({ tool: 'Bash', command: marker } as any)).deny).toBeUndefined()
    expect(w.bash).toEqual([marker])
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> auto dropped (nobody can be asked); reason: let the classifier decide')
    expect(await askAbout($, marker)).toEqual(w.core)
  })

  test('the marker run by a subagent gets no decision and leaves the request pending', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'auto', 'let the classifier decide')
    expect((await $.tool.call({ tool: 'Bash', command: marker, agentId: 'agent-7' } as any)).deny).toBeUndefined()
    expect(w.bash).toEqual([marker])
    expect(ours(w)).toHaveLength(1)
    expect(await askAbout($, marker)).toEqual(ASK('auto'))
  })

  test('a second request replaces the first: the first marker gets the core verdict, the second is asked', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const first = await stored($, 'acceptEdits', 'edit the files')
    const second = await stored($, 'dontAsk', 'no prompts')
    expect(second).not.toBe(first)
    expect(ours(w)).toEqual([
      'permission-mode: request unknown -> acceptEdits by the main agent (marker); reason: edit the files',
      'permission-mode: request unknown -> acceptEdits dropped (replaced); reason: edit the files',
      'permission-mode: request unknown -> dontAsk by the main agent (marker); reason: no prompts',
    ])
    expect(await askAbout($, first)).toEqual(w.core)
    expect(await askAbout($, second)).toEqual(ASK('dontAsk'))
  })

  test('a request older than five minutes, or one whose switch went off, is dropped at its marker', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const old = await stored($, 'acceptEdits', 'edit the files')
    await w.clock.advance(300_001)
    expect(await askAbout($, old)).toEqual(w.core)
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> acceptEdits dropped (expired); reason: edit the files')
    const late = await stored($, 'acceptEdits', 'edit the files again')
    await agentSets($, SWITCH, false)
    expect(await askAbout($, late)).toEqual(w.core)
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> acceptEdits dropped (switched off); reason: edit the files again')
  })
})

describe('the classic.PermissionRequest answer', () => {
  test('the request of the marker is answered with a setMode of this session only, and only once', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    expect(await permissionRequest($, 'Bash', marker)).toEqual(ALLOW('acceptEdits'))
    // The nonce works once: the same request again reaches the dialog, and the gate no longer asks.
    expect(await permissionRequest($, 'Bash', marker)).toEqual(DIALOG)
    expect(await askAbout($, marker)).toEqual(w.core)
  })

  test('every other request reaches the dialog unchanged, and the pending request stays', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    expect(await permissionRequest($, 'Bash', 'rm -rf build')).toEqual(DIALOG)
    expect(await permissionRequest($, 'Bash', `${marker} ; rm -rf build`)).toEqual(DIALOG)
    expect(await permissionRequest($, 'Write', marker)).toEqual(DIALOG)
    expect(await permissionRequest($, 'Bash', marker, { agent_id: 'agent-7' })).toEqual(DIALOG)
    expect(ours(w)).toHaveLength(1)
    expect(await permissionRequest($, 'Bash', marker)).toEqual(ALLOW('acceptEdits'))
  })

  test('with the switch off, the request of the marker reaches the dialog and is dropped', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    await agentSets($, SWITCH, false)
    expect(await permissionRequest($, 'Bash', marker)).toEqual(DIALOG)
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> acceptEdits dropped (switched off); reason: edit the files')
    // Dropped, not held: switched on again, the same marker is answered by nobody but the dialog.
    await agentSets($, SWITCH, true)
    expect(await permissionRequest($, 'Bash', marker)).toEqual(DIALOG)
  })
})

describe('turn.complete', () => {
  test('plan: /plan runs when the turn ends, once, and the switch line waits for the session to report plan', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await reports($, 'default')
    expect((await request($, 'plan', 'plan first')).result).toBe('Request stored: the session switches to plan mode when this turn ends. Nothing else to do.')
    expect(w.commands).toEqual([])
    expect(await endTurn($)).toEqual({ text: 'done' })
    expect(w.commands).toEqual(['plan'])
    expect(ours(w)).toEqual(['permission-mode: request default -> plan by the main agent (command); reason: plan first'])
    await $.classic.UserPromptSubmit({ prompt: 'next', permission_mode: 'plan' })
    expect(ours(w).at(-1)).toBe('permission-mode: switched default -> plan (via the /plan command); reason: plan first')
    await endTurn($)
    expect(w.commands).toEqual(['plan'])
  })

  test('the turn end of a subagent runs nothing and counts nothing', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await request($, 'plan', 'plan first')
    await endTurn($, 'agent-7')
    expect(w.commands).toEqual([])
    await endTurn($)
    expect(w.commands).toEqual(['plan'])
    const marker = await stored($, 'acceptEdits', 'edit the files')
    for (let turn = 0; turn < 3; turn++) await endTurn($, 'agent-7')
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
  })

  test('a marker request outlives one main turn and lapses at the end of the second', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    const marker = await stored($, 'acceptEdits', 'edit the files')
    await endTurn($)
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
    await endTurn($)
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> acceptEdits dropped (expired); reason: edit the files')
    expect(await askAbout($, marker)).toEqual(w.core)
    expect(w.commands).toEqual([])
  })

  test('with the switch off, the turn end drops the request and runs no /plan', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await request($, 'plan', 'plan first')
    await agentSets($, SWITCH, false)
    await endTurn($)
    expect(w.commands).toEqual([])
    expect(ours(w).at(-1)).toBe('permission-mode: request unknown -> plan dropped (switched off); reason: plan first')
  })
})

describe('the switch log line', () => {
  test('a marker switch is written once a later main-loop event shows the new mode, to the transcript and the switch log, its reason masked', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await reports($, 'default')
    const marker = await stored($, 'acceptEdits', `edit ${HOME}/notes`)
    expect(await askAbout($, marker)).toEqual(ASK('acceptEdits'))
    expect(await permissionRequest($, 'Bash', marker)).toEqual(ALLOW('acceptEdits'))
    // Not yet seen: a subagent's event reports its own loop's mode, not the session's.
    await reports($, 'acceptEdits', 'agent-7')
    const requested = 'permission-mode: request default -> acceptEdits by the main agent (marker); reason: edit ~/notes'
    expect(ours(w)).toEqual([requested])
    await reports($, 'acceptEdits')
    const lines = [requested, 'permission-mode: switched default -> acceptEdits (via the permission answer of the marker call); reason: edit ~/notes']
    expect(ours(w)).toEqual(lines)
    // One line per switch: a later event that shows the same mode writes nothing more.
    await reports($, 'acceptEdits')
    expect(ours(w)).toEqual(lines)
    expect(await switchLog(w, 2)).toEqual(lines.map((line) => `permission-mode ${line}`))
    expect(w.files.get(LOG)).not.toContain(HOME)
  })

  test('a switch the session does not show is logged as NOT applied', SLOW, async ($, on) => {
    const w = modeWorld(on)
    await start($)
    await reports($, 'default')
    const marker = await stored($, 'dontAsk', 'no prompts')
    expect(await permissionRequest($, 'Bash', marker)).toEqual(ALLOW('dontAsk'))
    await $.classic.UserPromptSubmit({ prompt: 'next', permission_mode: 'default' })
    const line = 'permission-mode: switch default -> dontAsk NOT applied: the session reports default; reason: no prompts'
    expect(ours(w).at(-1)).toBe(line)
    expect((await switchLog(w, 2)).at(-1)).toBe(`permission-mode ${line}`)
  })
})
