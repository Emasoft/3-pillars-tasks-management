// TRDD-RT5X9GDC: the helper of the realtime kanban page, driven as a real process over loopback against the card's wire contract.
import { test, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const SERVER = path.join(ROOT, 'scripts', 'realtime-kanban', 'server.mjs')
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
const temps = []
const children = []
const sockets = []

afterEach(async () => {
  for (const s of sockets.splice(0)) s.destroy()
  for (const c of children.splice(0)) {
    if (c.exitCode === null && c.signalCode === null) {
      c.kill('SIGKILL')
      await new Promise((done) => c.once('exit', done))
    }
  }
  for (const t of temps.splice(0)) fs.rmSync(t, { recursive: true, force: true })
})

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))
// Generous: a loaded host can take seconds just to start Node.
async function until(check, what, ms = 40000) {
  const end = Date.now() + ms
  for (;;) {
    const value = await check()
    if (value) return value
    assert.ok(Date.now() < end, `timed out waiting for ${what}`)
    await sleep(20)
  }
}

function call(port, { method = 'GET', path: route = '/', headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: route, headers, agent: false }, (res) => {
      let text = ''
      res.setEncoding('utf8')
      res.on('data', (d) => { text += d })
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }))
      res.on('error', reject)
    })
    req.on('error', reject)
    req.end(body)
  })
}

async function start(extra = {}) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-server-'))
  temps.push(temp)
  const web = path.join(temp, 'web')
  fs.mkdirSync(web)
  fs.writeFileSync(path.join(web, 'index.html'), '<!doctype html><title>k</title>')
  fs.writeFileSync(path.join(web, 'app.js'), '// js')
  fs.writeFileSync(path.join(web, 'app.css'), '/* css */')
  const env = { ...process.env, CLAUDE_CONFIG_DIR: path.join(temp, 'config'), THREEP_KANBAN_WEB_DIR: web, ...extra }
  const child = spawn(process.execPath, [SERVER], { env, stdio: ['ignore', 'ignore', 'inherit'] })
  children.push(child)
  const file = path.join(env.CLAUDE_CONFIG_DIR, '3-pillars', 'kanban-live', 'run.json')
  const run = await until(() => fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8')), 'the run file')
  const h = { child, file, run, port: run.port }
  h.token = (method, route, body) => call(run.port, { method, path: route, headers: { 'x-kanban-token': run.token, 'content-type': 'application/json' }, body })
  h.nonce = async () => JSON.parse((await h.token('POST', '/nonce')).text).nonce
  h.cookie = async () => {
    const res = await call(run.port, { path: `/?n=${await h.nonce()}` })
    assert.equal(res.status, 302, res.text)
    return res.headers['set-cookie'][0].split(';')[0]
  }
  h.report = async (over = {}) => {
    const res = await h.token('POST', '/report', JSON.stringify(body(over)))
    assert.equal(res.status, 200, res.text)
    return JSON.parse(res.text).commands
  }
  h.health = async () => JSON.parse((await h.token('GET', '/health')).text)
  h.page = async () => page(run.port, await h.cookie())
  return h
}

let seq = 0
const body = (over = {}) => ({
  v: 1, instance: 'one', project: { key: 'k1', name: 'proj' }, seq: ++seq, full: false, part: 1, parts: 1, cards: [], gone: [], bye: false, ...over,
})
const card = (id, column = 'todo', over = {}) => ({ id, scope: 'project', column, title: `card ${id}`, taskType: 'feature', created: '20261222_120000', ...over })
const gone = (id) => ({ id, scope: 'project' })
const key = (id) => `k1/project/${id}`

