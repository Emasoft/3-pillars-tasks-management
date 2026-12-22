// Kit tests of the kanban-live wiring (hooks/kanban-live/register.ts, TRDD-RT5X9GDC) through the plugin as it loads: the
// timer the session.start hook sets, the tick that lists the design folders and posts to the helper, and the bye of the
// session.end hook. The pure rules are tested in kanban-live-logic.test.ts. Every expected text, path and key is
// written out, never built from a constant of the module, so a changed rule or limit turns these red.
//
// The world is the switch world (./switch-world.ts) with a small file system and a helper in front of it: hooks a test
// registers first answer first, as ./masters.ts relies on.
import { describe, expect, test } from 'claude-code/testing'

import { envelopeOf } from '../switches/logic'
import { HOME, start, world, type World } from './switch-world'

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
type Reply = { status: number; text: string } | 'refuse' | 'hang'
type LiveWorld = World & {
  dirs: Map<string, Map<string, File>>
  runText: string | undefined
  root: string
  reads: string[]
  lists: string[]
  posts: Post[]
  reply: () => Reply
  unreadable: Set<string>
  listHang: boolean
  listRefused: Set<string>
  mtime: number
}

const OK: Reply = { status: 200, text: JSON.stringify({ v: 1, commands: [] }) }

function liveWorld(on: any): LiveWorld {
  const lw = {
    dirs: new Map<string, Map<string, File>>(),
    runText: RUN_TEXT as string | undefined,
    root: '/work',
    reads: [] as string[],
    lists: [] as string[],
    posts: [] as Post[],
    reply: (): Reply => OK,
    unreadable: new Set<string>(),
    listHang: false,
    listRefused: new Set<string>(),
    mtime: 1_000,
  }
  // Assigned once below, after the hooks that read it are registered.
  let w: LiveWorld
  const fileAt = (path: string): File | undefined => {
    const cut = path.lastIndexOf('/')
    return lw.dirs.get(path.slice(0, cut))?.get(path.slice(cut + 1))
  }
  on('session.root', () => ({ value: lw.root }))
  on('fs.list', async ($: any, e: any) => {
    lw.lists.push(e.path)
    if (lw.listHang) await w.clock.sleep(1_000_000_000)
    if (lw.listRefused.has(e.path)) return { deny: `EACCES: permission denied, scandir '${e.path}'` }
    const dir = lw.dirs.get(e.path)
    if (dir === undefined) return { deny: `ENOENT: no such file or directory, scandir '${e.path}'` }
    return { value: [...dir].map(([name, file]) => ({ name, kind: 'file', size: file.text.length, mtimeMs: file.mtimeMs, isLink: false })) }
  })
  on('fs.read', ($: any, e: any) => {
    if (e.path === RUN) return lw.runText === undefined ? { deny: `ENOENT: no such file or directory, open '${RUN}'` } : { value: lw.runText }
    const file = fileAt(e.path)
    if (file === undefined) return { value: w.files.get(e.path) }
    lw.reads.push(e.path)
    if (lw.unreadable.has(e.path)) return { deny: `EBUSY: resource busy, open '${e.path}'` }
    return { value: e.length === undefined ? file.text : file.text.slice(0, e.length) }
  })
  on('fs.exists', ($: any, e: any) => ({
    value: (e.path === RUN && lw.runText !== undefined) || fileAt(e.path) !== undefined || [...lw.dirs.keys()].some((dir) => dir === e.path || dir.startsWith(`${e.path}/`)) || w.files.has(e.path),
  }))
  on('http.fetch', async ($: any, e: any) => {
    lw.posts.push({ url: e.url, headers: e.init.headers, timeoutMs: e.init.timeoutMs, body: JSON.parse(e.init.body) })
    const reply = lw.reply()
    if (reply === 'refuse') return { deny: 'connect ECONNREFUSED 127.0.0.1:4100' }
    if (reply === 'hang') await w.clock.sleep(1_000_000_000)
    const answer = reply === 'hang' ? OK : reply
    return { value: { status: answer.status, ok: answer.status === 200, headers: {}, text: answer.text } }
  })
  on('session.end', ($: any, e: any) => ({ sessionId: e.sessionId }))
  w = Object.assign(world(on), lw)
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
const ours = (w: World) => w.logs.filter((text) => text.startsWith('kanban-live'))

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

  test('more than 300 cards go in numbered parts of one report', async ($, on) => {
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
    const line = 'kanban-live: no report reached the kanban helper (connect ECONNREFUSED 127.0.0.1:4100); this session tries again every 2 s and says so again only after a report gets through'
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
