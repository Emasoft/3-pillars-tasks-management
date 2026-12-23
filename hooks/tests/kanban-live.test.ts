// Kit tests of the kanban-live wiring (hooks/kanban-live/register.ts, TRDD-RT5X9GDC, Wire contract revision 2) through
// the plugin as it loads: the timer the session.start hook sets, the tick that reports this session to the helper, and
// the bye of the session.end hook. The helper reads the card folders itself; the mod only says that its session runs.
// The pure rules are tested in kanban-live-logic.test.ts. Every expected text, path and limit is written out, never
// built from a constant of the module, so a changed rule or limit turns these red.
//
// The world answers every $ call the plugin's mods make at a start, as ./switch-world.ts does, and the helper beneath
// them. It is a world of its own: the kit refuses a second plain hook on one event, so the switch world cannot be wrapped.
import { describe, expect, mock, test, type MockClock } from 'claude-code/testing'

import { envelopeOf } from '../switches/logic'
import { engineAnswers } from './engine-answers'
import { SLOW } from './slow'
import { HOME, PLUGIN, start } from './switch-world'

const RUN = `${HOME}/.claude/3-pillars/kanban-live/run.json`
const SWITCH_KEY = 'switch.kanban-live.report'
const RUN_TEXT = JSON.stringify({ v: 1, port: 4100, token: 'tok-1', pid: 99, started: 1 })
const URL = 'http://127.0.0.1:4100/report'
const HEADERS = { 'content-type': 'application/json', 'x-kanban-token': 'tok-1' }
const FAILED = 'kanban-live: no report reached the kanban helper (3-pillars-tasks-management: $.http.fetch: connect ECONNREFUSED 127.0.0.1:4100); this session tries again every 3 s and says so again only after a report gets through'
const STUCK = 'kanban-live: a tick has run for more than 60 s; the next one starts without waiting for it'

type Post = { url: string; headers: Record<string, string>; timeoutMs: number; body: any }
type Answer = { status: number; text: string }
type Reply = Answer | 'refuse' | 'hang'
type LiveWorld = {
  clock: MockClock
  store: Map<string, unknown>
  logs: string[]
  logSinks: string[]
  files: Map<string, string>
  env: Record<string, string | undefined>
  envReads: string[]
  session: string
  root: string
  runText: string | undefined
  /** Every $ call of a tick, in the order made: run (the run file read), root, id, switch (its store read). */
  calls: string[]
  posts: Post[]
  reply: () => Reply
  /** How long, on the clock, the next answer of each kind waits; taken once. */
  waits: Map<string, number>
}

const OK: Answer = { status: 200, text: JSON.stringify({ v: 1 }) }