async function page(port, cookie) {
  const events = []
  let raw = ''
  let buffer = ''
  const res = await new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, path: '/events', headers: { cookie }, agent: false }, resolve)
    req.on('error', reject)
    req.end()
    sockets.push(req)
  })
  res.setEncoding('utf8')
  res.on('error', () => {})
  res.on('data', (d) => {
    raw += d
    buffer += d
    for (let at = buffer.indexOf('\n\n'); at !== -1; at = buffer.indexOf('\n\n')) {
      const block = buffer.slice(0, at)
      buffer = buffer.slice(at + 2)
      const event = /^event: (.*)$/m.exec(block)?.[1]
      if (event) events.push({ event, data: JSON.parse(/^data: (.*)$/m.exec(block)[1]) })
    }
  })
  return {
    res,
    raw: () => raw,
    close: () => res.destroy(),
    // Consumes events in order, so a test also sees that nothing unexpected was sent in between.
    next: async (name) => {
      const found = await until(() => events.shift(), `event ${name}`)
      assert.equal(found.event, name, JSON.stringify(found.data))
      return found.data
    },
  }
}
const columns = (data) => Object.fromEntries(data.upsert.map((c) => [c.id, c.column]))

test('run file has mode 0600 in a 0700 folder and holds the contract fields', async () => {
  const h = await start()
  assert.equal(fs.statSync(h.file).mode & 0o777, 0o600)
  assert.equal(fs.statSync(path.dirname(h.file)).mode & 0o777, 0o700)
  assert.equal(h.run.v, 1)
  assert.equal(h.run.pid, h.child.pid)
  assert.match(h.run.token, /^[0-9a-f]{64}$/)
  assert.ok(h.run.started)
})

test('hello carries the 27 columns in board order, taken from the two source constants', async () => {
  const list = (file, name) => {
    const source = fs.readFileSync(path.join(ROOT, 'src', ...file), 'utf8')
    const found = new RegExp(`export const ${name}[^=]*= \\[([^\\]]*)\\]`).exec(source)
    assert.ok(found, `${name} not found`)
    return [...found[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1])
  }
  const board = list(['types', 'task.ts'], 'DEFAULT_STATUSES')
  const bracket = list(['lib', 'trdd-vocabulary.ts'], 'BRACKET_COLUMNS')
  const h = await start()
  const hello = await (await h.page()).next('hello')
  assert.equal(hello.v, 1)
  assert.equal(hello.columns.length, 27)
  assert.deepEqual(hello.columns, ['proposal', 'planned', ...board, 'refused', 'completed', 'cancelled'])
  assert.deepEqual([...hello.columns].sort(), [...board, ...bracket].sort())
})

test('refuses a foreign Host or Origin, OPTIONS, unknown routes, missing cookie and bad token', async () => {
  const h = await start()
  const { port } = h
  for (const host of ['evil.example', `127.0.0.1:${port + 1}`, '127.0.0.1']) {
    assert.equal((await call(port, { path: '/health', headers: { host, 'x-kanban-token': h.run.token } })).status, 403, host)
  }
  for (const origin of ['http://evil.example', 'null', `https://127.0.0.1:${port}`]) {
    assert.equal((await call(port, { path: '/health', headers: { origin, 'x-kanban-token': h.run.token } })).status, 403, origin)
  }
  const own = { origin: `http://127.0.0.1:${port}`, 'x-kanban-token': h.run.token }
  assert.equal((await call(port, { path: '/health', headers: own })).status, 200)
  assert.equal((await call(port, { path: '/health', headers: { host: `localhost:${port}`, 'x-kanban-token': h.run.token } })).status, 200)
  assert.equal((await call(port, { method: 'OPTIONS', path: '/report' })).status, 405)
  for (const [method, route] of [['GET', '/nope'], ['GET', '/report'], ['POST', '/'], ['GET', '/web/app.js'], ['GET', '/../server.mjs']]) {
    assert.equal((await h.token(method, route)).status, 404, `${method} ${route}`)
  }
  for (const route of ['/', '/app.js', '/app.css', '/events']) {
    for (const headers of [{}, { cookie: `kanban_${port}=${'0'.repeat(64)}` }, { 'x-kanban-token': h.run.token }]) {
      const res = await call(port, { path: route, headers })
      assert.equal(res.status, 403, route)
      assert.equal(res.text.trim().split('\n').length, 1)
      assert.match(res.text, /\/show-realtime-kanban/)
    }
  }
  for (const [method, route] of [['GET', '/health'], ['POST', '/nonce'], ['POST', '/report']]) {
    for (const headers of [{}, { 'x-kanban-token': 'short' }, { 'x-kanban-token': '0'.repeat(64) }]) {
      assert.equal((await call(port, { method, path: route, headers })).status, 401, route)
    }
  }
})

