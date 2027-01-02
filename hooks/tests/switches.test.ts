// Tests of the switch registry (TRDD-5IK59SQ2, PRRD G58.1): the pure rules, the switches tool, the /pillars-switches pane,
// and that a function switched off runs nothing, shown by the calls it makes, with the same act switched on as the
// control. The fixtures are the functions the requirements-drafts mod defines when the plugin loads.
import { describe, expect, test } from 'claude-code/testing'

import {
  NEXT_SESSION_NOTE,
  NOTICE_MAX,
  REVIEW_TOAST,
  type Listed,
  type NoticeGetter,
  type SectionItem,
  type Stored,
  type SwitchDef,
  addSwitchDefs,
  decideSet,
  envelopeOf,
  isSigned,
  modSection,
  noticeErrorLine,
  startFailedLine,
  noticeOf,
  parseStored,
  signatureOf,
  stableJson,
  stateOf,
  statusText,
  toolRequestOf,
  byOf,
} from '../switches/logic'
import { defineNotice, defineSwitches } from '../switches/register'
import { SLOW } from './slow'
import { HOME, PLUGIN, TOOL, agentSets, keyFor, run, signed, start, typed, world } from './switch-world'

const SURFACES = ['terminal', 'desktop'] as const
const WIDTHS = [40, 160] as const
const ROW = 'requirements-drafts.row-button'
const SAVE = 'requirements-drafts.save-command'
const PICK = 'requirements-drafts.picker'
const OFF_TOAST = (command: string): string => `/${command} is off. Turn it on in /pillars-switches, or with /requirements-drafts on.`

function row(surface: string, columns: number, requestId: string, text: string) {
  return {
    plugin: PLUGIN,
    surface,
    component: 'UserMessage' as const,
    requestId,
    viewport: { columns, rows: 30 },
    props: { text, origin: { kind: 'composer' }, isExpanded: true },
  } as any
}

