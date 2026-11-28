// Unit tests of the permission-mode rules (hooks/permission-mode/logic.ts, TRDD-DWX70ZX6), no kit stubs and no mocks:
// every input is a real value of the kind the wiring passes. Every expected mode list, marker and text is written out,
// never built from a constant of the module, so a changed default turns these red.
//
// The security cases of the main agent's correction (2026-11-19) are here: isMarkerCall is the one decision both the
// tool.check hook and the classic.PermissionRequest hook take, so a call it rejects gets no decision of this mod.
import { describe, expect, test } from 'claude-code/testing'

import {
  allowedModesOf,
  confirms,
  droppedLine,
  isExpired,
  isMarkerCall,
  markerCheck,
  markerOf,
  nonceOf,
  reportedMode,
  requestLine,
  routeOf,
  setModeDecision,
  setModeRequestOf,
  switchLine,
  switchLogPath,
  toolResultText,
  unconfirmedLine,
  type Pending,
} from '../permission-mode/logic'

const NONCE = '0123456789abcdef'
const MARKER = 'true 3p-set-mode-0123456789abcdef'
const AT = 1_000_000

function pending(mode: Pending['mode'], over: Partial<Pending> = {}): Pending {
  return { mode, reason: 'run the edits of the plan', nonce: NONCE, at: AT, turns: 0, from: 'default', by: 'the main agent', ...over }
}

// The default of allowedModes as .claude-plugin/plugin.json declares it, written out: the engine fills it in (types,
// PluginOptions), so it is what registerPermissionMode receives when the person changed nothing.
const MANIFEST_DEFAULT = ['default', 'acceptEdits', 'plan', 'auto', 'dontAsk']

describe('allowedModesOf', () => {
  test('the manifest default: the five modes, bypassPermissions left out', () => {
    expect(allowedModesOf(MANIFEST_DEFAULT)).toEqual({ modes: ['default', 'acceptEdits', 'plan', 'auto', 'dontAsk'] })
  })
  test('a value that did not arrive fails closed: no mode, said why', () => {
    expect(allowedModesOf(undefined)).toEqual({ error: 'the option allowedModes did not reach the mod, so no mode is allowed' })
  })
  test('a list keeps the canonical order and only its modes', () => {
    expect(allowedModesOf(['plan', 'bypassPermissions', 'default'])).toEqual({ modes: ['default', 'plan', 'bypassPermissions'] })
  })
  test('one string is a list of one', () => {
    expect(allowedModesOf('auto')).toEqual({ modes: ['auto'] })
  })
  test('an unknown name refuses the whole option', () => {
    expect(allowedModesOf(['plan', 'yolo'])).toEqual({ error: 'the option allowedModes names what is no mode: yolo' })
  })
  test('a value that is no list is refused', () => {
    expect(allowedModesOf(3)).toEqual({ error: 'the option allowedModes is not a list of modes' })
  })
})

describe('setModeRequestOf', () => {
  test('bypassPermissions is refused under the default config', () => {
    expect(setModeRequestOf({ mode: 'bypassPermissions', reason: 'go fast' }, allowedModesOf(MANIFEST_DEFAULT))).toEqual({
      refuse: "set_mode is refused: bypassPermissions is not in the allowed modes (default, acceptEdits, plan, auto, dontAsk); the person sets them in this plugin's configuration dialog, shown when the plugin is enabled or opened with /plugin configure",
    })
  })
  test('bypassPermissions is accepted once the config lists it', () => {
    const all = allowedModesOf(['default', 'acceptEdits', 'plan', 'auto', 'dontAsk', 'bypassPermissions'])
    expect(setModeRequestOf({ mode: 'bypassPermissions', reason: 'go fast' }, all)).toEqual({ mode: 'bypassPermissions', reason: 'go fast' })
  })
  test('a mode and a reason pass, the reason trimmed', () => {
    expect(setModeRequestOf({ mode: 'acceptEdits', reason: '  edit the files  ' }, allowedModesOf(MANIFEST_DEFAULT))).toEqual({ mode: 'acceptEdits', reason: 'edit the files' })
  })
  test('an unknown mode is refused', () => {
    expect(setModeRequestOf({ mode: 'yolo', reason: 'x' }, allowedModesOf(MANIFEST_DEFAULT))).toEqual({
      refuse: 'set_mode needs mode, one of: default, acceptEdits, plan, auto, dontAsk, bypassPermissions',
    })
  })
  test('an empty reason is refused', () => {
    expect(setModeRequestOf({ mode: 'plan', reason: '   ' }, allowedModesOf(MANIFEST_DEFAULT))).toEqual({
      refuse: 'set_mode needs a reason: say in one sentence why the switch is needed',
    })
  })
  test('an option that did not arrive refuses every request, default included', () => {
    expect(setModeRequestOf({ mode: 'default', reason: 'x' }, allowedModesOf(undefined))).toEqual({
      refuse: 'set_mode is refused: the option allowedModes did not reach the mod, so no mode is allowed',
    })
  })
  test('a broken option refuses every request', () => {
    expect(setModeRequestOf({ mode: 'plan', reason: 'x' }, allowedModesOf(['nope']))).toEqual({
      refuse: 'set_mode is refused: the option allowedModes names what is no mode: nope',
    })
  })
})