test('serves only the fixed page files, with the security headers, to a cookie holder', async () => {
  const h = await start()
  const cookie = await h.cookie()
  assert.ok(cookie.startsWith(`kanban_${h.port}=`))
  for (const [route, type] of [['/', 'text/html'], ['/app.js', 'text/javascript'], ['/app.css', 'text/css']]) {
    const res = await call(h.port, { path: route, headers: { cookie } })
    assert.equal(res.status, 200, route)
    assert.ok(res.headers['content-type'].startsWith(type), res.headers['content-type'])
    assert.equal(res.headers['x-content-type-options'], 'nosniff')
    assert.equal(res.headers['cache-control'], 'no-store')
    assert.equal(res.headers['content-security-policy'], CSP)
  }
})

test('a nonce works once and its cookie is HttpOnly and SameSite=Strict', async () => {
  const h = await start()
  const nonce = await h.nonce()
  const first = await call(h.port, { path: `/?n=${nonce}` })
  assert.equal(first.status, 302)
  assert.equal(first.headers.location, '/')
  assert.match(first.headers['set-cookie'][0], /; HttpOnly; SameSite=Strict/)
  assert.equal((await call(h.port, { path: `/?n=${nonce}` })).status, 403)
})

test('an expired nonce is refused', async () => {
  const h = await start({ THREEP_KANBAN_NONCE_MS: '200' })
  const late = await h.nonce()
  await sleep(500)
  assert.equal((await call(h.port, { path: `/?n=${late}` })).status, 403)
})

test('refuses wrong JSON with 400 and a body over 1 MiB without reading it all', async () => {
  const h = await start()
  const bad = [
    'not json', '[]', 'null', JSON.stringify(body({ v: 2 })), JSON.stringify(body({ instance: '' })), JSON.stringify(body({ instance: 'x'.repeat(201) })),
    JSON.stringify(body({ project: null })), JSON.stringify(body({ seq: 'a' })), JSON.stringify(body({ full: 'yes' })), JSON.stringify(body({ part: 2 })),
    JSON.stringify(body({ part: 0 })), JSON.stringify(body({ cards: {} })), JSON.stringify(body({ gone: null })), JSON.stringify(body({ bye: 1 })),
    JSON.stringify(body({ cards: Array.from({ length: 301 }, () => card('AAAAAAAA')) })),
  ]
  for (const text of bad) assert.equal((await h.token('POST', '/report', text)).status, 400, text.slice(0, 120))
  // The helper may answer 413 or cut the connection while the client is still writing.
  const big = await h.token('POST', '/report', 'x'.repeat(2 * 1024 * 1024)).then((r) => r.status, (e) => e.code)
  assert.ok([413, 'ECONNRESET', 'EPIPE'].includes(big), String(big))
  assert.equal((await h.health()).instances.length, 0)
})

test('one bad card is dropped, not the report, and long strings are capped at 200', async () => {
  const h = await start()
  const p = await h.page()
  await p.next('hello')
  await h.report({
    cards: [
      card('AAAAAAAA', '', { title: 't'.repeat(500) }), card('bad-id'), card('BBBBBBBB', 'todo', { scope: 'user' }), null,
      card('CCCCCCCC', 'todo', { title: 7 }), card('DDDDDDDD', 'not_a_column', { title: '\u{1F600}'.repeat(300) }),
    ],
  })
  const data = await p.next('cards')
  assert.deepEqual(columns(data), { AAAAAAAA: '', DDDDDDDD: 'not_a_column' })
  assert.equal(data.upsert[0].title.length, 200)
  assert.equal(data.upsert[1].title, '\u{1F600}'.repeat(200))
  assert.deepEqual(data.upsert[0].project, { key: 'k1', name: 'proj' })
  assert.equal(data.upsert[0].k, key('AAAAAAAA'))
})

