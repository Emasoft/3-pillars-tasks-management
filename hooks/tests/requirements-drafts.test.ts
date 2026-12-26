// Wiring tests of the requirements-drafts mod through the kit: rows, commands, picker, redaction, refusals.
// Every row test draws on both surfaces at a narrow and a wide width with the same assertions.
import type { EngineInterface } from 'claude-code'
import { describe, expect, mock, test } from 'claude-code/testing'

import { MAX_TEXT_BYTES, draftId } from '../requirements-drafts/logic'
import { afterWrite } from '../requirements-drafts/register'
import { engineAnswers } from './engine-answers'
import { seedMasters } from './masters'
import { SLOW } from './slow'

const PLUGIN = '3-pillars-tasks-management'
const HOME = '/home/tester'
// The drafts folder of the default project of these tests: session root /work, repository /work (TRDD-4CMN5E0B).
const DIR = '/work/design/requirements-drafts'
// Where the mod saved drafts before step 2 of TRDD-4CMN5E0B. Nothing may be written, listed or read there now.
const OLD_DIR = `${HOME}/.claude/requirements-drafts`
// Every store key of the first-save notice starts with this (logic.ts firstSaveKey).
const FIRST_SAVE = 'requirements-drafts.first-save-told.'
// How the first-save notice starts; the drafts folder follows.
const NOTICE = 'requirements-drafts: first draft saved in this project, in '
const SURFACES = ['terminal', 'desktop'] as const
const WIDTHS = [40, 160] as const
// The store keys of the mod's three function switches (TRDD-5IK59SQ2).
const SWITCH_KEYS = ['switch.requirements-drafts.row-button', 'switch.requirements-drafts.save-command', 'switch.requirements-drafts.picker'] as const

type Write = { path: string; text: string }
type World = {
  writes: Write[]
  toasts: string[]
  logs: string[]
  store: Map<string, unknown>
  /** The names of the files in DIR. */
  files: string[]
  /** File name -> text, for $.fs.read of a file in DIR: every seeded file and every file the mod wrote there. */
  contents: Map<string, string>
  /** Full path -> text of every file outside DIR: one a test seeds (the old folder), or a draft of another project. */
  elsewhere: Map<string, string>
  /** Every path $.fs.exists, $.fs.list and $.fs.read were asked about, in order. */
  looked: string[]
  /** Run once, right after a listing was answered: a test plays another session that writes a file at that moment. */
  afterList: (() => void) | undefined
  closed: string[]
  /** What $.session.id() answers; a test switches it to play a second session in the same module. */
  session: string
  /** When set, $.fs.write rejects with this reason (a full disk, a folder it may not write). */
  writeError: string | undefined
  /** When set, $.session.id() rejects with this reason. */
  sessionError: string | undefined
  /** What $.env.get('HOME') answers. */
  home: string | undefined
  /** What $.session.root() answers. */
  root: string
  /** The root $.session.repo() answers, or null outside a repository. */
  repoRoot: string | null
  /** For $.fs.stat with resolve: a path spelling and the real path it lands on. */
  realPaths: Map<string, string>
  /** Paths $.fs.stat rejects as missing. */
  missing: Set<string>
  /** Paths $.fs.stat answers without a realPath. */
  nowhere: Set<string>
  /** Every path $.fs.stat was asked about, in order. */
  stats: string[]
  /** When set, $.fs.stat rejects every path, as when a hook refuses the call. */
  statRefused: boolean
  /** When set, $.store.get of a first-save key rejects with this reason; the switches' keys still read. */
  storeGetError: string | undefined
  /** When set, $.store.set of a first-save key rejects with this reason; the switches' keys are still written. */
  storeSetError: string | undefined
}