describe('nonce and marker', () => {
  test('eight bytes give sixteen hex characters', () => {
    expect(nonceOf(new Uint8Array([0, 1, 0x23, 0x45, 0x67, 0x89, 0xab, 0xff]))).toBe('000123456789abff')
  })
  test('fewer than eight bytes throw', () => {
    expect(() => nonceOf(new Uint8Array(7))).toThrow('a nonce needs 8 random bytes, got 7')
  })
  test('the marker command', () => {
    expect(markerOf(NONCE)).toBe(MARKER)
  })
})

describe('isMarkerCall: only the exact marker of the pending request gets a decision', () => {
  test('the exact marker of the main loop matches', () => {
    expect(isMarkerCall('Bash', { command: MARKER }, pending('acceptEdits'), undefined)).toBe(true)
  })
  test('a non-marker Bash call while a request is pending gets no decision', () => {
    expect(isMarkerCall('Bash', { command: 'ls' }, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('Bash', { command: 'rm -rf build' }, pending('acceptEdits'), undefined)).toBe(false)
  })
  test('a wrong nonce gets no decision', () => {
    expect(isMarkerCall('Bash', { command: 'true 3p-set-mode-0123456789abcdee' }, pending('acceptEdits'), undefined)).toBe(false)
  })
  test('the marker with anything added, or spaced otherwise, gets no decision', () => {
    expect(isMarkerCall('Bash', { command: `${MARKER} && rm -rf x` }, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('Bash', { command: ` ${MARKER}` }, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('Bash', { command: 'true  3p-set-mode-0123456789abcdef' }, pending('acceptEdits'), undefined)).toBe(false)
  })
  test('the marker after use gets no decision: a used request is no longer pending', () => {
    expect(isMarkerCall('Bash', { command: MARKER }, undefined, undefined)).toBe(false)
  })
  test('the marker of a replaced request gets no decision', () => {
    expect(isMarkerCall('Bash', { command: MARKER }, pending('auto', { nonce: 'fedcba9876543210' }), undefined)).toBe(false)
  })
  test('a PermissionRequest for another tool gets no answer', () => {
    expect(isMarkerCall('Write', { command: MARKER, file_path: '/tmp/x' }, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('mcp__x__Bash', { command: MARKER }, pending('acceptEdits'), undefined)).toBe(false)
  })
  test("a subagent's marker call gets no decision", () => {
    expect(isMarkerCall('Bash', { command: MARKER }, pending('acceptEdits'), 'agent-7')).toBe(false)
  })
  test('a plan request has no marker', () => {
    expect(isMarkerCall('Bash', { command: MARKER }, pending('plan'), undefined)).toBe(false)
  })
  test('an input that is no object, or a command that is no string, gets no decision', () => {
    expect(isMarkerCall('Bash', MARKER, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('Bash', null, pending('acceptEdits'), undefined)).toBe(false)
    expect(isMarkerCall('Bash', { command: [MARKER] }, pending('acceptEdits'), undefined)).toBe(false)
  })
})

describe('expiry', () => {
  test('fresh: not expired', () => {
    expect(isExpired(pending('auto'), AT + 1000)).toBe(false)
  })
  test('one turn ended: not expired', () => {
    expect(isExpired(pending('auto', { turns: 1 }), AT + 1000)).toBe(false)
  })
  test('two turns ended: expired', () => {
    expect(isExpired(pending('auto', { turns: 2 }), AT + 1000)).toBe(true)
  })
  test('five minutes: not yet; one millisecond more: expired', () => {
    expect(isExpired(pending('auto'), AT + 300_000)).toBe(false)
    expect(isExpired(pending('auto'), AT + 300_001)).toBe(true)
  })
})

describe('routes and answers', () => {
  test('plan goes by the command, every other mode by the marker', () => {
    expect(routeOf('plan')).toBe('command')
    expect(routeOf('acceptEdits')).toBe('marker')
    expect(routeOf('default')).toBe('marker')
    expect(routeOf('bypassPermissions')).toBe('marker')
  })
  test('the answer allows and sets the mode of the session only', () => {
    expect(setModeDecision('auto')).toEqual({ behavior: 'allow', updatedPermissions: [{ type: 'setMode', mode: 'auto', destination: 'session' }] })
  })
  test("core's deny on the marker stands; allow and ask become this mod's ask", () => {
    expect(markerCheck('deny')).toBe('keep')
    expect(markerCheck('allow')).toBe('ask')
    expect(markerCheck('ask')).toBe('ask')
  })
  test('the tool text gives the exact marker', () => {
    expect(toolResultText(pending('dontAsk'))).toBe(
      'Request stored. To switch to dontAsk, run exactly this Bash command, once, with nothing added: ' +
        'true 3p-set-mode-0123456789abcdef\nIt does nothing; its permission answer switches the mode. The request lapses after ' +
        '2 turns or 5 minutes, and a new set_mode call replaces it.',
    )
  })
  test('the tool text of plan gives no marker', () => {
    expect(toolResultText(pending('plan'))).toBe('Request stored: the session switches to plan mode when this turn ends. Nothing else to do.')
  })
})

describe('log lines', () => {
  test('a confirmed switch names the old mode, the new mode and the reason', () => {
    expect(switchLine('default', 'acceptEdits', 'marker', 'run the edits', undefined)).toBe(
      'permission-mode: switched default -> acceptEdits (via the permission answer of the marker call); reason: run the edits',
    )
    expect(switchLine('acceptEdits', 'plan', 'command', 'plan first', undefined)).toBe(
      'permission-mode: switched acceptEdits -> plan (via the /plan command); reason: plan first',
    )
  })
  test('the reason is masked, put on one line and cut', () => {
    const line = switchLine('default', 'auto', 'marker', `read /home/tester/secret\nnext line ${'x'.repeat(300)}`, '/home/tester')
    expect(line.includes('/home/tester')).toBe(false)
    expect(line.includes('\n')).toBe(false)
    expect(line.endsWith('…')).toBe(true)
  })
  test('a switch not seen says so', () => {
    expect(unconfirmedLine('default', 'bypassPermissions', 'default', 'go', undefined)).toBe(
      'permission-mode: switch default -> bypassPermissions NOT applied: the session reports default; reason: go',
    )
  })
  test('a request and a drop', () => {
    expect(requestLine(pending('auto'), undefined)).toBe('permission-mode: request default -> auto by the main agent (marker); reason: run the edits of the plan')
    expect(droppedLine(pending('auto'), 'expired', undefined)).toBe('permission-mode: request default -> auto dropped (expired); reason: run the edits of the plan')
  })
  test('confirmation and the reported mode', () => {
    expect(confirms({ from: 'default', to: 'plan', how: 'command', reason: 'x' }, 'plan')).toBe(true)
    expect(confirms({ from: 'default', to: 'plan', how: 'command', reason: 'x' }, 'default')).toBe(false)
    expect(reportedMode({ permission_mode: 'auto' })).toBe('auto')
    expect(reportedMode({ permission_mode: '' })).toBe(undefined)
    expect(reportedMode({})).toBe(undefined)
  })
  test('the switch log lives in the plugin data folder', () => {
    expect(switchLogPath('/home/tester/.claude/plugins/data/p-inline')).toBe('/home/tester/.claude/plugins/data/p-inline/permission-mode/mode-switches.log')
  })
})