function liveWorld(on: any): LiveWorld {
  const w: LiveWorld = {
    clock: mock.clock(on, { now: 10_000 }),
    store: new Map(),
    logs: [],
    logSinks: [],
    files: new Map(),
    env: { HOME, CLAUDE_PROJECT_DIR: '/work-typed' },
    envReads: [],
    session: 'sess-1',
    root: '/work',
    runText: RUN_TEXT,
    calls: [],
    posts: [],
    reply: () => OK,
    waits: new Map(),
  }
  const wait = async (kind: string): Promise<void> => {
    w.calls.push(kind)
    const ms = w.waits.get(kind) ?? 0
    w.waits.delete(kind)
    if (ms > 0) await w.clock.sleep(ms)
  }
  const answer = (name: string, value: (e: any) => unknown) => on(name, ($: any, e: any) => ({ value: value(e) }))
  on('store.get', async ($: any, e: any) => {
    if (e.key === SWITCH_KEY) await wait('switch')
    return { value: w.store.get(e.key) }
  })
  answer('store.set', (e) => void w.store.set(e.key, e.value))
  answer('store.delete', (e) => void w.store.delete(e.key))
  answer('tool.register', (e) => ({ tool: `mcp__${PLUGIN}__${e.name}` }))
  answer('command.register', (e) => ({ command: e.name }))
  on('session.id', async () => {
    await wait('id')
    return { value: w.session }
  })
  on('session.root', async () => {
    await wait('root')
    return { value: w.root }
  })
  answer('session.repo', () => null)
  answer('env.get', (e) => {
    w.envReads.push(e.name)
    return w.env[e.name]
  })
  answer('fs.stat', (e) => ({ kind: 'dir', size: 0, mtimeMs: 0, isLink: false, ...(e.resolve ? { realPath: e.path } : {}) }))
  answer('fs.write', (e) => void w.files.set(e.path, e.text))
  answer('fs.exists', (e) => (e.path === RUN && w.runText !== undefined) || w.files.has(e.path))
  on('fs.list', ($: any, e: any) => ({ deny: `ENOENT: no such file or directory, scandir '${e.path}'` }))
  on('fs.read', async ($: any, e: any) => {
    if (e.path === RUN) {
      await wait('run')
      return w.runText === undefined ? { deny: `ENOENT: no such file or directory, open '${RUN}'` } : { value: w.runText }
    }
    return w.files.has(e.path) ? { value: w.files.get(e.path) } : { deny: `ENOENT: no such file or directory, open '${e.path}'` }
  })
  answer('ui.toast', () => undefined)
  answer('ui.log', (e) => {
    w.logs.push(e.text)
    w.logSinks.push(String(e.to))
  })
  answer('ui.open', () => ({ isPlaced: true }))
  answer('ui.close', () => undefined)
  answer('ui.panes', () => [])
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

const report = (instance: string, bye = false) => ({ v: 1, instance, root: '/work', projectDir: '/work-typed', configDir: `${HOME}/.claude`, bye })
const tick = async (w: LiveWorld): Promise<void> => {
  await w.clock.advance(3_000)
  await w.clock.settle()
}
const last = (w: LiveWorld) => w.posts[w.posts.length - 1]
const bodies = (w: LiveWorld) => w.posts.map((post) => post.body)
const ours = (w: LiveWorld) => w.logs.filter((text) => text.startsWith('kanban-live'))
const count = (w: LiveWorld, kind: string) => w.calls.filter((call) => call === kind).length
const end = ($: any, reason: string, sessionId = 'sess-1') => $.session.end({ reason, sessionId, resume: { id: sessionId } } as any)

/**
 * A switch flipped in the store is read through its signed envelope, and checking that hashes with crypto.subtle, which
 * is no $ call: at a host load of 190 settle() returned before the tick had read it (two runs of three). So a test waits
 * for what a tick sends, as debug-log.test.ts does: each look lets the event loop run, and every 200th moves the clock
 * to the next tick, for a tick that found the slow one still running and passed; running out of looks fails the test,
 * naming what it waited for.
 */
async function until(w: LiveWorld, what: string, holds: () => boolean): Promise<void> {
  for (let look = 0; look < 2000; look++) {
    if (holds()) return
    await w.clock.advance(look % 200 === 199 ? 3_000 : 0)
  }
  throw new Error(`timed out waiting until ${what}`)
}

describe('kanban-live, the tick', () => {
  test('every 3 s one report: the instance, the session root, CLAUDE_PROJECT_DIR and the config folder', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await w.clock.advance(2_999)
    await w.clock.settle()
    expect(w.posts).toEqual([])
    await w.clock.advance(1)
    await w.clock.settle()
    expect(w.posts).toEqual([{ url: URL, headers: HEADERS, timeoutMs: 3000, body: report('sess-1') }])
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1')])
    expect(ours(w)).toEqual([])
  })

  test('the config folder and CLAUDE_PROJECT_DIR are read once; the root and the id at every tick', SLOW, async ($, on) => {
    const w = liveWorld(on)
    delete w.env.CLAUDE_PROJECT_DIR
    await start($)
    const before = w.envReads.length
    // The switches start reads every switch once; only the ticks' calls are counted.
    w.calls.splice(0)
    await tick(w)
    await tick(w)
    await tick(w)
    expect(w.envReads.slice(before).filter((name) => name === 'CLAUDE_PROJECT_DIR')).toEqual(['CLAUDE_PROJECT_DIR'])
    expect(w.envReads.slice(before).filter((name) => name === 'CLAUDE_CONFIG_DIR')).toEqual(['CLAUDE_CONFIG_DIR'])
    expect([count(w, 'root'), count(w, 'id'), count(w, 'run'), count(w, 'switch')]).toEqual([3, 3, 3, 3])
    w.root = '/elsewhere'
    await tick(w)
    expect(last(w)?.body).toEqual({ v: 1, instance: 'sess-1', root: '/elsewhere', projectDir: '', configDir: `${HOME}/.claude`, bye: false })
  })

  test('the switch, the run file, the root and the id are asked in one round', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    w.waits.set('switch', 1_000)
    await tick(w)
    // The switch read is still waiting: the other three were asked beside it, not after it.
    expect([...new Set(w.calls)].sort()).toEqual(['id', 'root', 'run', 'switch'])
    expect(w.posts).toEqual([])
    await w.clock.advance(1_000)
    await w.clock.settle()
    expect(bodies(w)).toEqual([report('sess-1')])
  })

  test('with no run file nothing is sent and nothing is logged', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.runText = undefined
    await start($)
    await tick(w)
    await tick(w)
    expect(w.posts).toEqual([])
    expect(ours(w)).toEqual([])
    w.runText = RUN_TEXT
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1')])
  })

  test('switched off: one bye, then nothing is sent; on again the reports go on, and off again one more bye', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await tick(w)
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 20_000))
    await tick(w)
    await until(w, 'the bye was sent', () => w.posts.length === 2)
    await tick(w)
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1', true)])
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, true, 30_000))
    await tick(w)
    await until(w, 'the report was sent', () => w.posts.length === 3)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1', true), report('sess-1')])
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 40_000))
    await tick(w)
    await until(w, 'the second bye was sent', () => w.posts.length === 4)
    await tick(w)
    await tick(w)
    expect(bodies(w).slice(3)).toEqual([report('sess-1', true)])
  })

  test('a failed bye is tried again at the next tick and logged once; answered 200, it is not sent again', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await tick(w)
    w.reply = () => 'refuse'
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 20_000))
    await tick(w)
    await until(w, 'the bye was sent', () => w.posts.length === 2)
    await tick(w)
    await until(w, 'the bye was tried again', () => w.posts.length === 3)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1', true), report('sess-1', true)])
    expect(ours(w)).toEqual([FAILED])
    w.reply = () => OK
    await tick(w)
    await until(w, 'the bye was answered', () => w.posts.length === 4)
    await tick(w)
    await tick(w)
    expect(bodies(w).slice(3)).toEqual([report('sess-1', true)])
    expect(ours(w)).toEqual([FAILED])
  })

  test('switched off from the start: exactly one bye to the helper, and one more to each new helper', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 5_000))
    await start($)
    await tick(w)
    await until(w, 'the bye was sent', () => w.posts.length === 1)
    await tick(w)
    await tick(w)
    expect(w.posts).toEqual([{ url: URL, headers: HEADERS, timeoutMs: 3000, body: report('sess-1', true) }])
    // The helper started again on the same port: a new token is a new helper.
    w.runText = JSON.stringify({ v: 1, port: 4100, token: 'tok-2', pid: 98, started: 2 }) // ubs:ignore -- a made-up token, the run file of a second helper in the test world
    await tick(w)
    await until(w, 'the bye to the second helper was sent', () => w.posts.length === 2)
    await tick(w)
    // Another port is a new helper too.
    w.runText = JSON.stringify({ v: 1, port: 4200, token: 'tok-2', pid: 97, started: 3 }) // ubs:ignore -- a made-up token, the run file of a third helper in the test world
    await tick(w)
    await until(w, 'the bye to the third helper was sent', () => w.posts.length === 3)
    await tick(w)
    await tick(w)
    const second = { ...HEADERS, 'x-kanban-token': 'tok-2' } // ubs:ignore -- the made-up token of the helpers above
    expect(w.posts.slice(1)).toEqual([
      { url: URL, headers: second, timeoutMs: 3000, body: report('sess-1', true) },
      { url: 'http://127.0.0.1:4200/report', headers: second, timeoutMs: 3000, body: report('sess-1', true) },
    ])
    expect(ours(w)).toEqual([])
  })

  test('switched off with no helper running, nothing is sent', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.runText = undefined
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 5_000))
    await start($)
    await tick(w)
    await tick(w)
    expect(w.posts).toEqual([])
    expect(ours(w)).toEqual([])
  })

  test('switched off, a /clear sends one bye for the new id', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.store.set(SWITCH_KEY, await envelopeOf(SWITCH_KEY, false, 5_000))
    await start($)
    await tick(w)
    await until(w, 'the bye was sent', () => w.posts.length === 1)
    await end($, 'clear')
    w.session = 'sess-2'
    await tick(w)
    await until(w, 'the bye of the new id was sent', () => w.posts.length === 2)
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1', true), report('sess-2', true)])
  })

  test('after /clear the old instance says bye first, then the new one reports', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await tick(w)
    w.session = 'sess-2'
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1', true), report('sess-2')])
    await tick(w)
    expect(bodies(w).slice(3)).toEqual([report('sess-2')])
  })
})