test('two instances share one project: a card stays until its last owner leaves; a move and gone reach the page', async () => {
  const h = await start()
  const p = await h.page()
  await p.next('hello')
  await h.report({ instance: 'one', cards: [card('AAAAAAAA'), card('BBBBBBBB')] })
  assert.deepEqual(columns(await p.next('cards')), { AAAAAAAA: 'todo', BBBBBBBB: 'todo' })
  assert.deepEqual((await p.next('instances')).instances, [{ id: 'one', project: { key: 'k1', name: 'proj' }, cards: 2 }])
  await h.report({ instance: 'two', cards: [card('AAAAAAAA')] })
  assert.deepEqual((await p.next('instances')).instances.map((i) => [i.id, i.cards]), [['one', 2], ['two', 1]])
  // Unchanged reports and heartbeats send nothing: the next event is the move.
  await h.report({ instance: 'one', cards: [card('AAAAAAAA')] })
  await h.report({ instance: 'two' })
  await h.report({ instance: 'two', cards: [card('AAAAAAAA', 'dev')] })
  assert.deepEqual(columns(await p.next('cards')), { AAAAAAAA: 'dev' })
  // gone is applied before cards, so a card in both lists stays.
  await h.report({ instance: 'one', gone: [gone('BBBBBBBB')], cards: [card('BBBBBBBB')] })
  await h.report({ instance: 'one', gone: [gone('BBBBBBBB'), gone('AAAAAAAA'), { id: 'x', scope: 'no' }] })
  assert.deepEqual(await p.next('cards'), { upsert: [], remove: [key('BBBBBBBB')] })
  assert.deepEqual((await p.next('instances')).instances.map((i) => [i.id, i.cards]), [['one', 0], ['two', 1]])
  await h.report({ instance: 'one', bye: true })
  assert.deepEqual((await p.next('instances')).instances.map((i) => i.id), ['two'])
  await h.report({ instance: 'two', bye: true })
  assert.deepEqual(await p.next('cards'), { upsert: [], remove: [key('AAAAAAAA')] })
  assert.deepEqual(await p.next('instances'), { instances: [] })
})

test('a multi-part full report replaces the set only once every part arrived, in any order', async () => {
  const h = await start()
  await h.report({ full: true, cards: [card('OLD00000'), card('KEEP0000')] })
  const p = await h.page()
  assert.equal((await p.next('hello')).cards.length, 2)
  // Never completed: the next full report with another seq discards it.
  await h.report({ full: true, seq: 500, part: 1, parts: 2, cards: [card('LOST0000')] })
  await h.report({ full: true, seq: 501, part: 2, parts: 2, cards: [card('NEW00002', 'plan')] })
  // A delta between two parts survives the replacement.
  await h.report({ seq: 502, cards: [card('KEEP0000', 'dev'), card('MID00000')] })
  const delta = await p.next('cards')
  assert.deepEqual(columns(delta), { KEEP0000: 'dev', MID00000: 'todo' })
  await p.next('instances')
  await h.report({ full: true, seq: 501, part: 1, parts: 2, cards: [card('KEEP0000'), card('NEW00001')] })
  const data = await p.next('cards')
  assert.deepEqual(columns(data), { NEW00001: 'todo', NEW00002: 'plan' })
  assert.deepEqual(data.remove, [key('OLD00000')])
  assert.deepEqual((await p.next('instances')).instances.map((i) => i.cards), [4])
  const hello = await (await h.page()).next('hello')
  assert.deepEqual(hello.cards.map((c) => c.id).sort(), ['KEEP0000', 'MID00000', 'NEW00001', 'NEW00002'])
  assert.equal(hello.cards.find((c) => c.id === 'KEEP0000').column, 'dev')
})