function pane(surface: string, columns: number, requestId = 'pillars-switches') {
  return {
    plugin: PLUGIN,
    surface,
    component: 'Pane' as const,
    requestId,
    viewport: { columns, rows: 30 },
    props: { title: requestId, isFocused: true, bodyColumns: columns - 4, placement: 'inline', scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as any
}

const label = async (ui: any, key: string): Promise<string> => String((await ui.find({ key }))?.props.label)

// Pure rules, with definitions of their own: no registry, so a function off by default can be shown here.
const OFF_DEF: SwitchDef = { id: 'test-mod.off', mod: 'test-mod', label: 'off by default', defaultOn: false, legacyKey: 'old' }
const ON_DEF: SwitchDef = { id: 'test-mod.on', mod: 'test-mod', label: 'on by default', defaultOn: true, legacyKey: 'old' }

describe('switch rules', () => {
  test('a value signs the same whatever its key order, and a signature binds its key', SLOW, async () => {
    expect(stableJson({ b: 1, a: [true, { d: null, c: 'x' }], u: undefined })).toBe('{"a":[true,{"c":"x","d":null}],"b":1}')
    expect(await signatureOf('k', { a: 1, b: 2 }, 5)).toBe(await signatureOf('k', { b: 2, a: 1 }, 5))
    expect(await signatureOf('k', true, 5)).not.toBe(await signatureOf('other', true, 5))
    expect(await signatureOf('k', true, 5)).not.toBe(await signatureOf('k', true, 6))
    const envelope = await envelopeOf('k', true, 5)
    expect(await isSigned('k', parseStored(envelope))).toBe(true)
    expect(await isSigned('k', parseStored({ ...envelope, v: false }))).toBe(false)
    expect(await isSigned('other', parseStored(envelope))).toBe(false)
    // A time this plugin could not have written is no envelope: past 2^53 later writes could not be ordered after it.
    for (const at of [1e300, -1, 1.5, Number.MAX_SAFE_INTEGER + 2]) expect(parseStored({ ...envelope, at })).toEqual({ kind: 'garbled' })
    expect(byOf('composer')).toBe('person')
    expect(byOf('bridge')).toBe('person')
    expect(byOf('sdk')).toBe('person')
    expect(byOf('plugin')).toBe('agent')
    expect(byOf('task-notification')).toBe('agent')
  })

  test('what a switch reads as, by the source of its value', SLOW, async () => {
    const good = async (v: boolean): Promise<Stored> => parseStored(await envelopeOf('k', v, 7))
    const forged = (v: boolean): Stored => parseStored({ v, at: 7, sig: 'forged' })
    const table: Array<[string, SwitchDef, Stored, boolean, unknown, { on: boolean; from: string; review?: unknown }]> = [
      ['signed on of an off-by-default function', OFF_DEF, await good(true), true, undefined, { on: true, from: 'stored' }],
      ['signed off of an on-by-default function', ON_DEF, await good(false), true, undefined, { on: false, from: 'stored' }],
      ['unsigned on never turns on an off-by-default function', OFF_DEF, forged(true), false, undefined, { on: false, from: 'outside', review: { value: true, why: 'unsigned' } }],
      ['unsigned off holds, and waits for review', ON_DEF, forged(false), false, undefined, { on: false, from: 'outside', review: { value: false, why: 'unsigned' } }],
      ['unsigned on of an on-by-default function is the default, under review', ON_DEF, forged(true), false, undefined, { on: true, from: 'outside', review: { value: true, why: 'unsigned' } }],
      ['garbled is the default, under review', OFF_DEF, parseStored('yes'), false, undefined, { on: false, from: 'outside', review: { value: false, why: 'garbled' } }],
      ['an envelope without a boolean is garbled', ON_DEF, parseStored({ v: 'on', at: 7, sig: 'x' }), false, undefined, { on: true, from: 'outside', review: { value: true, why: 'garbled' } }],
      ['the old key false holds', ON_DEF, parseStored(undefined), false, false, { on: false, from: 'legacy' }],
      ['the old key true holds for an on-by-default function', ON_DEF, parseStored(undefined), false, true, { on: true, from: 'legacy' }],
      ['the old key true never turns on an off-by-default function', OFF_DEF, parseStored(undefined), false, true, { on: false, from: 'outside', review: { value: true, why: 'legacy' } }],
      ['any other old value is the default', OFF_DEF, parseStored(undefined), false, 'yes', { on: false, from: 'legacy' }],
      ['nothing stored is the default', OFF_DEF, parseStored(undefined), false, undefined, { on: false, from: 'default' }],
    ]
    for (const [name, def, stored, isGood, legacy, want] of table) {
      const state = stateOf(def, stored, isGood, legacy)
      expect({ name, on: state.on, from: state.from, review: state.review }).toEqual({ name, on: want.on, from: want.from, review: want.review })
    }
  })

  test('off always writes; on from a stale view loses to a later off; time never goes back', () => {
    const off = (at: number): Stored => ({ kind: 'envelope', v: false, at, sig: 's' })
    expect(decideSet(off(50), false, 10, 100, 'x')).toEqual({ at: 100 })
    expect(decideSet(off(50), true, 10, 100, 'x')).toEqual({ refuse: 'x was turned off after this pane was drawn, so it stays off. Press again to turn it on.' })
    expect(decideSet(off(50), true, 50, 100, 'x')).toEqual({ at: 100 })
    // A later on stored meanwhile is no reason to refuse an on.
    expect(decideSet({ kind: 'envelope', v: true, at: 50, sig: 's' }, true, 10, 100, 'x')).toEqual({ at: 100 })
    // The agent's tool reads and writes in one call: no view to be stale.
    expect(decideSet(off(50), true, undefined, 100, 'x')).toEqual({ at: 100 })
    expect(decideSet({ kind: 'missing' }, true, 0, 100, 'x')).toEqual({ at: 100 })
    expect(decideSet(off(500), false, undefined, 100, 'x')).toEqual({ at: 501 })
  })

  test('the tool input is checked, never trusted', () => {
    const ids = new Set([ROW])
    expect(toolRequestOf({}, ids)).toEqual({ list: undefined })
    expect(toolRequestOf({ switch: ROW }, ids)).toEqual({ list: ROW })
    expect(toolRequestOf({ switch: ROW, on: false }, ids)).toEqual({ set: ROW, on: false })
    expect(toolRequestOf({ switch: 'nope', on: true }, ids)).toEqual({ deny: 'There is no function "nope". Call switches with no input to list them.' })
    expect(toolRequestOf({ on: true }, ids)).toEqual({ deny: 'on needs a switch: name the function id to turn on or off.' })
    expect(toolRequestOf({ switch: 3 }, ids)).toEqual({ deny: 'switch must be a function id (a string). Call switches with no input to list them.' })
    expect(toolRequestOf({ switch: ROW, on: 'yes' }, ids)).toEqual({ deny: 'on must be true or false.' })
  })

  test('a mod cannot take another mod\'s id or store key', () => {
    const registry = new Map<string, SwitchDef>()
    addSwitchDefs(registry, [ON_DEF, OFF_DEF])
    // A reload defines the same functions again: no error.
    addSwitchDefs(registry, [ON_DEF])
    expect(() => addSwitchDefs(registry, [{ ...ON_DEF, mod: 'another-mod' }])).toThrow('the switch test-mod.on is already defined by test-mod')
    expect(() => addSwitchDefs(registry, [{ id: 'another-mod.x', mod: 'another-mod', label: 'x', defaultOn: true, key: 'switch.test-mod.off' }])).toThrow('the switch another-mod.x uses the store key of test-mod.off')
    expect(() => addSwitchDefs(registry, [{ id: 'another-mod.y', mod: 'another-mod', label: 'y', defaultOn: true, legacyKey: 'switch.test-mod.on' }])).toThrow('the switch another-mod.y and test-mod.on share a key one of them reads as an older release\'s')
    expect(() => addSwitchDefs(registry, [{ id: 'another-mod.z', mod: 'another-mod', label: 'z', defaultOn: true, key: 'old' }])).toThrow('the switch another-mod.z and test-mod.on share a key one of them reads as an older release\'s')
    expect([...registry.keys()]).toEqual(['test-mod.on', 'test-mod.off'])
  })
})

// TRDD-AXE8CUWR: a mod's notice line. The hooks module a test loads is not the instance a test file imports: a mod
// defined, and a pane and tool registered, from a test file are not the ones that answer (measured in the review of
// 72d3969: the loaded module answered the pane and the tool, and an inline test plugin may not call this plugin's
// functions). So a fake mod's notice is shown through the pure rules the pane and the tool use, with a getter map of the
// test's own, as addSwitchDefs is shown with a registry of its own.
describe('mod notices', () => {
  const unset = (def: SwitchDef): Listed => ({ def, state: stateOf(def, parseStored(undefined), false, undefined) })
  const rows = [unset(ON_DEF), unset(OFF_DEF)]
  const other = unset({ id: 'other-mod.x', mod: 'other-mod', label: 'x', defaultOn: true })
  const drawn = (items: SectionItem[]): string[] => items.map((item) => (item.kind === 'row' ? `row ${item.index} ${item.listed.def.id}` : `${item.kind} ${item.text}`))
  const only = (answer: string | undefined) => new Map<string, NoticeGetter>([['test-mod', () => answer]])
  const PAUSED = 'Paused: its standalone plugin is enabled.'

  test('a fake mod\'s notice is drawn under its heading and above its rows, and listed beside the mod; no getter, undefined or an empty answer draws and lists nothing', () => {
    const getters = only(PAUSED)
    const notice = noticeOf(getters, 'test-mod', 's1')
    expect(notice).toStrictEqual({ text: PAUSED })
    expect(drawn(modSection('test-mod', notice.text, rows, 200))).toEqual(['heading test-mod', `notice ${PAUSED}`, 'row 0 test-mod.on', 'row 1 test-mod.off'])
    const notices = new Map([['test-mod', notice.text], ['other-mod', noticeOf(getters, 'other-mod', 's1').text]])
    expect(statusText([...rows, other], notices)).toBe(
      [
        'Functions of the integrated mods (id, state, what it is):',
        `test-mod (notice: ${PAUSED}):`,
        '  test-mod.on  on  on by default',
        '  test-mod.off  off  off by default',
        'other-mod:',
        '  other-mod.x  on  x',
        'Switch one with {"switch": "<id>", "on": true} or false.',
      ].join('\n'),
    )
    for (const answer of [undefined, '']) {
      const none = noticeOf(only(answer), 'test-mod', 's1')
      expect(none).toStrictEqual({ text: undefined })
      expect(drawn(modSection('test-mod', none.text, rows, 200))).toEqual(['heading test-mod', 'row 0 test-mod.on', 'row 1 test-mod.off'])
      expect(statusText(rows, new Map([['test-mod', none.text]]))).toContain('\ntest-mod:\n  test-mod.on')
    }
  })

  test('noticeOf asks the getter at each call, with the session, so a changed answer is what the next drawing or listing reads', () => {
    let swallowed = 0
    const getters = new Map<string, NoticeGetter>([['test-mod', (session) => `${session}: ${swallowed} errors swallowed`]])
    expect(noticeOf(getters, 'test-mod', 's1').text).toBe('s1: 0 errors swallowed')
    swallowed = 3
    expect(noticeOf(getters, 'test-mod', 's1').text).toBe('s1: 3 errors swallowed')
    expect(noticeOf(getters, 'test-mod', 's2').text).toBe('s2: 3 errors swallowed')
  })

  test('a notice is one printable line of at most NOTICE_MAX characters: a line break cannot forge a row of the listing, and white space alone is no notice', () => {
    const forged = noticeOf(only('paused\n  test-mod.on  off  forged row\r\n'), 'test-mod', 's1').text
    expect(forged).toBe('paused test-mod.on off forged row')
    expect(statusText(rows, new Map([['test-mod', forged]])).split('\n')).toHaveLength(statusText(rows, new Map()).split('\n').length)
    expect(noticeOf(only('a\u0007b\u202ec\tend'), 'test-mod', 's1').text).toBe('a?b?c end')
    // C1 controls, U+0085 (next line) among them, and every direction mark (U+061C, U+200E, U+200F, U+202A to U+202E,
    // U+2066 to U+2069) are a '?' each: none can break the line or turn the text around (review of d783048).
    expect(noticeOf(only('a\u0085b\u0080c\u009fd'), 'test-mod', 's1').text).toBe('a?b?c?d')
    const marks = ['\u061c', '\u200e', '\u200f', '\u202a', '\u202b', '\u202c', '\u202d', '\u202e', '\u2066', '\u2067', '\u2068', '\u2069']
    expect(noticeOf(only(marks.map((mark, i) => `${i}${mark}`).join('')), 'test-mod', 's1').text).toBe(marks.map((_, i) => `${i}?`).join(''))
    expect(noticeOf(only(' \n\t '), 'test-mod', 's1')).toStrictEqual({ text: undefined })
    const long = noticeOf(only('x'.repeat(NOTICE_MAX + 50)), 'test-mod', 's1').text
    expect(long).toBe(`${'x'.repeat(NOTICE_MAX - 1)}…`)
    expect(noticeOf(only('y'.repeat(NOTICE_MAX)), 'test-mod', 's1').text).toBe('y'.repeat(NOTICE_MAX))
    // The cut counts code points: a character outside the BMP at the cut is kept whole, never split into a lone surrogate.
    const astral = noticeOf(only(`${'x'.repeat(NOTICE_MAX - 2)}\u{1F600}\u{1F600}\u{1F600}`), 'test-mod', 's1').text ?? ''
    expect(astral).toBe(`${'x'.repeat(NOTICE_MAX - 2)}\u{1F600}…`)
    expect(Array.from(astral)).toHaveLength(NOTICE_MAX)
    expect(noticeOf(only('\u{1F600}'.repeat(NOTICE_MAX)), 'test-mod', 's1').text).toBe('\u{1F600}'.repeat(NOTICE_MAX))
    // The pane fits the notice to its width, as it fits a row.
    expect(drawn(modSection('test-mod', 'z'.repeat(60), rows, 20))[1]).toBe(`notice ${'z'.repeat(19)}…`)
  })

  test('a getter that throws gives a plain notice that it failed, without the error text, and the mod\'s rows are still drawn and listed', () => {
    const error = new Error('the detection read failed: boom')
    const getters = new Map<string, NoticeGetter>([
      [
        'test-mod',
        () => {
          throw error
        },
      ],
    ])
    const notice = noticeOf(getters, 'test-mod', 's1')
    expect(notice).toStrictEqual({ text: 'The notice of test-mod could not be read.', error })
    expect(drawn(modSection('test-mod', notice.text, rows, 200))).toEqual(['heading test-mod', 'notice The notice of test-mod could not be read.', 'row 0 test-mod.on', 'row 1 test-mod.off'])
    const listing = statusText(rows, new Map([['test-mod', notice.text]]))
    expect(listing).toContain('test-mod (notice: The notice of test-mod could not be read.):\n  test-mod.on  on  on by default\n  test-mod.off  off')
    expect(listing).not.toContain('boom')
  })

  test('the debug line of a getter that threw is masked: no token, key or home path is left in it', () => {
    const github = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')
    const anthropic = ['sk-', 'ant-', 'api03-', 'AbCdEfGhIjKlMnOpQrStUvWx'].join('')
    const line = noticeErrorLine('test-mod', new Error(`read ${HOME}/.config/deck.json with ${github} and ${anthropic}`), HOME)
    expect(line.startsWith('mods-switches: the notice of test-mod could not be read: read ~/.config/deck.json with ')).toBe(true)
    for (const secret of [github, anthropic, HOME]) expect(line).not.toContain(secret)
    expect(noticeErrorLine('test-mod', 'not an Error', HOME)).toBe('mods-switches: the notice of test-mod could not be read: not an Error')
    // On one printable line (item 3 sweep, G1): a break and a tab are one space, a control a '?'.
    expect(noticeErrorLine('test-mod', new Error('first\n\tsecond \u001b[2K'), HOME)).toBe('mods-switches: the notice of test-mod could not be read: first second ?[2K')
  })

  test('a failure line of the start is masked and printable: no token, key or home path, and a control character is a ?', () => {
    const github = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')
    const line = startFailedLine('the settings could not be read', new Error(`at ${HOME}/x with ${github} \u001b[2K`), HOME)
    expect(line).toBe('mods-switches: the settings could not be read: at ~/x with [REDACTED:github-token] ?[2K')
    expect(startFailedLine('the home folder could not be read', 'refused', undefined)).toBe('mods-switches: the home folder could not be read: refused')
  })

  test('defineNotice refuses a mod that defines no switch, since its notice could be shown nowhere', () => {
    expect(() => defineNotice('no-such-mod', () => 'x')).toThrow('defineNotice: no switch of the mod no-such-mod is defined; call defineSwitches first')
    defineSwitches([{ id: 'notice-test-mod.x', mod: 'notice-test-mod', label: 'x', defaultOn: true }])
    expect(() => defineNotice('notice-test-mod', () => 'x')).not.toThrow()
  })

  test('a home folder that cannot be read at the start is said in the transcript, masked and printable, and the start still reads the switches and asks for their review', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(ROW)]: { v: false, at: 7, sig: 'forged' } })
    w.envRefused = 'the environment is not readable \u001b[2K at /Users/alice/x'
    await start($)
    const lines = w.logs.filter((text) => text.startsWith("mods-switches: the home folder could not be read, so a mod's notice error is masked without it: "))
    expect(lines).toHaveLength(1)
    expect(lines[0]).toContain('the environment is not readable ?[2K at /Users/<user>/x')
    expect(w.toasts).toContain(REVIEW_TOAST)
  })
})
describe('the switches tool', () => {
  test('is registered deferred at every start, and lists every function with its state', SLOW, async ($, on) => {
    world(on)
    for (const surface of SURFACES) {
      await start($, surface)
      const listed = String((await $.tool.call({ tool: TOOL } as any)).result)
      expect(listed).toContain('requirements-drafts:\n  requirements-drafts.row-button  on  Save button under each sent message\n')
      expect(listed).toContain(`  ${SAVE}  on  /requirements-drafts-save`)
      expect(listed).toContain(`  ${PICK}  on  /requirements-drafts-pick`)
      expect(listed).not.toContain('Waiting for the person')
      const one = String((await $.tool.call({ tool: TOOL, switch: SAVE } as any)).result)
      expect(one).toContain(`  ${SAVE}  on  /requirements-drafts-save`)
      expect(one).not.toContain(ROW)
    }
  })

  test('the agent switches a function off and on: a signed value, one toast per change, and it holds at once', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect((await agentSets($, SAVE, false)).result).toBe(`${SAVE} is now off.`)
    const stored = parseStored(w.store.get(keyFor(SAVE)))
    expect(stored).toMatchObject({ kind: 'envelope', v: false })
    expect(await isSigned(keyFor(SAVE), stored)).toBe(true)
    expect(w.toasts).toEqual(['The agent turned off requirements-drafts: /requirements-drafts-save.'])
    // Already off: no change, so no toast.
    await agentSets($, SAVE, false)
    expect(w.toasts.length).toBe(1)
    await typed($, 'a requirement')
    await run($, 'requirements-drafts-save')
    expect(w.writes).toEqual([])
    expect(w.toasts[1]).toBe(OFF_TOAST('requirements-drafts-save'))
    await agentSets($, SAVE, true)
    expect(w.toasts[2]).toBe('The agent turned on requirements-drafts: /requirements-drafts-save.')
    await run($, 'requirements-drafts-save')
    expect(w.writes.length).toBe(1)
  })

  // Owner ruling 1 of 2026-11-05 (item S dropped): Claude may turn any switch on, and a toast is the only notice the person
  // gets. Every function the switches tool lists is turned on by the agent here, the debug log, off by default, among them, so
  // a refusal or a missing toast for any one of them, or for a function a later mod adds, turns this red. An on over an on
  // changes nothing and is not toasted again.
  test('the agent may turn on every function the registry holds, each on is toasted once, and an on over an on is a no-op', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    const rows: Array<{ id: string; on: boolean; toast: string }> = []
    let mod = ''
    for (const line of String((await $.tool.call({ tool: TOOL } as any)).result).split('\n')) {
      const heading = /^(\S+?)(?: \(notice: .*\))?:$/.exec(line)
      if (heading !== null && heading[1] !== undefined) mod = heading[1]
      const row = /^ {2}(\S+) {2}(on|off) {2}(.*?)(?: \(a tool: on takes effect at the next session start\))?$/.exec(line)
      if (row !== null && row[1] !== undefined) rows.push({ id: row[1], on: row[2] === 'on', toast: `The agent turned on ${mod}: ${row[3] ?? ''}.` })
    }
    for (const id of [ROW, SAVE, PICK, 'requirements-drafts.debug-log']) expect(rows.map((row) => row.id)).toContain(id)
    for (const row of rows) {
      if (row.on) await agentSets($, row.id, false)
      w.toasts.length = 0
      const answer = await agentSets($, row.id, true)
      expect(answer.deny).toBeUndefined()
      expect(String(answer.result).startsWith(`${row.id} is now on.`)).toBe(true)
      await agentSets($, row.id, true)
      expect(w.toasts.filter((toast) => toast === row.toast)).toHaveLength(1)
    }
  })

  test('a bad input is refused and changes nothing', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect((await $.tool.call({ tool: TOOL, switch: 'nope', on: false } as any)).deny).toBe('There is no function "nope". Call switches with no input to list them.')
    expect([...w.store.keys()]).toEqual([])
  })
})