describe('kanban-live, failures', () => {
  test('an unreachable helper is logged once to the debug log, and again only after a report got through', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.reply = () => 'refuse'
    await start($)
    await tick(w)
    await tick(w)
    await tick(w)
    expect(w.posts).toHaveLength(3)
    expect(ours(w)).toEqual([FAILED])
    expect(w.logSinks[w.logs.indexOf(FAILED)]).toBe('debug')
    w.reply = () => OK
    await tick(w)
    w.reply = () => 'refuse'
    await tick(w)
    expect(ours(w)).toEqual([FAILED, FAILED])
  })

  test('a status other than 200 is a failure', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.reply = () => ({ status: 401, text: 'Wrong token.\n' })
    await start($)
    await tick(w)
    expect(ours(w)).toEqual(['kanban-live: no report reached the kanban helper (status 401); this session tries again every 3 s and says so again only after a report gets through'])
  })

  test('a report with no answer is given up after 3 s, and the reports go on', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.reply = () => 'hang'
    await start($)
    await tick(w)
    await w.clock.advance(3_000)
    await w.clock.settle()
    expect(ours(w)).toEqual(['kanban-live: no report reached the kanban helper (no answer within 3000 ms); this session tries again every 3 s and says so again only after a report gets through'])
    w.reply = () => OK
    const posts = w.posts.length
    await tick(w)
    await tick(w)
    expect(w.posts.length > posts).toBe(true)
  })

  test('ticks never overlap; one stuck for 60 s is passed over, and when it ends at last it sends nothing', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    // The first tick's root read answers 70 s late.
    w.waits.set('root', 70_000)
    await tick(w)
    await w.clock.advance(57_000)
    await w.clock.settle()
    expect([count(w, 'root'), w.posts.length]).toEqual([1, 0])
    // 60 s after it started, the next tick takes over and reports.
    await tick(w)
    expect([count(w, 'root'), w.posts.length]).toEqual([2, 1])
    expect(ours(w)).toEqual([STUCK])
    // The stuck tick ends at 70 s; every tick since sent its report, and the stuck one none.
    await w.clock.advance(15_000)
    await w.clock.settle()
    expect(w.posts.length).toBe(count(w, 'root') - 1)
    expect(bodies(w).every((body) => body.bye === false)).toBe(true)
  })
})