// Register every stub the mod's calls need; the kit wants them before the first call on $.
// A seeded name is a file in DIR. With no text of its own it holds a complete draft that names /work,
// the root the session.root stub answers.
function stubs(on: any, files: string[] = [], contents: Record<string, string> = {}): World {
  const world: World = { writes: [], toasts: [], logs: [], store: new Map(), files: [...files], contents: new Map(), elsewhere: new Map(), looked: [], afterList: undefined, closed: [], session: 'sess-1', writeError: undefined, sessionError: undefined, home: HOME, root: '/work', repoRoot: '/work', realPaths: new Map(), missing: new Set(), nowhere: new Set(), stats: [], statRefused: false, storeGetError: undefined, storeSetError: undefined }
  for (const name of files) world.contents.set(name, contents[name] ?? firstReleaseDraft(name.slice(0, -'.md'.length), '/work', 'a seeded draft'))
  mock.clock(on, { now: Date.UTC(2026, 9, 23, 16, 1, 9) })
  seedMasters(on, { read: (key) => (world.store.has(key) ? { value: world.store.get(key) } : undefined) })
  on('store.get', ($: any, e: any) => (world.storeGetError !== undefined && e.key.startsWith(FIRST_SAVE) ? { deny: world.storeGetError } : { value: world.store.get(e.key) }))
  on('store.set', ($: any, e: any) => {
    if (world.storeSetError !== undefined && e.key.startsWith(FIRST_SAVE)) return { deny: world.storeSetError }
    world.store.set(e.key, e.value)
    return { value: undefined }
  })
  on('env.get', ($: any, e: any) => ({ value: e.name === 'HOME' ? world.home : undefined }))
  // The switch registry drops the older release's key once each function holds its own (TRDD-5IK59SQ2).
  on('store.delete', ($: any, e: any) => {
    world.store.delete(e.key)
    return { value: undefined }
  })
  // The switches tool registers at every start, from the same hooks module.
  on('tool.register', ($: any, e: any) => ({ value: { tool: `mcp__${PLUGIN}__${e.name}` } }))
  // Files are answered by their exact path, and every path asked is recorded. A file in DIR is a name in world.files;
  // any other file is a full path in world.elsewhere. A folder exists when it holds a file, so the old folder, and
  // the drafts folder of a project with no draft yet, hold nothing unless a test seeds them.
  const nameInDir = (path: string): string | undefined => (path.startsWith(`${DIR}/`) ? path.slice(DIR.length + 1) : undefined)
  const parentOf = (path: string): string => path.slice(0, path.lastIndexOf('/'))
  on('fs.exists', ($: any, e: any) => {
    world.looked.push(e.path)
    const name = nameInDir(e.path)
    if (name !== undefined) return { value: world.files.includes(name) }
    if (e.path === DIR) return { value: world.files.length > 0 }
    return { value: [...world.elsewhere.keys()].some((file) => file === e.path || file.startsWith(`${e.path}/`)) }
  })
  on('fs.list', ($: any, e: any) => {
    world.looked.push(e.path)
    const names = e.path === DIR ? [...world.files] : [...world.elsewhere.keys()].filter((file) => parentOf(file) === e.path).map((file) => file.slice(e.path.length + 1))
    const after = world.afterList
    world.afterList = undefined
    after?.()
    return { value: names.map((name) => ({ name, kind: 'file', size: 1, mtimeMs: 1, isLink: false })) }
  })
  // Where a path lands: a spelling in realPaths lands on its target, any other path on itself. A path
  // in missing does not exist (stat rejects); one in nowhere stats but resolves to no realPath.
  on('fs.stat', ($: any, e: any) => {
    world.stats.push(e.path)
    if (world.statRefused) return { deny: 'a hook refused fs.stat' }
    if (world.missing.has(e.path)) return { deny: `ENOENT: no such file or directory, stat '${e.path}'` }
    const stat = { kind: 'dir', size: 0, mtimeMs: 0, isLink: world.realPaths.has(e.path) }
    if (!e.resolve || world.nowhere.has(e.path)) return { value: stat }
    return { value: { ...stat, realPath: world.realPaths.get(e.path) ?? e.path } }
  })
  // A draft file the mod reads to see whether it was written to its end; a file with no text cannot be read.
  on('fs.read', ($: any, e: any) => {
    world.looked.push(e.path)
    const name = nameInDir(e.path)
    const text = name === undefined ? world.elsewhere.get(e.path) : world.contents.get(name)
    return text === undefined ? { deny: `cannot read ${e.path}` } : { value: text }
  })
  on('fs.write', ($: any, e: any) => {
    // A throwing test hook is skipped by the kit; { deny } is how a call on $ is made to reject.
    if (world.writeError !== undefined) return { deny: world.writeError }
    world.writes.push({ path: e.path, text: e.text })
    const name = nameInDir(e.path)
    if (name === undefined) world.elsewhere.set(e.path, e.text)
    else {
      world.files.push(name)
      world.contents.set(name, e.text)
    }
    return { value: undefined }
  })
  on('session.repo', () => ({ value: world.repoRoot === null ? null : { root: world.repoRoot, remote: null, internal: false, name: null } }))
  on('session.root', () => ({ value: world.root }))
  on('session.id', () => (world.sessionError !== undefined ? { deny: world.sessionError } : { value: world.session }))
  on('ui.toast', ($: any, e: any) => {
    world.toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.log', ($: any, e: any) => {
    world.logs.push(e.text)
    return { value: undefined }
  })
  on('ui.open', () => ({ value: { isPlaced: true } }))
  // The mod-manager's start, in the same hooks module, lists the open panes (TRDD-R2QYIN8O, 2h): none are open here.
  on('ui.panes', () => ({ value: [] }))
  on('ui.close', ($: any, e: any) => {
    world.closed.push(e.id)
    return { value: undefined }
  })
  on('command.register', ($: any, e: any) => ({ value: { command: e.name } }))
  engineAnswers(on)
  return world
}

async function hash12(text: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 12)
}

/**
 * A draft as the mod's first release wrote it (renderDraft at 35383fb, its first commit). A literal,
 * not renderDraft: a change of the on-disk format must turn the old-draft test red.
 */
function firstReleaseDraft(id: string, projectRoot: string, text: string): string {
  return [
    '---',
    `id: "${id}"`,
    'created: "2026-10-01T09:00:00+0200"',
    `project-root: "${projectRoot}"`,
    `repo: "${projectRoot}"`,
    'session: "old-session"',
    'message-id: "old-message"',
    'via: "row"',
    'surface: "terminal"',
    '---',
    '',
    text,
    '',
    '<!-- requirements-drafts:end -->',
    '',
  ].join('\n')
}

async function start($: any) {
  await $.session.start({ surface: 'terminal', isInteractive: true, cwd: '/work' })
}

async function typed($: any, text: string) {
  await $.prompt.submit({ text, wait: false, origin: { kind: 'composer' } })
}

function command($: any, name: string, args = '') {
  return $.command.run({ command: name, args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })
}

function row(surface: 'terminal' | 'desktop', columns: number, requestId: string, text: string, kind = 'composer') {
  return {
    plugin: PLUGIN,
    surface,
    component: 'UserMessage' as const,
    requestId,
    viewport: { columns, rows: 30 },
    props: { text, origin: { kind }, isExpanded: true },
  } as any
}

function pane(surface: 'terminal' | 'desktop', columns: number) {
  return {
    plugin: PLUGIN,
    surface,
    component: 'Pane' as const,
    requestId: 'requirements-drafts-pick',
    viewport: { columns, rows: 30 },
    props: { title: 'Save a requirement draft', isFocused: true, bodyColumns: columns - 4, placement: 'inline', scroll: { offset: 0, bodyRows: 20 }, view: {} },
  } as any
}

/** One press of the save button under a sent message; answers whether the row then shows its saved mark. */
async function press($: any, id: string, text: string): Promise<boolean> {
  const ui = await $.ui.mount(row('terminal', 80, id, text))
  await ui.press({ key: `rd-save-${id}` })
  const saved = (await ui.find({ type: 'Text', text: /^✓ saved as requirement draft / })) !== undefined
  await ui.unmount()
  return saved
}

/**
 * The store key of the first-save notice of a project whose base folder lands on `realBase`: the prefix, then 16 hex
 * characters of the SHA-256 of that path. Built here, not with firstSaveKey: a change of the key's shape must turn
 * the notice tests red.
 */
async function firstSaveKeyOf(realBase: string): Promise<string> {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(realBase)))
  return FIRST_SAVE + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16)
}

/** The first-save notices the transcript got, in order. */
function notices(world: World): string[] {
  return world.logs.filter((line) => line.startsWith(NOTICE))
}