describe('the mod\'s own command', () => {
  test('a person on Remote Control or an SDK host is the person: no agent toast; a command run for the model is the agent', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    for (const kind of ['bridge', 'sdk', 'composer'] as const) {
      await $.command.run({ command: 'requirements-drafts', args: 'off', origin: { kind }, presentation: { isFullscreen: false, columns: 80 } })
      await $.command.run({ command: 'requirements-drafts', args: 'on', origin: { kind }, presentation: { isFullscreen: false, columns: 80 } })
    }
    expect(w.toasts).toEqual([])
    await $.command.run({ command: 'requirements-drafts', args: 'off', origin: { kind: 'plugin', name: PLUGIN }, presentation: { isFullscreen: false, columns: 80 } })
    expect(w.toasts).toEqual([
      'The agent turned off requirements-drafts: Save button under each sent message.',
      'The agent turned off requirements-drafts: /requirements-drafts-save.',
      'The agent turned off requirements-drafts: /requirements-drafts-pick.',
    ])
  })

  test('with no argument it turns every function on unless all are on', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    await agentSets($, SAVE, false)
    expect((await run($, 'requirements-drafts')).text).toBe('requirements-drafts is on.')
    for (const id of [ROW, SAVE, PICK]) expect(parseStored(w.store.get(keyFor(id)))).toMatchObject({ v: true })
    expect((await run($, 'requirements-drafts')).text).toBe('requirements-drafts is off.')
    for (const id of [ROW, SAVE, PICK]) expect(parseStored(w.store.get(keyFor(id)))).toMatchObject({ v: false })
  })

  test('an older release\'s key written again by an older session holds until every function has its own value', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    await agentSets($, SAVE, true)
    await agentSets($, PICK, true)
    // A 0.6.x session still running writes its one switch: the function with no value of its own follows it.
    w.store.set('enabled', false)
    expect(String((await $.tool.call({ tool: TOOL, switch: ROW } as any)).result)).toContain(`  ${ROW}  off  `)
    await agentSets($, ROW, true)
    expect(w.store.has('enabled')).toBe(false)
  })
})
describe('a function switched off runs nothing', () => {
  // Each act, then what it may call while its function is off: reading the switch, and a toast saying it is off.
  const cases = [
    {
      id: SAVE,
      act: async ($: any) => {
        await run($, 'requirements-drafts-save')
      },
      onCalls: ['fs.write'],
    },
    {
      id: PICK,
      act: async ($: any) => {
        await run($, 'requirements-drafts-pick')
      },
      onCalls: ['ui.open'],
    },
    {
      id: ROW,
      act: async ($: any) => {
        const ui = await $.ui.mount(row('terminal', 80, 'r1', 'a requirement'))
        const button = await ui.find({ key: 'rd-save-r1' })
        if (button !== undefined) await ui.press({ key: 'rd-save-r1' })
        await ui.unmount()
      },
      onCalls: ['fs.write'],
    },
  ]
  for (const { id, act, onCalls } of cases) {
    test(`${id}: off, only the switch is read; on, the same act does its work`, SLOW, async ($, on) => {
      const w = world(on)
      await start($)
      await typed($, 'a requirement')
      await agentSets($, id, false)
      w.calls = []
      await act($)
      expect(w.calls.filter((name) => name !== 'store.get' && name !== 'ui.toast')).toEqual([])
      expect(w.calls).toContain('store.get')
      // The control: switched on, the recorder sees the work, so the empty list above is not a blind recorder.
      await agentSets($, id, true)
      w.calls = []
      await act($)
      for (const name of onCalls) expect(w.calls).toContain(name)
    })
  }

  test('with the save command and the picker off, a sent message is not even recorded', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    await agentSets($, SAVE, false)
    await agentSets($, PICK, false)
    w.calls = []
    await typed($, 'typed while both are off')
    expect(w.calls.filter((name) => name !== 'store.get')).toEqual([])
    await agentSets($, SAVE, true)
    await run($, 'requirements-drafts-save')
    expect(w.writes).toEqual([])
    expect(w.toasts.at(-1)).toBe('No sent message to save yet in this conversation.')
  })

  test('a button drawn before its switch went off saves nothing when pressed', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    const ui = await $.ui.mount(row('terminal', 80, 'r2', 'a requirement'))
    expect(await ui.find({ key: 'rd-save-r2' })).toBeDefined()
    // Another session switches it off: the store changes, this drawing is not told.
    w.store.set(keyFor(ROW), await signed(ROW, false, 20_000))
    await ui.press({ key: 'rd-save-r2' })
    expect(w.writes).toEqual([])
    expect(w.toasts).toEqual(['The save button is off. Turn it on in /pillars-switches, or with /requirements-drafts on.'])
  })
})

