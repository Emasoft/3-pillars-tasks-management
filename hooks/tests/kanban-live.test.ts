// Kit tests of the kanban-live wiring (hooks/kanban-live/register.ts, TRDD-RT5X9GDC) through the plugin as it loads: the
// timer the session.start hook sets, the tick that lists the design folders and posts to the helper, and the bye of the
// session.end hook. The pure rules are tested in kanban-live-logic.test.ts. Every expected text, path and key is
// written out, never built from a constant of the module, so a changed rule or limit turns these red.
//
// The world answers every $ call the plugin's mods make at a start, as ./switch-world.ts does, with a small file system
// of design folders and a helper beneath them. It is a world of its own: the kit refuses a second plain hook on one
// event, so the switch world's file answers cannot be wrapped.
import { describe, expect, mock, test, type MockClock } from 'claude-code/testing'

import { envelopeOf } from '../switches/logic'
import { engineAnswers } from './engine-answers'
import { HOME, PLUGIN, start } from './switch-world'

const RUN = `${HOME}/.claude/3-pillars/kanban-live/run.json`
const TASKS = '/work/design/tasks'
const ARCHIVED = '/work/design/archived'
const LOCAL_TASKS = '/work/.claude/local/design/tasks'
const SLUG_TASKS = `${HOME}/.claude/projects/-work/design/tasks`
// SHA-256 of "/work" (shasum -a 256), the project key of every report below.
const KEY = '0c9a453fad615c83c57d57c2b2be05fa938f0791d7624db43827a033227bf78b'
const SWITCH_KEY = 'switch.kanban-live.report'
const RUN_TEXT = JSON.stringify({ v: 1, port: 4100, token: 'tok-1', pid: 99, started: 1 })

type File = { text: string; mtimeMs: number }
type Post = { url: string; headers: Record<string, string>; timeoutMs: number; body: any }
type Answer = { status: number; text: string }
type Reply = Answer | 'refuse' | 'hang'
type LiveWorld = {
  clock: MockClock
  store: Map<string, unknown>
  logs: string[]
  logSinks: string[]
  /** Files the plugin wrote, such as a debug log. */
  files: Map<string, string>
  session: string
  root: string
  dirs: Map<string, Map<string, File>>
  runText: string | undefined
  reads: string[]
  lists: string[]
  posts: Post[]
  reply: () => Reply
  unreadable: Set<string>
  listHang: boolean
  listRefused: Set<string>
  /** How long, on the clock, a read of a card file waits before it answers; 0 answers at once. */
  readWait: (path: string) => number
  mtime: number
}

const OK: Answer = { status: 200, text: JSON.stringify({ v: 1, commands: [] }) }