describe('row button under a sent message', () => {
  test('draws, saves the message with its frontmatter, then shows the saved mark', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    let n = 0
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        n += 1
        const id = `msg-${surface}-${columns}`
        const text = `requirement ${n}: the drafts list sorts newest first`
        const ui = await $.ui.mount(row(surface, columns, id, text))
        expect(await ui.find({ type: 'Text', text: 'engine row' })).toBeDefined()
        const button = await ui.find({ key: `rd-save-${id}` })
        // Bracketed, as every button in this mod: no plain prop, so the terminal draws
        // `[ + save as requirement draft ]`, which fits the narrowest width tested.
        expect(button?.props.label).toBe('+ save as requirement draft')
        expect(button?.props.plain).toBeUndefined()
        expect(`[ ${button?.props.label} ]`.length).toBeLessThanOrEqual(columns)
        await ui.press({ key: `rd-save-${id}` })
        const written = world.writes[n - 1]
        expect(written).toBeDefined()
        expect(written!.path.startsWith(`${DIR}/`)).toBe(true)
        expect(written!.path).toMatch(/\/\d{8}_\d{6}[+-]\d{4}-[0-9a-f]{12}\.md$/)
        expect(written!.text).toContain(`message-id: "${id}"`)
        expect(written!.text).toContain('via: "row"')
        expect(written!.text).toContain(`surface: "${surface}"`)
        // Both stay empty since step 2 of TRDD-4CMN5E0B: the file is pushed, and an absolute local path in it cannot be taken back.
        expect(written!.text).toContain('project-root: ""')
        expect(written!.text).toContain('repo: ""')
        expect(written!.text).toContain('session: "sess-1"')
        expect(written!.text).toContain(text)
        expect(written!.text.endsWith('<!-- requirements-drafts:end -->\n')).toBe(true)
        expect(await ui.find({ type: 'Text', text: /^✓ saved as requirement draft / })).toBeDefined()
        expect(await ui.find({ key: `rd-save-${id}` })).toBeUndefined()
        await ui.unmount()
      }
    }
    expect(world.writes.length).toBe(4)
    expect(world.toasts.filter((t) => t.startsWith('Saved requirement draft ')).length).toBe(4)
  })

  test('a message already on disk is found by its hash: no second file, "already saved" toast, saved mark', SLOW, async ($, on) => {
    const text = 'the same requirement twice'
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, '0')).join('')
    const existing = `20261001_090000+0200-${digest.slice(0, 12)}`
    const world = stubs(on, [`${existing}.md`])
    await start($)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const id = `again-${surface}-${columns}`
        const ui = await $.ui.mount(row(surface, columns, id, text))
        await ui.press({ key: `rd-save-${id}` })
        expect(await ui.find({ type: 'Text', text: `✓ saved as requirement draft ${existing}` })).toBeDefined()
        await ui.unmount()
      }
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(4).fill(`already saved as ${existing}`))
  })

  test('a draft the first release saved in this project is found: no second file on the row or the command', SLOW, async ($, on) => {
    const text = 'a requirement saved by the first release'
    const existing = `20261001_090000+0200-${await hash12(text)}`
    const world = stubs(on, [`${existing}.md`], { [`${existing}.md`]: firstReleaseDraft(existing, '/work', text) })
    await start($)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const id = `old-${surface}-${columns}`
        const ui = await $.ui.mount(row(surface, columns, id, text))
        await ui.press({ key: `rd-save-${id}` })
        expect(await ui.find({ type: 'Text', text: `✓ saved as requirement draft ${existing}` })).toBeDefined()
        await ui.unmount()
      }
    }
    await typed($, text)
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(5).fill(`already saved as ${existing}`))
  })

  test('a draft with this hash is already saved whatever project-root it names', SLOW, async ($, on) => {
    // The drafts folder is the project's own, so a complete draft in it is this project's draft: one written before
    // step 2 names an absolute path, here another project's, and a draft saved since names none.
    const text = 'one requirement in the drafts folder of this project'
    const existing = `20261001_090000+0200-${await hash12(text)}`
    const world = stubs(on, [`${existing}.md`], { [`${existing}.md`]: firstReleaseDraft(existing, '/elsewhere', text) })
    await start($)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const id = `named-${surface}-${columns}`
        const ui = await $.ui.mount(row(surface, columns, id, text))
        await ui.press({ key: `rd-save-${id}` })
        expect(await ui.find({ type: 'Text', text: `✓ saved as requirement draft ${existing}` })).toBeDefined()
        await ui.unmount()
      }
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(4).fill(`already saved as ${existing}`))
  })

  test('a failed read of a draft with this hash is a toast and no file, never a silent duplicate', SLOW, async ($, on) => {
    const text = 'a requirement whose old draft cannot be read'
    const unreadable = `20261001_090000+0200-${await hash12(text)}.md`
    const world = stubs(on, [unreadable])
    world.contents.delete(unreadable)
    await start($)
    const ui = await $.ui.mount(row('terminal', 80, 'unreadable', text))
    await ui.press({ key: 'rd-save-unreadable' })
    expect(world.writes.length).toBe(0)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Not saved: ')).toBe(true)
    expect(await ui.find({ key: 'rd-save-unreadable' })).toBeDefined()
    await ui.unmount()
  })
  test('an incomplete file with the very name of the new draft is not replaced', SLOW, async ($, on) => {
    const text = 'a requirement whose draft was cut off in this very second'
    const now = Date.UTC(2026, 9, 23, 16, 1, 9)
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, '0')).join('')
    // The clock stubs() fixes, with the host's own offset, as saveDraft computes it.
    const colliding = draftId(now, -new Date(now).getTimezoneOffset(), digest)
    // Without its end line the file is no saved draft (a complete one would be "already saved"), so the new draft
    // gets its very name, and a write would replace it.
    const partial = firstReleaseDraft(colliding, '/work', text).replace('<!-- requirements-drafts:end -->\n', '')
    const world = stubs(on, [`${colliding}.md`], { [`${colliding}.md`]: partial })
    await start($)
    const ui = await $.ui.mount(row('terminal', 80, 'collide', text))
    await ui.press({ key: 'rd-save-collide' })
    expect(world.writes.length).toBe(0)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Not saved: ')).toBe(true)
    expect(world.toasts[0]!).toContain(`${colliding}.md`)
    expect(world.contents.get(`${colliding}.md`)).toBe(partial)
    expect(await ui.find({ key: 'rd-save-collide' })).toBeDefined()
    await ui.unmount()
  })

  test('a refused $.fs.stat fails the save with a toast and a log line', SLOW, async ($, on) => {
    // No file carries the hash here. Every save decides its folder, so every save needs the real paths of this
    // session, and one that cannot be had fails the save before anything is listed or written.
    const world = stubs(on)
    await start($)
    const steps: Array<(w: World) => void> = [
      (w) => w.missing.add('/work'),
      (w) => { w.missing.clear(); w.nowhere.add('/work') },
      (w) => { w.nowhere.clear(); w.repoRoot = null; w.missing.add('/work') },
      (w) => { w.missing.clear(); w.statRefused = true },
    ]
    for (const [i, step] of steps.entries()) {
      step(world)
      const ui = await $.ui.mount(row('terminal', 80, `stat-${i}`, 'the folder of this session cannot be resolved'))
      await ui.press({ key: `rd-save-stat-${i}` })
      // Not saved, so the button stays for another try.
      expect(await ui.find({ key: `rd-save-stat-${i}` })).toBeDefined()
      await ui.unmount()
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts.length).toBe(4)
    for (const toast of world.toasts) expect(toast.startsWith('Not saved: ')).toBe(true)
    // Cases 1 and 3 are refused stats of this session's own /work, with and without a repository.
    expect(world.toasts[0]!).toContain("stat '/work'")
    expect(world.toasts[1]!).toContain('/work cannot be resolved to a real path')
    expect(world.toasts[2]!).toContain("stat '/work'")
    expect(world.toasts[3]!).toContain('a hook refused fs.stat')
    expect(world.logs.filter((line) => line.startsWith('requirements-drafts: save failed: ')).length).toBe(4)
    expect(world.looked).toEqual([])
  })

  test('an incomplete draft of this project is not already saved: a fresh draft is written beside it', SLOW, async ($, on) => {
    const text = 'a draft cut off before its end line'
    const cut = `20261001_090000+0200-${await hash12(text)}.md`
    const partial = firstReleaseDraft(cut.slice(0, -'.md'.length), '/work', text).replace('<!-- requirements-drafts:end -->\n', '')
    const world = stubs(on, [cut], { [cut]: partial })
    await start($)
    const ui = await $.ui.mount(row('terminal', 80, 'cut', text))
    await ui.press({ key: 'rd-save-cut' })
    await ui.unmount()
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.path.endsWith(`/${cut}`)).toBe(false)
    expect(world.contents.get(cut)).toBe(partial)
    expect(world.toasts[0]!.startsWith('Saved requirement draft ')).toBe(true)
  })

  test('the same message with and without trailing whitespace is one draft', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    for (const [i, text] of ['one requirement\n\n  ', 'one requirement'].entries()) {
      const ui = await $.ui.mount(row('terminal', 80, `ws-${i}`, text))
      await ui.press({ key: `rd-save-ws-${i}` })
      await ui.unmount()
    }
    expect(world.writes.length).toBe(1)
    const id = world.writes[0]!.path.slice(world.writes[0]!.path.lastIndexOf('/') + 1, -'.md'.length)
    expect(id.endsWith(`-${await hash12('one requirement')}`)).toBe(true)
    expect(world.toasts).toEqual([`Saved requirement draft ${id}`, `already saved as ${id}`])
  })
  test('switch off: no button on any surface or width, and the state is stored', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    const answer = await command($, 'requirements-drafts', 'off')
    expect(answer.text).toBe('requirements-drafts is off.')
    for (const key of SWITCH_KEYS) expect(world.store.get(key)).toMatchObject({ v: false })
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const ui = await $.ui.mount(row(surface, columns, `off-${surface}-${columns}`, 'a requirement'))
        expect(await ui.find({ type: 'Text', text: 'engine row' })).toBeDefined()
        expect(await ui.find({ key: `rd-save-off-${surface}-${columns}` })).toBeUndefined()
        await ui.unmount()
      }
    }
  })

  test('an off switch the older release stored keeps the mod off after a start, signed under each function', SLOW, async ($, on) => {
    const world = stubs(on)
    world.store.set('enabled', false)
    await start($)
    const ui = await $.ui.mount(row('terminal', 80, 'stored-off', 'a requirement'))
    expect(await ui.find({ key: 'rd-save-stored-off' })).toBeUndefined()
    // The start signs the old value under each function's own key and drops the old key: one stored value per switch.
    expect(world.store.has('enabled')).toBe(false)
    for (const key of SWITCH_KEYS) expect(world.store.get(key)).toMatchObject({ v: false })
    expect(world.toasts).toEqual([])
    await command($, 'requirements-drafts-save')
    await command($, 'requirements-drafts-pick')
    expect(world.toasts).toEqual([
      '/requirements-drafts-save is off. Turn it on in /pillars-switches, or with /requirements-drafts on.',
      '/requirements-drafts-pick is off. Turn it on in /pillars-switches, or with /requirements-drafts on.',
    ])
  })

  test('the default is ON: with nothing in the store, every row draws the button', SLOW, async ($, on) => {
    // Pins the card's recorded default (the user has not answered yet): flipping it turns this red.
    const world = stubs(on)
    await start($)
    expect([...world.store.keys()]).toEqual([])
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const ui = await $.ui.mount(row(surface, columns, `default-${surface}-${columns}`, 'a requirement'))
        expect(await ui.find({ key: `rd-save-default-${surface}-${columns}` })).toBeDefined()
        await ui.unmount()
      }
    }
  })

  test('a row from any other origin gets no button', SLOW, async ($, on) => {
    stubs(on)
    await start($)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        for (const kind of ['task-notification', 'peer', 'plugin', 'unclassified']) {
          const id = `${kind}-${surface}-${columns}`
          const ui = await $.ui.mount(row(surface, columns, id, 'not typed here', kind))
          expect(await ui.find({ type: 'Text', text: 'engine row' })).toBeDefined()
          expect(await ui.find({ key: `rd-save-${id}` })).toBeUndefined()
          await ui.unmount()
        }
      }
    }
  })

  test('a Remote Control or SDK host row draws the button too, and saves, on every surface and width', SLOW, async ($, on) => {
    // User ruling 2026-10-24: the option is on every message the person sends while the plugin is on.
    const world = stubs(on)
    await start($)
    let n = 0
    for (const kind of ['bridge', 'sdk']) {
      for (const surface of SURFACES) {
        for (const columns of WIDTHS) {
          n += 1
          const id = `${kind}-${surface}-${columns}`
          const ui = await $.ui.mount(row(surface, columns, id, `requirement ${n} sent through ${kind}`, kind))
          expect(await ui.find({ type: 'Text', text: 'engine row' })).toBeDefined()
          expect(await ui.find({ key: `rd-save-${id}` })).toBeDefined()
          await ui.press({ key: `rd-save-${id}` })
          expect(world.writes[n - 1]?.text).toContain(`message-id: "${id}"`)
          expect(await ui.find({ type: 'Text', text: /^✓ saved as requirement draft / })).toBeDefined()
          await ui.unmount()
        }
      }
    }
    expect(world.writes.length).toBe(8)
  })

  test('the placeholder id of a first draw gets no button', SLOW, async ($, on) => {
    stubs(on)
    await start($)
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const ui = await $.ui.mount(row(surface, columns, 'placeholder', 'first row'))
        expect(await ui.find({ key: 'rd-save-placeholder' })).toBeUndefined()
        await ui.unmount()
      }
    }
  })

  test('a secret-looking message is saved with the secret redacted, and the secret reaches no file', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    // Built from parts, like the logic fixtures.
    // cspell:disable-next-line
    const secret = ['AKIA', 'ABCDEFGHIJKLMNOP'].join('')
    const stored = 'my key is [REDACTED:aws-access-key]'
    const ui = await $.ui.mount(row('desktop', 160, 'secret-row', `my key is ${secret}`))
    await ui.press({ key: 'rd-save-secret-row' })
    expect(world.writes.length).toBe(1)
    const written = world.writes[0]!
    expect(written.text).toContain(`\n${stored}\n`)
    expect(written.text.includes(secret)).toBe(false)
    // The id hashes the stored text, not the message sent.
    const id = written.path.slice(written.path.lastIndexOf('/') + 1, -'.md'.length)
    expect(id.endsWith(`-${await hash12(stored)}`)).toBe(true)
    expect(world.toasts).toEqual([`Saved requirement draft ${id} (masked 1 AWS access key)`])
    expect(world.logs.some((line) => line.includes(secret))).toBe(false)
    expect(await ui.find({ type: 'Text', text: `✓ saved as requirement draft ${id}` })).toBeDefined()
  })

  test('two secrets with the same redacted form are one draft: the second is already saved', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    // cspell:disable-next-line
    const values = ['Xk29fjs82kdQ', 'Qw37ert95yuI']
    for (const [i, value] of values.entries()) {
      const ui = await $.ui.mount(row('terminal', 80, `dup-${i}`, `password=${value}`))
      await ui.press({ key: `rd-save-dup-${i}` })
      await ui.unmount()
    }
    expect(world.writes.length).toBe(1)
    const written = world.writes[0]!
    const id = written.path.slice(written.path.lastIndexOf('/') + 1, -'.md'.length)
    expect(id.endsWith(`-${await hash12('password=[REDACTED:assignment]')}`)).toBe(true)
    expect(world.toasts).toEqual([`Saved requirement draft ${id} (masked 1 secret value)`, `already saved as ${id}`])
    for (const value of values) expect(written.text.includes(value)).toBe(false)
  })

  // A 4 MiB input under the kit's default of 5000 ms took 2.0 s on a busy machine (measured on
  // 2026-10-31). The timeout names a slow run once it returns; it cannot stop the synchronous redact
  // scan, and nothing around the kit run stops a hang.
  test('a message that redaction makes larger than 4 MiB is refused, and nothing is written', { timeoutMs: 180_000 }, async ($, on) => {
    const world = stubs(on)
    await start($)
    // A label is longer than a one-letter value (owner ruling of 2026-11-03): each 'token=a ' of 8 bytes
    // is 28 once stored, so the message is under the limit as sent and over it as stored.
    const ui = await $.ui.mount(row('terminal', 80, 'grown', 'token=a '.repeat(Math.ceil(MAX_TEXT_BYTES / 3 / 8))))
    await ui.press({ key: 'rd-save-grown' })
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(['Not saved: the message is larger than 4 MiB (counted after redaction).'])
  })
})