describe('kanban-live, the end of a session', () => {
  test('the session end sends one bye, waits for it at most 1 s, and stops the timer', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await tick(w)
    w.reply = () => 'hang'
    let ended = false
    void end($, 'prompt_input_exit').then(() => (ended = true))
    await w.clock.settle()
    expect(last(w)).toEqual({ url: URL, headers: HEADERS, timeoutMs: 1000, body: report('sess-1', true) })
    await w.clock.advance(999)
    await w.clock.settle()
    expect(ended).toBe(false)
    await w.clock.advance(1)
    await w.clock.settle()
    expect(ended).toBe(true)
    // No root, run file or id is read for the bye, and no tick runs after it.
    const calls = w.calls.length
    const posts = w.posts.length
    await tick(w)
    await tick(w)
    expect([w.calls.length, w.posts.length]).toEqual([calls, posts])
  })

  test('a /clear end says bye once, and the timer goes on under the new id with no second bye', SLOW, async ($, on) => {
    const w = liveWorld(on)
    await start($)
    await tick(w)
    await end($, 'clear')
    w.session = 'sess-2'
    await tick(w)
    expect(bodies(w)).toEqual([report('sess-1'), report('sess-1', true), report('sess-2')])
  })

  test('a session that reported nothing sends no bye', SLOW, async ($, on) => {
    const w = liveWorld(on)
    w.runText = undefined
    await start($)
    await tick(w)
    await end($, 'prompt_input_exit')
    expect(w.posts).toEqual([])
  })
})