function liveWorld(on: any): LiveWorld {
  const w: LiveWorld = {
    clock: mock.clock(on, { now: 10_000 }),
    store: new Map(),
    logs: [],
    logSinks: [],
    files: new Map(),
    session: 'sess-1',
    root: '/work',
    dirs: new Map(),
    runText: RUN_TEXT,
    reads: [],
    lists: [],
    posts: [],
    reply: () => OK,
    unreadable: new Set(),
    listHang: false,
    listRefused: new Set(),
    readWait: () => 0,
    mtime: 1_000,
  }
  const fileAt = (path: string): File | undefined => {
    const cut = path.lastIndexOf('/')
    return w.dirs.get(path.slice(0, cut))?.get(path.slice(cut + 1))
  }
  const answer = (name: string, value: (e: any) => unknown) => on(name, ($: any, e: any) => ({ value: value(e) }))
  answer('store.get', (e) => w.store.get(e.key))
  answer('store.set', (e) => void w.store.set(e.key, e.value))
  answer('store.delete', (e) => void w.store.delete(e.key))
  answer('tool.register', (e) => ({ tool: `mcp__${PLUGIN}__${e.name}` }))
  answer('command.register', (e) => ({ command: e.name }))
  answer('session.id', () => w.session)
  answer('session.root', () => w.root)
  answer('session.repo', () => null)
  answer('env.get', (e) => (e.name === 'HOME' ? HOME : undefined))
  // Every path is its own real path here.
  answer('fs.stat', (e) => ({ kind: 'dir', size: 0, mtimeMs: 0, isLink: false, ...(e.resolve ? { realPath: e.path } : {}) }))
  answer('fs.write', (e) => void w.files.set(e.path, e.text))
  answer('ui.toast', () => undefined)
  answer('ui.log', (e) => {
    w.logs.push(e.text)
    w.logSinks.push(String(e.to))
  })
  answer('ui.open', () => ({ isPlaced: true }))
  answer('ui.close', () => undefined)
  answer('ui.panes', () => [])
  on('fs.list', async ($: any, e: any) => {
    w.lists.push(e.path)
    if (w.listHang) await w.clock.sleep(1_000_000_000)
    if (w.listRefused.has(e.path)) return { deny: `EACCES: permission denied, scandir '${e.path}'` }
    const dir = w.dirs.get(e.path)
    if (dir === undefined) return { deny: `ENOENT: no such file or directory, scandir '${e.path}'` }
    return { value: [...dir].map(([name, file]) => ({ name, kind: 'file', size: file.text.length, mtimeMs: file.mtimeMs, isLink: false })) }
  })
  on('fs.read', async ($: any, e: any) => {
    if (e.path === RUN) return w.runText === undefined ? { deny: `ENOENT: no such file or directory, open '${RUN}'` } : { value: w.runText }
    const file = fileAt(e.path)
    if (file === undefined) return w.files.has(e.path) ? { value: w.files.get(e.path) } : { deny: `ENOENT: no such file or directory, open '${e.path}'` }
    w.reads.push(e.path)
    const wait = w.readWait(e.path)
    if (wait > 0) await w.clock.sleep(wait)
    if (w.unreadable.has(e.path)) return { deny: `EBUSY: resource busy, open '${e.path}'` }
    return { value: e.length === undefined ? file.text : file.text.slice(0, e.length) }
  })
  answer('fs.exists', (e) => (e.path === RUN && w.runText !== undefined) || fileAt(e.path) !== undefined || [...w.dirs.keys()].some((dir) => dir === e.path || dir.startsWith(`${e.path}/`)) || w.files.has(e.path))
  on('http.fetch', async ($: any, e: any) => {
    w.posts.push({ url: e.url, headers: e.init.headers, timeoutMs: e.init.timeoutMs, body: JSON.parse(e.init.body) })
    const reply = w.reply()
    if (reply === 'refuse') return { deny: 'connect ECONNREFUSED 127.0.0.1:4100' }
    if (reply === 'hang') await w.clock.sleep(1_000_000_000)
    const answered = reply === 'hang' ? OK : reply
    return { value: { status: answered.status, ok: answered.status === 200, headers: {}, text: answered.text } }
  })
  on('session.end', ($: any, e: any) => ({ sessionId: e.sessionId }))
  engineAnswers(on)
  return w
}

const nameOf = (id: string): string => `TRDD-20261220_195627+0100-${id}-card.md`
const textOf = (id: string, column: string, more = ''): string => `---\ntrdd-id: ${id}\ntitle: Card ${id}\ncolumn: ${column}\n${more}task-type: feature\n---\n\n# Card ${id}\n`
const card = (id: string, column: string, scope = 'project') => ({ id, scope, column, title: `Card ${id}`, taskType: 'feature', created: '20261220_195627' })

/** Writes a card file, its time one step after every earlier write, as a real writer moves it. */
function put(w: LiveWorld, dir: string, id: string, column: string, more = ''): void {
  w.mtime += 1
  const files = w.dirs.get(dir) ?? new Map<string, File>()
  files.set(nameOf(id), { text: textOf(id, column, more), mtimeMs: w.mtime })
  w.dirs.set(dir, files)
}

function drop(w: LiveWorld, dir: string, id: string): void {
  w.dirs.get(dir)?.delete(nameOf(id))
}

const tick = async (w: LiveWorld): Promise<void> => {
  await w.clock.advance(2_000)
  await w.clock.settle()
}
const last = (w: LiveWorld) => w.posts[w.posts.length - 1]?.body
const byId = (cards: any[]) => [...cards].sort((a, b) => (a.id < b.id ? -1 : 1))
const ours = (w: LiveWorld) => w.logs.filter((text) => text.startsWith('kanban-live'))