// Step 2 of TRDD-4CMN5E0B: a draft goes to design/requirements-drafts under the base folder of its project, never
// under the home folder. Each expected folder is a literal, not built from DIR.
describe('the drafts folder of the project', () => {
  test('a draft lands in design/requirements-drafts of the repository root and nowhere else', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    expect(await press($, 'lands', 'a requirement saved from its row')).toBe(true)
    await typed($, 'a requirement saved by the command')
    await command($, 'requirements-drafts-save')
    await typed($, 'a requirement saved from the picker')
    await command($, 'requirements-drafts-pick')
    const picker = await $.ui.mount(pane('terminal', 80))
    await picker.press({ key: 'pick-0' })
    expect(world.writes.length).toBe(3)
    for (const written of world.writes) expect(written.path.startsWith('/work/design/requirements-drafts/')).toBe(true)
    // Nothing under the home folder is written, and nothing there is listed or read either.
    expect(world.looked.length).toBeGreaterThan(0)
    for (const path of [...world.writes.map((written) => written.path), ...world.looked]) expect(path.startsWith(HOME)).toBe(false)
  })

  test('a session started in a subfolder saves to the repository root\'s folder', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = '/work/packages/app'
    await start($)
    expect(await press($, 'sub', 'a requirement sent from a subfolder')).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.path.startsWith('/work/design/requirements-drafts/')).toBe(true)
  })

  test('outside git the session root\'s folder is used', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = '/notes'
    world.repoRoot = null
    await start($)
    expect(await press($, 'plain', 'a requirement sent outside a repository')).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.path.startsWith('/notes/design/requirements-drafts/')).toBe(true)
  })

  test('a repository at the home folder: the session root\'s folder, never the home folder\'s', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = `${HOME}/proj`
    world.repoRoot = HOME
    await start($)
    expect(await press($, 'dotfiles', 'a requirement sent under a dotfiles repository')).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.path.startsWith('/home/tester/proj/design/requirements-drafts/')).toBe(true)
  })

  test('the home folder is no project: a toast with the reason, no write', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = HOME
    await start($)
    // Outside a repository, then in a repository whose root is the home folder: the base is the home folder both times.
    for (const [i, repoRoot] of [null, HOME].entries()) {
      world.repoRoot = repoRoot
      expect(await press($, `home-${i}`, 'a requirement sent from the home folder')).toBe(false)
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(2).fill('Not saved: this session runs in the home folder, which is no project, so there is no design folder to save to.'))
  })

  test('the home folder reached through a link is still no project', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = '/link/to/home'
    world.repoRoot = null
    world.realPaths.set('/link/to/home', HOME)
    await start($)
    expect(await press($, 'linked', 'a requirement sent from a link to the home folder')).toBe(false)
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(['Not saved: this session runs in the home folder, which is no project, so there is no design folder to save to.'])
  })

  test('an empty session root is no project: a toast, no write, no stat of an empty path', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = ''
    world.repoRoot = null
    await start($)
    expect(await press($, 'rootless', 'a requirement sent with no session root')).toBe(false)
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(['Not saved: this session has no project folder, so there is no design folder to save to.'])
    // Only the home folder was resolved: an empty root names no path to stat.
    expect(world.stats).toEqual([HOME])
  })

  test('HOME not set: the toast, no write', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    for (const [i, home] of [undefined, ''].entries()) {
      world.home = home
      expect(await press($, `homeless-${i}`, 'a requirement sent with no HOME')).toBe(false)
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(2).fill('Not saved: HOME is not set, so the home folder cannot be told from a project folder.'))
    expect(world.stats).toEqual([])
  })

  test('the old folder is never listed or read, and a same-hash file there does not count', SLOW, async ($, on) => {
    const text = 'a requirement the old folder already holds'
    const old = `20261001_090000+0200-${await hash12(text)}`
    const world = stubs(on)
    world.elsewhere.set(`${OLD_DIR}/${old}.md`, firstReleaseDraft(old, '/work', text))
    await start($)
    expect(await press($, 'old', text)).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.path.startsWith('/work/design/requirements-drafts/')).toBe(true)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Saved requirement draft ')).toBe(true)
    expect(world.looked.length).toBeGreaterThan(0)
    for (const path of world.looked) expect(path.startsWith(OLD_DIR)).toBe(false)
  })

  test('a file that appears between the list and the write is not replaced', SLOW, async ($, on) => {
    const text = 'a requirement two sessions save in one second'
    const now = Date.UTC(2026, 9, 23, 16, 1, 9)
    const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))), (b) => b.toString(16).padStart(2, '0')).join('')
    // The clock stubs() fixes, with the host's own offset, as saveDraft computes it.
    const colliding = draftId(now, -new Date(now).getTimezoneOffset(), digest)
    const theirs = firstReleaseDraft(colliding, '/work', text)
    // Another draft is in the folder, so the folder is listed. The other session's file is written right after
    // that listing was answered: the listing does not hold it, and only a look at the path itself finds it.
    const world = stubs(on, ['20261001_090000+0200-0123456789ab.md'])
    world.afterList = () => {
      world.files.push(`${colliding}.md`)
      world.contents.set(`${colliding}.md`, theirs)
    }
    await start($)
    expect(await press($, 'race', text)).toBe(false)
    expect(world.writes.length).toBe(0)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Not saved: ')).toBe(true)
    expect(world.toasts[0]!).toContain(`${colliding}.md`)
    expect(world.contents.get(`${colliding}.md`)).toBe(theirs)
  })
})