describe('a choice in a picker opened before the picker went off', () => {
  test('saves nothing when pressed, and says the picker is off', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    await typed($, 'a requirement')
    await run($, 'requirements-drafts-pick')
    const ui = await $.ui.mount(pane('terminal', 80, 'requirements-drafts-pick'))
    // Another session switches it off: the store changes, the open picker is not told.
    w.store.set(keyFor(PICK), await signed(PICK, false, 20_000))
    await ui.press({ key: 'pick-0' })
    expect(w.writes).toEqual([])
    expect(w.toasts).toEqual([OFF_TOAST('requirements-drafts-pick')])
  })
})
describe('/pillars-switches', () => {
  test('opens the pane; any argument answers the usage line', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect((await run($, 'pillars-switches', 'later')).text).toBe('Usage: /pillars-switches')
    expect(w.opened).toEqual([])
    await run($, 'pillars-switches')
    expect(w.opened).toEqual(['pillars-switches'])
  })

  test('lists the mods and the picked mod\'s functions; a press switches one, signed, with no toast', SLOW, async ($, on) => {
    const w = world(on)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        w.store.clear()
        await start($, surface)
        const ui = await $.ui.mount(pane(surface, columns))
        expect(await label(ui, 'sw-mod-requirements-drafts')).toBe('• 1: requirements-drafts')
        expect(await label(ui, `sw-${ROW}`)).toMatch(/^a: ✓ on  Save button/)
        expect(await label(ui, `sw-${PICK}`)).toMatch(/^c: ✓ on  \/requirements-drafts-p/)
        expect((await label(ui, `sw-${ROW}`)).length).toBeLessThanOrEqual(columns - 8)
        await ui.press({ key: `sw-${PICK}` })
        expect(await label(ui, `sw-${PICK}`)).toMatch(/^c: ✗ off \/requirements-drafts-p/)
        expect(await isSigned(keyFor(PICK), parseStored(w.store.get(keyFor(PICK))))).toBe(true)
        expect(w.toasts).toEqual([])
        await ui.unmount()
      }
    }
  })

  test('no integrated mod defines a notice yet: each mod\'s heading is followed at once by its rows, then the notes, and the listing names each mod alone', SLOW, async ($, on) => {
    world(on)
    await start($)
    const ui = await $.ui.mount(pane('terminal', 160))
    const mods = (await ui.findAll({ type: 'Button' })).map((button) => button.key).filter((key): key is string => key !== undefined && key.startsWith('sw-mod-'))
    // Every integrated mod, in the order index.ts registers them: requirements-drafts, then requirements-converter
    // (TRDD-WYTB5TM5), then handoffs (TRDD-0AL0B4Z0), then permission-mode (TRDD-DWX70ZX6), then plugin-setup
    // (TRDD-P0F9IGRW), then design-guard (TRDD-SIADVR8L), then kanban-live (TRDD-RT5X9GDC).
    // A mod added to the registry turns this red until it is named here, and the loop below then holds for it too.
    expect(mods).toEqual(['sw-mod-requirements-drafts', 'sw-mod-requirements-converter', 'sw-mod-handoffs', 'sw-mod-permission-mode', 'sw-mod-plugin-setup', 'sw-mod-design-guard', 'sw-mod-kanban-live'])
    for (const key of mods) {
      await ui.press({ key })
      const mod = key.slice('sw-mod-'.length)
      // Every Text and Button in the order drawn (findAll lists the tree in document order).
      const items = (await ui.findAll({}))
        .filter((element) => element.type === 'Text' || element.type === 'Button')
        .map((element) => (element.type === 'Button' ? `button ${element.key}` : `text ${element.text}`))
      const heading = items.indexOf(`text ${mod}`)
      expect(heading).toBeGreaterThanOrEqual(0)
      const after = items.slice(heading + 1)
      const rows = after.findIndex((item) => !item.startsWith(`button sw-${mod}.`))
      expect(rows).toBeGreaterThan(0)
      expect(after.slice(rows).filter((item) => item !== `text ${NEXT_SESSION_NOTE}`)).toEqual(['text Esc closes'])
    }
    await ui.unmount()
    const listing = String((await $.tool.call({ tool: TOOL } as any)).result)
    expect(listing).not.toContain('(notice:')
    // Each mod is named alone on its line, with its switches under it.
    for (const key of mods) {
      const mod = key.slice('sw-mod-'.length)
      expect(listing).toContain(`\n${mod}:\n  ${mod}.`)
    }
  })
  test('a press on a view another session has since switched off does not turn it back on', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    const ui = await $.ui.mount(pane('terminal', 160))
    await ui.press({ key: `sw-${PICK}` })
    expect(await label(ui, `sw-${PICK}`)).toMatch(/✗ off/)
    // Another session turns it on and off again after this drawing: the store changes, this drawing is not told.
    await w.clock.advance(1_000)
    w.store.set(keyFor(PICK), await signed(PICK, false, w.clock.now()))
    await ui.press({ key: `sw-${PICK}` })
    expect(parseStored(w.store.get(keyFor(PICK)))).toMatchObject({ v: false, at: 11_000 })
    expect(w.toasts).toEqual(['/requirements-drafts-pick was turned off after this pane was drawn, so it stays off. Press again to turn it on.'])
    // The refusal drew the pane again, so a second press acts on what the store holds now.
    await ui.press({ key: `sw-${PICK}` })
    expect(parseStored(w.store.get(keyFor(PICK)))).toMatchObject({ v: true })
  })
})