describe('kanban-live, the tick', () => {
  test('with no run file a tick lists no design folder and sends nothing', async ($, on) => {
    const w = liveWorld(on)
    w.runText = undefined
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    await tick(w)
    expect(w.lists).toEqual([])
    expect(w.posts).toEqual([])
    expect(ours(w)).toEqual([])
  })

  test('the first report is full: every card of both scopes, the token, the project key, and no path', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    put(w, TASKS, 'AAAAAAA2', 'todo')
    put(w, ARCHIVED, 'AAAAAAA3', 'complete')
    put(w, LOCAL_TASKS, 'BBBBBBB1', 'backburner')
    put(w, SLUG_TASKS, 'BBBBBBB2', 'plan')
    w.dirs.get(TASKS)?.set('README.md', { text: '# not a card\n', mtimeMs: 5 })
    await start($)
    await tick(w)
    expect(w.posts).toHaveLength(1)
    const post = w.posts[0] as Post
    expect(post.url).toBe('http://127.0.0.1:4100/report')
    expect(post.headers).toEqual({ 'content-type': 'application/json', 'x-kanban-token': 'tok-1' })
    expect(post.timeoutMs).toBe(3000)
    const { cards, seq, ...rest } = post.body
    expect(rest).toEqual({ v: 1, instance: 'sess-1', project: { key: KEY, name: 'work' }, full: true, part: 1, parts: 1, gone: [], bye: false })
    expect(typeof seq).toBe('number')
    expect(byId(cards)).toEqual([card('AAAAAAA1', 'dev'), card('AAAAAAA2', 'todo'), card('AAAAAAA3', 'complete'), card('BBBBBBB1', 'backburner', 'local'), card('BBBBBBB2', 'plan', 'local')])
    expect(JSON.stringify(post.body).includes('/work')).toBe(false)
  })

  test('an unchanged folder is listed but not read again, and the heartbeat is an empty delta', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    const reads = w.reads.length
    await tick(w)
    expect(w.reads).toHaveLength(reads)
    const { seq, ...rest } = last(w)
    expect(seq > (w.posts[0] as Post).body.seq).toBe(true)
    expect(rest).toEqual({ v: 1, instance: 'sess-1', project: { key: KEY, name: 'work' }, full: false, part: 1, parts: 1, cards: [], gone: [], bye: false })
  })

  test('a changed column and a move to archived are changed cards; only a card no file holds is gone', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    put(w, TASKS, 'AAAAAAA2', 'testing')
    put(w, TASKS, 'AAAAAAA3', 'todo')
    put(w, TASKS, 'AAAAAAA4', 'complete')
    await start($)
    await tick(w)
    put(w, TASKS, 'AAAAAAA1', 'testing')
    drop(w, TASKS, 'AAAAAAA2')
    put(w, ARCHIVED, 'AAAAAAA2', 'complete')
    drop(w, TASKS, 'AAAAAAA3')
    // Archived as itself: the column stays, so nothing about the card changed.
    drop(w, TASKS, 'AAAAAAA4')
    put(w, ARCHIVED, 'AAAAAAA4', 'complete')
    await tick(w)
    expect(last(w).full).toBe(false)
    expect(byId(last(w).cards)).toEqual([card('AAAAAAA1', 'testing'), card('AAAAAAA2', 'complete')])
    expect(last(w).gone).toEqual([{ id: 'AAAAAAA3', scope: 'project' }])
  })

  test('a snapshot command makes the next report full, from the cards in memory', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    put(w, TASKS, 'AAAAAAA2', 'todo')
    await start($)
    w.reply = () => ({ status: 200, text: JSON.stringify({ v: 1, commands: [{ cmd: 'snapshot' }] }) })
    await tick(w)
    w.reply = () => OK
    const reads = w.reads.length
    await tick(w)
    expect(last(w).full).toBe(true)
    expect(byId(last(w).cards)).toEqual([card('AAAAAAA1', 'dev'), card('AAAAAAA2', 'todo')])
    expect(w.reads).toHaveLength(reads)
    await tick(w)
    expect(last(w).full).toBe(false)
  })

  // 650 cards are 650 reads through the kit: at a host load near 250 the test took over the 5 s default once.
  test('more than 300 cards go in numbered parts of one report', { timeoutMs: 60_000 }, async ($, on) => {
    const w = liveWorld(on)
    for (let at = 0; at < 650; at++) put(w, TASKS, `C${String(at).padStart(7, '0')}`, 'dev')
    await start($)
    await tick(w)
    expect(w.posts.map((post) => [post.body.part, post.body.parts, post.body.full, post.body.cards.length])).toEqual([[1, 3, true, 300], [2, 3, true, 300], [3, 3, true, 50]])
    expect(new Set(w.posts.map((post) => post.body.seq)).size).toBe(1)
  })

  test('a session root with no design folder reports the nearest ancestor that has design/tasks', async ($, on) => {
    const w = liveWorld(on)
    w.root = '/work/sub'
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    expect(last(w).project).toEqual({ key: KEY, name: 'work' })
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'dev')])
  })

  test('a header whose closing fence is past 4 KB is read further', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev', `notes: ${'n'.repeat(5000)}\n`)
    await start($)
    await tick(w)
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'dev')])
    expect(w.reads.filter((path) => path === `${TASKS}/${nameOf('AAAAAAA1')}`)).toHaveLength(2)
  })
})