describe('the first-save notice', () => {
  test('the first save in a project adds one transcript line, with the home folder masked; the second adds none', SLOW, async ($, on) => {
    const world = stubs(on)
    world.root = `${HOME}/proj`
    world.repoRoot = `${HOME}/proj`
    await start($)
    expect(await press($, 'first', 'the first requirement of this project')).toBe(true)
    expect(world.logs).toEqual([
      'requirements-drafts: first draft saved in this project, in ~/proj/design/requirements-drafts. The design folder is meant to be tracked by git and pushed. This mod never stages or commits a draft; you do. A draft holds your message as sent: secret shapes are masked, paths, names and e-mail addresses are not. Read a draft before you commit it.',
    ])
    expect(world.store.get(await firstSaveKeyOf(`${HOME}/proj`))).toMatchObject({ v: true })
    // Another message, so the second save writes a draft too and reads the mark, where a repeat would stop at "already saved".
    expect(await press($, 'second', 'the second requirement of this project')).toBe(true)
    expect(world.writes.length).toBe(2)
    expect(world.logs.length).toBe(1)
  })

  test('a second project is told too', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    expect(await press($, 'one', 'a requirement of the first project')).toBe(true)
    world.root = '/other'
    world.repoRoot = '/other'
    expect(await press($, 'two', 'a requirement of the second project')).toBe(true)
    expect(notices(world).length).toBe(2)
    expect(notices(world)[0]!).toContain('in /work/design/requirements-drafts. ')
    expect(notices(world)[1]!).toContain('in /other/design/requirements-drafts. ')
    // Back in the first project nothing is said again: each project has its own mark.
    world.root = '/work'
    world.repoRoot = '/work'
    expect(await press($, 'three', 'another requirement of the first project')).toBe(true)
    expect(world.writes.length).toBe(3)
    expect(notices(world).length).toBe(2)
  })

  test('a store that cannot be read: the draft is saved, the notice shown, the failure logged', SLOW, async ($, on) => {
    const world = stubs(on)
    world.storeGetError = 'the store is locked'
    await start($)
    expect(await press($, 'unread', 'a requirement saved while the store cannot be read')).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Saved requirement draft ')).toBe(true)
    expect(notices(world).length).toBe(1)
    const line = world.logs.find((l) => l.startsWith('requirements-drafts: the first-save mark of this project could not be read'))
    expect(line).toBeDefined()
    expect(line).toContain('the store is locked')
  })

  test('a store that cannot be written: the row gets its saved mark, no "Not saved" toast, the failure logged', SLOW, async ($, on) => {
    const world = stubs(on)
    world.storeSetError = 'the store is full'
    await start($)
    expect(await press($, 'unwritten', 'a requirement saved while the store cannot be written')).toBe(true)
    expect(world.writes.length).toBe(1)
    expect(world.toasts.length).toBe(1)
    expect(world.toasts[0]!.startsWith('Saved requirement draft ')).toBe(true)
    expect(notices(world).length).toBe(1)
    const line = world.logs.find((l) => l.startsWith('requirements-drafts: the first-save mark of this project could not be written'))
    expect(line).toBeDefined()
    expect(line).toContain('the store is full')
  })

  // TRDD-C6XH2LBF: the kit drops a refused toast or log line and never throws it into the mod, so this row calls the
  // step after the write with an engine of its own whose toast and log throw, as a real engine might. Without the guard
  // the throw reaches trySave, which toasts "Not saved" for a draft already on disk.
  test('a toast, a notice or a log line that throws after the write cannot turn a saved draft into "Not saved"', async () => {
    const refuse = (what: string) => () => {
      throw new Error(`${what} refused`)
    }
    const thrower = { ui: { toast: refuse('the toast'), log: refuse('the log line') } } as unknown as EngineInterface
    let told = false
    await afterWrite(thrower, '20261023_180109+0200-abcdef012345', 'Saved requirement draft 20261023_180109+0200-abcdef012345', async () => {
      told = true
      throw new Error('the notice failed')
    })
    // The notice still ran after the toast threw: each step is guarded on its own.
    expect(told).toBe(true)
  })

  test('a first-save value written outside the plugin (unsigned) does not count: the person is told again', SLOW, async ($, on) => {
    const world = stubs(on)
    const key = await firstSaveKeyOf('/work')
    // What an edit of the store file leaves: the value that says "told", without this plugin's signature.
    world.store.set(key, { v: true, at: 1, sig: 'not this plugin' })
    await start($)
    expect(await press($, 'unsigned', 'a requirement saved over an unsigned mark')).toBe(true)
    expect(notices(world).length).toBe(1)
    // The mark is then this plugin's own, so the next save here is quiet.
    expect(world.store.get(key)).toMatchObject({ v: true })
    expect((world.store.get(key) as { sig: string }).sig).not.toBe('not this plugin')
    expect(await press($, 'signed', 'the next requirement of this project')).toBe(true)
    expect(notices(world).length).toBe(1)
  })

  test('outside a repository the notice does not name git', SLOW, async ($, on) => {
    const world = stubs(on)
    world.repoRoot = null
    await start($)
    expect(await press($, 'no-git', 'a requirement sent outside a repository')).toBe(true)
    expect(notices(world).length).toBe(1)
    expect(notices(world)[0]!.includes('git')).toBe(false)
    expect(notices(world)[0]!).toContain('This mod never stages or commits a draft; you do.')
  })
})