test('snapshot is commanded for every live instance on page connect, and for an unknown instance that sends a delta', async () => {
  const h = await start()
  const snapshot = [{ cmd: 'snapshot' }]
  assert.deepEqual(await h.report({ instance: 'one' }), snapshot)
  assert.deepEqual(await h.report({ instance: 'one' }), [])
  assert.deepEqual(await h.report({ instance: 'two', full: true }), [])
  assert.deepEqual(await h.report({ instance: 'stranger', bye: true }), [])
  await (await h.page()).next('hello')
  assert.deepEqual(await h.report({ instance: 'one' }), snapshot)
  assert.deepEqual(await h.report({ instance: 'one' }), [])
  assert.deepEqual(await h.report({ instance: 'two' }), snapshot)
})

test('a silent instance is dropped with its cards after the timeout, and keep-alive comments flow', async () => {
  const h = await start({ THREEP_KANBAN_INSTANCE_TIMEOUT_MS: '600', THREEP_KANBAN_KEEPALIVE_MS: '100' })
  const p = await h.page()
  await p.next('hello')
  await h.report({ cards: [card('AAAAAAAA')] })
  await p.next('cards')
  await p.next('instances')
  assert.deepEqual(await p.next('cards'), { upsert: [], remove: [key('AAAAAAAA')] })
  assert.deepEqual(await p.next('instances'), { instances: [] })
  await until(() => /^:/m.test(p.raw()), 'a comment line')
})

test('limits: the 65th instance and the 17th page are refused', async () => {
  const h = await start()
  for (let i = 0; i < 64; i++) await h.report({ instance: `i${i}` })
  assert.equal((await h.token('POST', '/report', JSON.stringify(body({ instance: 'over' })))).status, 429)
  assert.equal((await h.health()).instances.length, 64)
  const cookie = await h.cookie()
  for (let i = 0; i < 16; i++) await (await page(h.port, cookie)).next('hello')
  assert.equal((await call(h.port, { path: '/events', headers: { cookie } })).status, 429)
})

test('a page that stops reading is closed once its socket backs up', async () => {
  const h = await start()
  const cookie = await h.cookie()
  const socket = net.connect(h.port, '127.0.0.1')
  sockets.push(socket)
  socket.on('error', () => {})
  await new Promise((done) => socket.once('connect', done))
  socket.pause()
  socket.write(`GET /events HTTP/1.1\r\nHost: 127.0.0.1:${h.port}\r\nCookie: ${cookie}\r\n\r\n`)
  await until(async () => (await h.health()).pages === 1, 'the page')
  const title = 't'.repeat(200)
  for (let round = 0; round < 400 && (await h.health()).pages === 1; round++) {
    const column = round % 2 ? 'dev' : 'todo'
    await h.report({ cards: Array.from({ length: 300 }, (_, i) => card(`C${String(i).padStart(7, '0')}`, column, { title })) })
  }
  assert.equal((await h.health()).pages, 0)
})

test('exits after the idle time with no page, and not while a page is open', async () => {
  const lonely = await start({ THREEP_KANBAN_IDLE_MS: '3000' })
  await until(() => lonely.child.exitCode !== null, 'the idle exit')
  assert.equal(lonely.child.exitCode, 0)
  assert.ok(!fs.existsSync(lonely.file))
  const h = await start({ THREEP_KANBAN_IDLE_MS: '6000' })
  const p = await h.page()
  await p.next('hello')
  await sleep(7000)
  assert.equal(h.child.exitCode, null)
  p.close()
  await until(() => h.child.exitCode !== null, 'the exit after the last page closed')
  assert.ok(!fs.existsSync(h.file))
})

for (const signal of ['SIGTERM', 'SIGINT']) {
  test(`${signal} removes the run file`, { skip: process.platform === 'win32' }, async () => {
    const h = await start()
    h.child.kill(signal)
    await until(() => h.child.exitCode !== null, 'the exit')
    assert.equal(h.child.exitCode, 0)
    assert.ok(!fs.existsSync(h.file))
  })
}

test('keeps a run file that another pid has taken over', { skip: process.platform === 'win32' }, async () => {
  const h = await start()
  fs.writeFileSync(h.file, JSON.stringify({ ...h.run, pid: process.pid }))
  h.child.kill('SIGTERM')
  await until(() => h.child.exitCode !== null, 'the exit')
  assert.ok(fs.existsSync(h.file))
})