describe('a value written outside the plugin', () => {
  test('an unsigned off holds; the start says so once, the pane asks, and Keep signs what was shown', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(ROW)]: { v: false, at: 50_000, sig: 'forged' } })
    await start($)
    expect(w.toasts).toEqual([REVIEW_TOAST])
    const rowUi = await $.ui.mount(row('terminal', 80, 'r3', 'a requirement'))
    expect(await rowUi.find({ key: 'rd-save-r3' })).toBeUndefined()
    const listed = String((await $.tool.call({ tool: TOOL } as any)).result)
    expect(listed).toContain(`Waiting for the person's review in /pillars-switches, not applied: ${ROW}.`)
    const ui = await $.ui.mount(pane('desktop', 160))
    expect(await ui.find({ type: 'Text', text: 'Set by an older release or outside the plugin, so not applied: requirements-drafts: Save button under each sent message (off). Keep them, or switch each one below.' })).toBeDefined()
    await ui.press({ key: 'sw-keep' })
    const kept = parseStored(w.store.get(keyFor(ROW)))
    // Keep writes after the time it was shown, even one ahead of this clock: the order of writes never goes back.
    expect(kept).toMatchObject({ v: false, at: 50_001 })
    expect(await isSigned(keyFor(ROW), kept)).toBe(true)
    expect(await ui.find({ key: 'sw-keep' })).toBeUndefined()
    expect(w.toasts).toEqual([REVIEW_TOAST])
  })

  test('Keep leaves a value that changed after the pane was drawn for the next look', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(PICK)]: 'garbled' })
    await start($)
    const ui = await $.ui.mount(pane('terminal', 160))
    expect(await ui.find({ key: 'sw-keep' })).toBeDefined()
    // Changed outside again, to an unsigned off, after the drawing that offered to keep the default.
    w.store.set(keyFor(PICK), { v: false, at: 9, sig: 'forged' })
    await ui.press({ key: 'sw-keep' })
    expect(w.store.get(keyFor(PICK))).toEqual({ v: false, at: 9, sig: 'forged' })
    expect(await ui.find({ type: 'Text', text: 'Set by an older release or outside the plugin, so not applied: requirements-drafts: /requirements-drafts-pick (off). Keep them, or switch each one below.' })).toBeDefined()
  })

  test('a garbled value is the default until kept, and Keep writes the default signed', SLOW, async ($, on) => {
    const w = world(on, { [keyFor(PICK)]: 'garbled' })
    await start($)
    await run($, 'requirements-drafts-pick')
    expect(w.opened).toEqual(['requirements-drafts-pick'])
    const ui = await $.ui.mount(pane('terminal', 160))
    await ui.press({ key: 'sw-keep' })
    const kept = parseStored(w.store.get(keyFor(PICK)))
    expect(kept).toMatchObject({ v: true })
    expect(await isSigned(keyFor(PICK), kept)).toBe(true)
  })
})