describe('/requirements-drafts', () => {
  test('toggles with no argument and answers usage for anything else', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    expect((await command($, 'requirements-drafts')).text).toBe('requirements-drafts is off.')
    expect((await command($, 'requirements-drafts')).text).toBe('requirements-drafts is on.')
    // The mod's own command sets each of its three function switches (TRDD-5IK59SQ2).
    for (const key of SWITCH_KEYS) expect(world.store.get(key)).toMatchObject({ v: true })
    expect((await command($, 'requirements-drafts', 'later')).text).toBe('Usage: /requirements-drafts [on|off]')
  })
})

describe('/requirements-drafts-save', () => {
  test('saves the last sent message, never a slash command, and prints nothing', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    await typed($, 'first requirement')
    await typed($, 'second requirement')
    await typed($, '/compact')
    const answer = await command($, 'requirements-drafts-save')
    expect(answer).toEqual({})
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.text).toContain('\nsecond requirement\n')
    expect(world.writes[0]!.text).toContain('via: "command"')
    expect(world.writes[0]!.text).toContain('message-id: ""')
  })

  test('a message sent through Remote Control or an SDK host is recorded and saved', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    await $.prompt.submit({ text: 'requirement from the phone', wait: false, origin: { kind: 'bridge' } })
    await command($, 'requirements-drafts-save')
    await $.prompt.submit({ text: 'requirement from the desktop app', wait: false, origin: { kind: 'sdk' } })
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(2)
    expect(world.writes[0]!.text).toContain('\nrequirement from the phone\n')
    expect(world.writes[1]!.text).toContain('\nrequirement from the desktop app\n')
  })

  test('a prompt from another origin is not recorded', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    await $.prompt.submit({ text: 'a task notification', wait: false, origin: { kind: 'task-notification' } })
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(['No sent message to save yet in this conversation.'])
  })

  test('nothing is recorded while the switch is off', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    await command($, 'requirements-drafts', 'off')
    await typed($, 'typed while off')
    await command($, 'requirements-drafts', 'on')
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(0)
  })

  test('saves a secret-looking message with the secret redacted', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    // cspell:disable-next-line
    await typed($, 'password: correcthorsebattery')
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(1)
    const written = world.writes[0]!
    expect(written.text).toContain('via: "command"')
    expect(written.text).toContain('\npassword: [REDACTED:assignment]\n')
    // cspell:disable-next-line
    expect(written.text.includes('correcthorsebattery')).toBe(false)
    const id = written.path.slice(written.path.lastIndexOf('/') + 1, -'.md'.length)
    expect(world.toasts).toEqual([`Saved requirement draft ${id} (masked 1 secret value)`])
  })

  test('/clear, /resume and /branch empty the list of sent messages; compaction keeps it', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    for (const source of ['clear', 'resume', 'fork'] as const) {
      await typed($, `before ${source}`)
      await $.classic.SessionStart({ source })
      await command($, 'requirements-drafts-save')
    }
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(Array(3).fill('No sent message to save yet in this conversation.'))
    await typed($, 'before compact')
    await $.classic.SessionStart({ source: 'compact' })
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(1)
  })
})