describe('kanban-live, failures', () => {
  test('an unreachable helper is logged once, gets a full report when it answers, and a later failure logs again', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    w.reply = () => 'refuse'
    await start($)
    await tick(w)
    await tick(w)
    await tick(w)
    expect(w.posts).toHaveLength(3)
    // The kit names the plugin and the call before the reason, as the engine does.
    const line = 'kanban-live: no report reached the kanban helper (3-pillars-tasks-management: $.http.fetch: connect ECONNREFUSED 127.0.0.1:4100); this session tries again every 2 s and says so again only after a report gets through'
    expect(ours(w)).toEqual([line])
    expect(w.logSinks[w.logs.indexOf(line)]).toBe('debug')
    w.reply = () => OK
    await tick(w)
    expect(last(w).full).toBe(true)
    await tick(w)
    expect(last(w).full).toBe(false)
    w.reply = () => 'refuse'
    await tick(w)
    expect(ours(w)).toEqual([line, line])
  })

  test('a report the helper did not take is sent again, in full', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    put(w, TASKS, 'AAAAAAA2', 'dev')
    await start($)
    await tick(w)
    put(w, TASKS, 'AAAAAAA1', 'testing')
    w.reply = () => ({ status: 500, text: 'oops' })
    await tick(w)
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'testing')])
    w.reply = () => OK
    await tick(w)
    expect(last(w).full).toBe(true)
    expect(byId(last(w).cards)).toEqual([card('AAAAAAA1', 'testing'), card('AAAAAAA2', 'dev')])
  })

  test('a fetch with no answer is given up after 3 s and the next tick runs', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    w.reply = () => 'hang'
    await start($)
    await tick(w)
    await w.clock.advance(3_000)
    await w.clock.settle()
    expect(ours(w)).toEqual(['kanban-live: no report reached the kanban helper (no answer within 3000 ms); this session tries again every 2 s and says so again only after a report gets through'])
    w.reply = () => OK
    await tick(w)
    expect(last(w).full).toBe(true)
  })

  test('a card caught mid-write keeps its last card and is read again at the next tick', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    const path = `${TASKS}/${nameOf('AAAAAAA1')}`
    put(w, TASKS, 'AAAAAAA1', 'testing')
    w.unreadable.add(path)
    await tick(w)
    expect(last(w).cards).toEqual([])
    expect(last(w).gone).toEqual([])
    const tries = w.reads.filter((read) => read === path).length
    w.unreadable.delete(path)
    await tick(w)
    expect(w.reads.filter((read) => read === path).length).toBe(tries + 1)
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'testing')])
  })

  test('a card file with no header, at the same time and size twice, is no card any more', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    const files = w.dirs.get(TASKS) as Map<string, File>
    files.set(nameOf('AAAAAAA1'), { text: 'half', mtimeMs: 9_999 })
    await tick(w)
    expect(last(w).gone).toEqual([])
    await tick(w)
    expect(last(w).gone).toEqual([{ id: 'AAAAAAA1', scope: 'project' }])
  })

  test('a folder that cannot be listed keeps its cards; a missing one is empty', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    w.listRefused.add(TASKS)
    await tick(w)
    expect(last(w).gone).toEqual([])
    w.listRefused.delete(TASKS)
    w.dirs.delete(TASKS)
    await tick(w)
    expect(last(w).gone).toEqual([{ id: 'AAAAAAA1', scope: 'project' }])
  })

  test('switched off: nothing is read or sent; on again: a full report', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 20_000))
    const lists = w.lists.length
    const posts = w.posts.length
    await tick(w)
    await tick(w)
    expect(w.lists).toHaveLength(lists)
    expect(w.posts).toHaveLength(posts)
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, true, 30_000))
    await tick(w)
    expect(last(w).full).toBe(true)
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'dev')])
  })

  test('a tick still running holds the next ones back, but not past 60 s', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    w.listHang = true
    await start($)
    await tick(w)
    expect(w.lists).toHaveLength(9)
    await w.clock.advance(58_000)
    await w.clock.settle()
    expect(w.lists).toHaveLength(9)
    expect(w.posts).toEqual([])
    w.listHang = false
    await tick(w)
    expect(w.lists).toHaveLength(18)
    expect(last(w).cards).toEqual([card('AAAAAAA1', 'dev')])
    expect(ours(w)).toEqual(['kanban-live: a tick has run for more than 60 s; the next one starts without waiting for it'])
  })

  test('a first scan superseded half way keeps its reads: the next tick reads only the rest and reports in full', async ($, on) => {
    const w = liveWorld(on)
    const ids = Array.from({ length: 150 }, (_, at) => `C${String(at).padStart(7, '0')}`)
    for (const id of ids) put(w, TASKS, id, 'dev')
    const pathOf = (id: string): string => `${TASKS}/${nameOf(id)}`
    const late = ids.slice(50, 100).map(pathOf)
    // 50 reads at a time: the first 50 answer at once, the next 50 answer 70 s late and hold every reader, so the first
    // tick runs past 60 s with the last 50 not started.
    w.readWait = (path) => (late.includes(path) ? 70_000 : 0)
    await start($)
    await tick(w)
    await w.clock.advance(58_000)
    await w.clock.settle()
    expect(w.posts).toEqual([])
    w.readWait = () => 0
    const before = w.reads.length
    await tick(w)
    expect(w.reads.slice(before).sort()).toEqual(ids.slice(50).map(pathOf).sort())
    expect(w.posts.map((post) => [post.body.full, post.body.cards.length])).toEqual([[true, 150]])
    // The superseded tick's late reads answer at 82 s: it starts none of its other reads and reports nothing.
    await w.clock.advance(12_000)
    await w.clock.settle()
    expect(w.posts.filter((post) => post.body.full)).toHaveLength(1)
    expect(w.reads.length).toBe(before + 100)
  })
})