describe('one module serving two sessions', () => {
  test('two sessions in one module keep their own lists, saved rows and /clear', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    world.session = 'sess-A'
    await typed($, 'requirement typed in A')
    world.session = 'sess-B'
    // B has typed nothing: A's message must not be saved from B.
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(0)
    expect(world.toasts).toEqual(['No sent message to save yet in this conversation.'])
    await typed($, 'requirement typed in B')
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.text).toContain('\nrequirement typed in B\n')
    expect(world.writes[0]!.text).toContain('session: "sess-B"')
    // A row saved in B draws "saved" in B only; the same row id in A still has its button.
    const inB = await $.ui.mount(row('terminal', 80, 'shared-row', 'a row requirement'))
    await inB.press({ key: 'rd-save-shared-row' })
    expect(await inB.find({ type: 'Text', text: /^✓ saved as requirement draft / })).toBeDefined()
    await inB.unmount()
    world.session = 'sess-A'
    const inA = await $.ui.mount(row('terminal', 80, 'shared-row', 'a row requirement'))
    expect(await inA.find({ key: 'rd-save-shared-row' })).toBeDefined()
    // A press in A finds the same text on disk and marks the row saved in A too.
    await inA.press({ key: 'rd-save-shared-row' })
    expect(await inA.find({ type: 'Text', text: /^✓ saved as requirement draft / })).toBeDefined()
    await inA.unmount()
    // /clear in B empties B only: B's list and saved rows go, A keeps both.
    world.session = 'sess-B'
    await $.classic.SessionStart({ source: 'clear' })
    const clearedB = await $.ui.mount(row('terminal', 80, 'shared-row', 'a row requirement'))
    expect(await clearedB.find({ key: 'rd-save-shared-row' })).toBeDefined()
    await clearedB.unmount()
    world.session = 'sess-A'
    const keptA = await $.ui.mount(row('terminal', 80, 'shared-row', 'a row requirement'))
    expect(await keptA.find({ type: 'Text', text: /^✓ saved as requirement draft / })).toBeDefined()
    await keptA.unmount()
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(3)
    expect(world.writes[2]!.text).toContain('\nrequirement typed in A\n')
    expect(world.writes[2]!.text).toContain('session: "sess-A"')
    world.session = 'sess-B'
    await command($, 'requirements-drafts-save')
    expect(world.writes.length).toBe(3)
    expect(world.toasts.at(-1)).toBe('No sent message to save yet in this conversation.')
  })
})

describe('a failed write', () => {
  test('row, command and picker toast "Not saved: <error>", log it, and raise no engine error', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    world.writeError = 'disk full'
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const id = `fail-${surface}-${columns}`
        const ui = await $.ui.mount(row(surface, columns, id, `requirement for ${id}`))
        await ui.press({ key: `rd-save-${id}` })
        // Not saved, so the button stays for another try.
        expect(await ui.find({ key: `rd-save-${id}` })).toBeDefined()
        await ui.unmount()
      }
    }
    await typed($, 'requirement for the command')
    expect(await command($, 'requirements-drafts-save')).toEqual({})
    await command($, 'requirements-drafts-pick')
    const picker = await $.ui.mount(pane('desktop', 160))
    await picker.press({ key: 'pick-0' })
    expect(world.writes.length).toBe(0)
    // The toast carries the engine's rejection whole; only its own words are pinned, not the
    // engine's prefix, so a change in the engine's wording does not turn this red.
    expect(world.toasts.length).toBe(6)
    for (const toast of world.toasts) {
      expect(toast.startsWith('Not saved: ')).toBe(true)
      expect(toast).toContain('disk full')
    }
    expect(world.logs.filter((line) => line.startsWith('requirements-drafts: save failed: ') && line.includes('disk full')).length).toBe(6)
  })

  // Item 3 sweep, G3: the toast shows the rejection masked and on one line (maskedLine), so the home folder is ~ and a
  // break in the engine's text draws no second line.
  test('the toast of a failed write names the home folder as ~ and puts the rejection on one line', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    world.writeError = `the disk at ${HOME}/drafts is full\n\tsecond \u001b[2K`
    const ui = await $.ui.mount(row('terminal', 80, 'masked', 'a requirement whose write fails'))
    await ui.press({ key: 'rd-save-masked' })
    expect(world.toasts).toHaveLength(1)
    expect(world.toasts[0]).toMatch(/^Not saved: .*the disk at ~\/drafts is full second \?\[2K$/)
    await ui.unmount()
  })
})

describe('a failed session lookup', () => {
  test('recording a sent message logs why it failed and still passes the prompt on', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    world.sessionError = 'session gone'
    const passed = await $.prompt.submit({ text: 'a requirement while the lookup fails', wait: false, origin: { kind: 'composer' } })
    expect(passed.text).toBe('a requirement while the lookup fails')
    const line = world.logs.find((l) => l.startsWith('requirements-drafts: could not record a sent message: '))
    expect(line).toBeDefined()
    expect(line).toContain('session gone')
  })

  test('the reset after /clear logs why it failed and still passes the event on', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    world.sessionError = 'session gone'
    await $.classic.SessionStart({ source: 'clear' })
    const line = world.logs.find((l) => l.startsWith('requirements-drafts: could not reset the sent messages: '))
    expect(line).toBeDefined()
    expect(line).toContain('session gone')
  })
})

describe('/requirements-drafts-pick', () => {
  test('lists recent messages under letter hotkeys and saves the pressed one', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    await typed($, 'older requirement')
    await typed($, 'newer requirement')
    expect(await command($, 'requirements-drafts-pick')).toEqual({})
    let saves = 0
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const ui = await $.ui.mount(pane(surface, columns))
        const first = await ui.find({ key: 'pick-0' })
        expect(first?.props.hotkey).toBe('a')
        expect(first?.props.label).toBe('a: newer requirement')
        // Bracketed, as every button in this mod: no plain prop, so the terminal draws `[ a: newer requirement ]`.
        expect(first?.props.plain).toBeUndefined()
        const second = await ui.find({ key: 'pick-1' })
        expect(second?.props.hotkey).toBe('b')
        expect(second?.props.label).toBe('b: older requirement')
        expect(second?.props.plain).toBeUndefined()
        expect(await ui.find({ type: 'Text', text: 'Esc closes' })).toBeDefined()
        await ui.press({ key: 'pick-1' })
        saves += 1
        await ui.unmount()
      }
    }
    // The first press writes; the next ones find the same hash on disk.
    expect(world.writes.length).toBe(1)
    expect(world.writes[0]!.text).toContain('via: "picker"')
    expect(world.writes[0]!.text).toContain('\nolder requirement\n')
    expect(world.closed.length).toBe(saves)
  })

  test('a long message is cut so its bracketed choice fits the pane body on both apps and widths', SLOW, async ($, on) => {
    stubs(on)
    await start($)
    const long = 'the drafts list sorts newest first and keeps every older draft reachable from the picker'
    await typed($, long)
    await command($, 'requirements-drafts-pick')
    for (const surface of SURFACES) {
      for (const columns of WIDTHS) {
        const ui = await $.ui.mount(pane(surface, columns))
        const label = String((await ui.find({ key: 'pick-0' }))?.props.label)
        const body = columns - 4
        // The terminal draws `[ label ]` with no hotkey shown, so the whole bracketed label must fit the body.
        expect(`[ ${label} ]`.length).toBeLessThanOrEqual(body)
        if (columns === 160) expect(label).toBe(`a: ${long}`)
        else expect(label.startsWith('a: the drafts list') && label.endsWith('…')).toBe(true)
        await ui.unmount()
      }
    }
  })

  test('a picked message is saved with its secret redacted', SLOW, async ($, on) => {
    const world = stubs(on)
    await start($)
    // cspell:disable-next-line
    await typed($, 'password=Xk29fjs82kdQ')
    await command($, 'requirements-drafts-pick')
    const ui = await $.ui.mount(pane('terminal', 80))
    await ui.press({ key: 'pick-0' })
    expect(world.writes.length).toBe(1)
    const written = world.writes[0]!
    expect(written.text).toContain('via: "picker"')
    expect(written.text).toContain('\npassword=[REDACTED:assignment]\n')
    // cspell:disable-next-line
    expect(written.text.includes('Xk29fjs82kdQ')).toBe(false)
    const id = written.path.slice(written.path.lastIndexOf('/') + 1, -'.md'.length)
    expect(world.toasts).toEqual([`Saved requirement draft ${id} (masked 1 secret value)`])
  })

  test('an empty list says so', SLOW, async ($, on) => {
    stubs(on)
    await start($)
    await command($, 'requirements-drafts-pick')
    const ui = await $.ui.mount(pane('terminal', 80))
    expect(await ui.find({ type: 'Text', text: 'No sent message yet in this conversation.' })).toBeDefined()
    expect(await ui.find({ key: 'pick-0' })).toBeUndefined()
  })
})