describe('kanban-live, the end of a session', () => {
  test('after /clear the old instance says bye and the new one reports in full', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    w.session = 'sess-2'
    const before = w.posts.length
    await tick(w)
    const sent = w.posts.slice(before).map((post) => [post.body.instance, post.body.bye, post.body.full, post.body.cards.length])
    expect(sent).toEqual([['sess-1', true, false, 0], ['sess-2', false, true, 1]])
  })

  test('the session end sends one bye and stops the timer', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    await $.session.end({ reason: 'prompt_input_exit', sessionId: 'sess-1', resume: { id: 'sess-1' } } as any)
    const { seq, ...rest } = last(w)
    expect(typeof seq).toBe('number')
    expect(rest).toEqual({ v: 1, instance: 'sess-1', project: { key: KEY, name: 'work' }, full: false, part: 1, parts: 1, cards: [], gone: [], bye: true })
    const posts = w.posts.length
    await tick(w)
    await tick(w)
    expect(w.posts).toHaveLength(posts)
  })

  test('a /clear end says bye once and the timer goes on under the new id', async ($, on) => {
    const w = liveWorld(on)
    put(w, TASKS, 'AAAAAAA1', 'dev')
    await start($)
    await tick(w)
    await $.session.end({ reason: 'clear', sessionId: 'sess-1', resume: { id: 'sess-1' } } as any)
    w.session = 'sess-2'
    const before = w.posts.length
    await tick(w)
    expect(w.posts[before - 1]?.body.bye).toBe(true)
    expect(w.posts.slice(before).map((post) => [post.body.instance, post.body.bye, post.body.full])).toEqual([['sess-2', false, true]])
  })

  test('a session that reported nothing sends no bye', async ($, on) => {
    const w = liveWorld(on)
    w.runText = undefined
    await start($)
    await tick(w)
    await $.session.end({ reason: 'prompt_input_exit', sessionId: 'sess-1', resume: { id: 'sess-1' } } as any)
    expect(w.posts).toEqual([])
  })
})
