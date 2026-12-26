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
import { blockersOf, headerOf, locate } from '../scripts/realtime-kanban/projects.mjs'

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

/** Ports that nobody holds now. Never the ones of the user, whose own helper may be running. */
async function freePorts(count = 1) {
  const servers = await Promise.all(Array.from({ length: count }, () => new Promise((done) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => done(s))
  })))
  const ports = servers.map((s) => s.address().port)
  await Promise.all(servers.map((s) => new Promise((done) => s.close(done))))
  return ports
}

async function start(extra = {}) {
  const temp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), '3p-kanban-server-'))
  temps.push(temp)
  const web = path.join(temp, 'web')
  fs.mkdirSync(web)
  fs.writeFileSync(path.join(web, 'index.html'), '<!doctype html><title>k</title>')
  fs.writeFileSync(path.join(web, 'app.js'), '// js')
  fs.writeFileSync(path.join(web, 'app.css'), '/* css */')
  for (const name of ['glow', 'halo', 'logic', 'markdown', 'viewer']) fs.writeFileSync(path.join(web, `${name}.js`), '// js')
  // HOME too: the search for a project stops at the home folder.
  const env = { ...process.env, HOME: temp, THREEP_KANBAN_HOME: temp, CLAUDE_CONFIG_DIR: path.join(temp, 'config'), THREEP_KANBAN_WEB_DIR: web, THREEP_KANBAN_PORTS: String(await freePorts()), ...extra }
  const child = spawn(process.execPath, [SERVER], { env, stdio: ['ignore', 'ignore', 'inherit'] })
  children.push(child)
  const file = path.join(env.CLAUDE_CONFIG_DIR, '3-pillars', 'kanban-live', 'run.json')
  // A helper that was killed leaves its own behind.
  const run = await until(() => {
    const found = fs.existsSync(file) && JSON.parse(fs.readFileSync(file, 'utf8'))
    return found.pid === child.pid && found
  }, 'the run file')
  const h = { child, file, run, port: run.port, temp, env }
  h.body = (over = {}) => ({ v: 1, instance: 'one', root: path.join(temp, 'proj'), projectDir: '', configDir: env.CLAUDE_CONFIG_DIR, bye: false, ...over })
  // A card file, replaced in one step as the CLIs do.
  h.write = (id, column = 'todo', { at = 'proj/design/tasks', title = `card ${id}`, suffix = '', head = [], body = '# body' } = {}) => {
    const file = path.join(temp, at, `TRDD-20261222_120000+0100-${id}-slug${suffix}.md`)
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(`${file}.tmp`, `---\ntrdd-id: ${id}\ntitle: ${title}\ncolumn: ${column}\ntask-type: feature\n${head.map((l) => `${l}\n`).join('')}---\n\n${body}\ncolumn: not-this\n`)
    fs.renameSync(`${file}.tmp`, file)
    return file
  }
  h.token = (method, route, body) => call(run.port, { method, path: route, headers: { 'x-kanban-token': run.token, 'content-type': 'application/json' }, body })
  h.open = async (id, configDir = env.CLAUDE_CONFIG_DIR) => JSON.parse((await h.token('POST', '/open', JSON.stringify({ v: 1, id, configDir }))).text)
  h.nonce = async () => (await h.open('test')).nonce
  // One address for all pages of a test: the helper gives a second one only when no page is open.
  let cookie = null
  h.cookie = () => cookie ??= (async () => {
    const res = await call(run.port, { path: `/?n=${await h.nonce()}` })
    assert.equal(res.status, 302, res.text)
    return res.headers['set-cookie'][0].split(';')[0]
  })()
  h.report = async (over = {}) => {
    const res = await h.token('POST', '/report', JSON.stringify(h.body(over)))
    assert.equal(res.status, 200, res.text)
    assert.deepEqual(JSON.parse(res.text), { v: 1 })
  }
  h.health = async () => JSON.parse((await h.token('GET', '/health')).text)
  h.page = async () => page(run.port, await h.cookie())
  return h
}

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
const columns = (cards) => Object.fromEntries(cards.map((c) => [c.id, c.column]))
const ids = (keys) => keys.map((k) => k.split('/').at(-1)).sort()
const counts = (data) => data.instances.map((i) => [i.id, i.project.name, i.cards])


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
  for (const route of ['/', '/app.js', '/app.css', '/events', '/card?k=x']) {
    for (const headers of [{}, { cookie: `kanban_${port}=${'0'.repeat(64)}` }, { 'x-kanban-token': h.run.token }]) {
      const res = await call(port, { path: route, headers })
      assert.equal(res.status, 403, route)
      assert.equal(res.text.trim().split('\n').length, 1)
      assert.match(res.text, /\/show-realtime-kanban/)
    }
  }
  for (const [method, route] of [['GET', '/health'], ['POST', '/open'], ['POST', '/report']]) {
    for (const headers of [{}, { 'x-kanban-token': 'short' }, { 'x-kanban-token': '0'.repeat(64) }]) {
      assert.equal((await call(port, { method, path: route, headers })).status, 401, route)
    }
  }
})

test('serves only the fixed page files, with the security headers, to a cookie holder', async () => {
  const h = await start()
  const cookie = await h.cookie()
  assert.ok(cookie.startsWith(`kanban_${h.port}=`))
  for (const [route, type] of [['/', 'text/html'], ['/app.css', 'text/css'],
    ...['app', 'glow', 'halo', 'logic', 'markdown', 'viewer'].map((name) => [`/${name}.js`, 'text/javascript'])]) {
    const res = await call(h.port, { path: route, headers: { cookie } })
    assert.equal(res.status, 200, route)
    assert.ok(res.headers['content-type'].startsWith(type), res.headers['content-type'])
    assert.equal(res.headers['x-content-type-options'], 'nosniff')
    assert.equal(res.headers['cache-control'], 'no-store')
    assert.equal(res.headers['content-security-policy'], CSP)
  }
})

test('every script the page loads is served', () => {
  const web = path.join(ROOT, 'scripts', 'realtime-kanban', 'web')
  const served = [...fs.readFileSync(SERVER, 'utf8').matchAll(/\['app', [^\]]*\]/g)][0][0].match(/[a-z]+/g).map((name) => `${name}.js`)
  assert.deepEqual(fs.readdirSync(web).filter((name) => name.endsWith('.js')).sort(), served.sort())
})

test('a nonce works once and its cookie is HttpOnly and SameSite=Strict', async () => {
  const h = await start()
  const nonce = await h.nonce()
  const first = await call(h.port, { path: `/?n=${nonce}` })
  assert.equal(first.status, 302)
  assert.equal(first.headers.location, '/')
  assert.match(first.headers['set-cookie'][0], /; HttpOnly; SameSite=Strict/)
  assert.equal((await call(h.port, { path: `/?n=${nonce}` })).status, 403)
  // What a tab shows that the browser brought back without its cookie (TRDD-UKN30LKN).
  const back = await call(h.port, { path: '/' })
  assert.equal(back.status, 403)
  assert.match(back.text, /Close this tab and run \/show-realtime-kanban/)
})

test('an expired nonce is refused', async () => {
  const h = await start({ THREEP_KANBAN_NONCE_MS: '200' })
  const late = await h.nonce()
  await sleep(500)
  assert.equal((await call(h.port, { path: `/?n=${late}` })).status, 403)
})

test('refuses wrong JSON with 400 and a body over 1 MiB without reading it all', async () => {
  const h = await start()
  const wrong = [{ v: 2 }, { instance: '' }, { instance: 'x'.repeat(201) }, { instance: 7 }, { root: 'relative/path' }, { root: null }, { root: '/a\0b' },
    { root: `/${'x'.repeat(4096)}` }, { projectDir: 1 }, { configDir: '' }, { bye: 1 }]
  const bad = ['not json', '[]', 'null', '7', ...wrong.map((over) => JSON.stringify(h.body(over)))]
  for (const text of bad) assert.equal((await h.token('POST', '/report', text)).status, 400, text.slice(0, 120))
  for (const over of [{ v: 2 }, { id: '' }, { id: 7 }, { configDir: 'relative' }]) {
    const text = JSON.stringify({ v: 1, id: 'x', configDir: h.temp, ...over })
    assert.equal((await h.token('POST', '/open', text)).status, 400, text)
  }
  // The helper may answer 413 or cut the connection while the client is still writing.
  const big = await h.token('POST', '/report', 'x'.repeat(2 * 1024 * 1024)).then((r) => r.status, (e) => e.code)
  assert.ok([413, 'ECONNRESET', 'EPIPE'].includes(big), String(big))
  assert.equal((await h.health()).instances.length, 0)
})

test('the header: first fence only, first value of a key, quoted titles, capped text', () => {
  const read = (...lines) => headerOf(['---', ...lines, '---', 'column: body', '---'].join('\n'))
  assert.deepEqual(read('trdd-id: AAAAAAAA', 'column: dev', 'column: todo', 'title: "a: \\"b\\""', "task-type: 'it''s'"),
    { 'trdd-id': 'AAAAAAAA', column: 'dev', title: 'a: "b"', 'task-type': "it's" })
  assert.deepEqual(read('title: plain # comment', 'column: null'), { title: 'plain', column: '' })
  assert.equal(read(`title: ${'\u{1F600}'.repeat(300)}`).title, '\u{1F600}'.repeat(200))
  assert.equal(read('title: a\u001bb').title, 'a b')
  assert.equal(headerOf('\ufeff---\r\ncolumn: dev\r\n---\r\n').column, 'dev')
  assert.equal(headerOf('---\ncolumn: dev\n'), 'open')
  assert.equal(headerOf('# no header\n---\ncolumn: dev\n---\n'), null)
})

test('TRDD-6UQZQI53: a card whose header trddgrep refuses is shown as damaged, in no column, with the reason', async () => {
  const h = await start({ THREEP_KANBAN_POLL_MS: '600000' })
  const file = h.write('AAAAAAAA', 'dev')
  const healthy = fs.readFileSync(file, 'utf8')
  const put = (id, text) => {
    // Replaced in one step, as the CLIs do.
    fs.writeFileSync(`${file}.tmp`, text.replace('AAAAAAAA', id))
    fs.renameSync(`${file}.tmp`, file.replace('AAAAAAAA', id))
  }
  put('STRAY001', healthy.replace('title: card AAAAAAAA', 'title: x\n---'))
  // The rule in the text would be taken for the closing line.
  put('LOSTEND1', `${healthy.replace('\n---\n\n# body', '\n\n# body')}\n---\n`)
  put('NEVERCLO', healthy.replace('\n---\n\n# body', '\n\n# body'))
  put('ABOVE001', `<<<<<<< HEAD\n${healthy}`)
  put('NOOPEN01', healthy.replace('---\n', '----\n'))
  put('YAMLERR1', healthy.replace('task-type: feature', 'labels: [a'))
  fs.writeFileSync(path.join(path.dirname(file), 'notes.md'), 'no header')
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  const { upsert } = await p.next('cards')
  await p.next('instances')
  assert.deepEqual(columns(upsert), { AAAAAAAA: 'dev', STRAY001: '', LOSTEND1: '', NEVERCLO: '', ABOVE001: '', NOOPEN01: '', YAMLERR1: '' })
  const why = Object.fromEntries(upsert.map((c) => [c.id, c.damaged]))
  assert.match(why.STRAY001, /closed above some of its fields/)
  assert.match(why.LOSTEND1, /no closing ---/)
  assert.match(why.NEVERCLO, /no closing ---/)
  assert.match(why.ABOVE001, /does not start on line 1/)
  assert.match(why.NOOPEN01, /no opening ---/)
  assert.ok(why.YAMLERR1)
  assert.equal(why.AAAAAAAA, undefined)
  assert.ok(!JSON.stringify(upsert).includes(h.temp), 'no path may reach the page')
  // Damaged while the page is open: shown so once a second look finds the same. Repaired, it stands in its column again.
  put('AAAAAAAA', healthy.replace('\n---\n\n# body', '\n\n# body'))
  const [now] = (await p.next('cards')).upsert
  assert.deepEqual([now.id, now.column, Boolean(now.damaged)], ['AAAAAAAA', '', true])
  h.write('AAAAAAAA', 'testing')
  const [again] = (await p.next('cards')).upsert
  assert.deepEqual([again.id, again.column, again.damaged], ['AAAAAAAA', 'testing', undefined])
  // The open card shows the whole file when no header can be found.
  const cookie = await h.cookie()
  const res = await call(h.port, { path: `/card?k=${encodeURIComponent(upsert.find((c) => c.id === 'NEVERCLO').k)}`, headers: { cookie } })
  assert.equal(res.status, 200, res.text)
  assert.match(JSON.parse(res.text).body, /^---\ntrdd-id: NEVERCLO/)
})

test('a session shows its project; a move, a new card and a deleted one reach the page, and an unchanged beat sends nothing', async () => {
  // No regular scan: what arrives here was seen by the folder watch.
  const h = await start({ THREEP_KANBAN_POLL_MS: '600000' })
  h.write('AAAAAAAA')
  h.write('BBBBBBBB', 'dev')
  fs.writeFileSync(path.join(h.temp, 'proj/design/tasks/notes.md'), 'no header')
  const p = await h.page()
  assert.deepEqual((await p.next('hello')).cards, [])
  await h.report()
  assert.deepEqual(counts(await p.next('instances')), [['one', 'proj', 0]])
  const first = await p.next('cards')
  assert.deepEqual(columns(first.upsert), { AAAAAAAA: 'todo', BBBBBBBB: 'dev' })
  const [card] = first.upsert
  const { changed, k, ...rest } = card
  assert.ok(k.endsWith(`/project/${card.id}`))
  assert.ok(Math.abs(Date.now() - changed) < 60000, 'changed is when the file changed')
  // No created: in the header, so it comes from the file name.
  assert.deepEqual({ ...rest, project: card.project.name },
    { id: card.id, scope: 'project', column: card.column, title: `card ${card.id}`, taskType: 'feature', created: Date.parse('2026-12-22T12:00:00+01:00'), updated: 0, blockers: [], project: 'proj' })
  assert.ok(!JSON.stringify(first).includes(h.temp), 'no path may reach the page')
  assert.deepEqual(counts(await p.next('instances')), [['one', 'proj', 2]])
  await h.report()
  h.write('AAAAAAAA', 'dev')
  const moved = await p.next('cards')
  assert.deepEqual([columns(moved.upsert), moved.remove], [{ AAAAAAAA: 'dev' }, []])
  h.write('CCCCCCCC', 'plan')
  assert.deepEqual(columns((await p.next('cards')).upsert), { CCCCCCCC: 'plan' })
  assert.deepEqual(counts(await p.next('instances')), [['one', 'proj', 3]])
  fs.rmSync(h.write('BBBBBBBB', 'dev'))
  const gone = await p.next('cards')
  assert.deepEqual([gone.upsert, ids(gone.remove)], [[], ['BBBBBBBB']])
})

test('TRDD-AFS5HTNJ: a file that is written again with the same content did not change, and one with new content did', async () => {
  const h = await start()
  const file = h.write('AAAAAAAA')
  const old = new Date(Date.now() - 5 * 3600e3)
  fs.utimesSync(file, old, old)
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  assert.equal((await p.next('cards')).upsert[0].changed, old.getTime())
  await p.next('instances')
  // A new file with the same bytes and a new time, as a checkout of Git leaves it. The second card shows that the scan has passed.
  h.write('AAAAAAAA')
  h.write('BBBBBBBB')
  const seen = await p.next('cards')
  assert.deepEqual(columns(seen.upsert), { BBBBBBBB: 'todo' })
  await p.next('instances')
  h.write('AAAAAAAA', 'todo', { body: '# other words' })
  const [changed] = (await p.next('cards')).upsert
  assert.equal(changed.id, 'AAAAAAAA')
  assert.ok(Date.now() - changed.changed < 60000)
})

test('TRDD-AFS5HTNJ: a long card is read in pieces: a long header is whole, and a change at the very end counts', async () => {
  const h = await start()
  // The header is longer than the first look (4 KB) and than one piece (64 KB); the text is longer than what is kept (256 KB).
  const long = (end) => h.write('AAAAAAAA', 'todo', { head: [`note: ${'n'.repeat(70000)}`, 'updated: 2026-12-20T10:00:00+0100'], body: `${'text of the card\n'.repeat(20000)}${end}` })
  const file = long('one')
  const old = new Date(Date.now() - 5 * 3600e3)
  fs.utimesSync(file, old, old)
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  const [card] = (await p.next('cards')).upsert
  assert.deepEqual([card.column, card.changed, card.updated], ['todo', old.getTime(), Date.parse('2026-12-20T10:00:00+0100')])
  await p.next('instances')
  long('two')
  const [changed] = (await p.next('cards')).upsert
  assert.ok(Date.now() - changed.changed < 60000)
})

test('TRDD-LMRG2W4R: a folder watch that tells nothing does not hold a change up, without the regular scan', async () => {
  // macOS loses changes on a busy machine; here it loses all of them.
  const deaf = path.join(fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-deaf-')), 'deaf.cjs')
  temps.push(path.dirname(deaf))
  fs.writeFileSync(deaf, `require('node:fs').watch = () => Object.assign(new (require('node:events'))(), { close() {} })\n`)
  const h = await start({ THREEP_KANBAN_POLL_MS: '600000', NODE_OPTIONS: `--require ${deaf}` })
  h.write('AAAAAAAA')
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  assert.deepEqual(columns((await p.next('cards')).upsert), { AAAAAAAA: 'todo' })
  // Right after the folder was read, when macOS may not have started its watch yet.
  h.write('AAAAAAAA', 'plan')
  await p.next('instances')
  assert.deepEqual(columns((await p.next('cards')).upsert), { AAAAAAAA: 'plan' })
  // Long after the start, too.
  await sleep(7000)
  h.write('AAAAAAAA', 'dev')
  assert.deepEqual(columns((await p.next('cards')).upsert), { AAAAAAAA: 'dev' })
  // The first card in a folder that was not there.
  h.write('BBBBBBBB', 'proposal', { at: 'proj/design/proposals' })
  assert.deepEqual(columns((await p.next('cards')).upsert), { BBBBBBBB: 'proposal' })
  await p.next('instances')
  fs.rmSync(h.write('AAAAAAAA', 'dev'))
  assert.deepEqual(ids((await p.next('cards')).remove), ['AAAAAAAA'])
})

test('TRDD-AFS5HTNJ: a file that a watcher names is read alone, and a card that changes folder or goes is told once', async () => {
  const { watchProject } = await import('../scripts/realtime-kanban/projects.mjs')
  const temp = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), '3p-kanban-named-'))
  temps.push(temp)
  const [tasks, archived] = ['tasks', 'archived'].map((zone) => path.join(temp, zone))
  for (const dir of [tasks, archived]) fs.mkdirSync(dir)
  const name = (id) => `TRDD-20261222_120000+0100-${id}-slug.md`
  // In place: that leaves the time of the folder alone, so only the event can lead to the file.
  const put = (dir, id, column) => fs.writeFileSync(path.join(dir, name(id)), `---\ntrdd-id: ${id}\ntitle: ${id}\ncolumn: ${column}\n---\n`)
  for (let i = 0; i < 20; i++) put(tasks, `CARD00${String(i).padStart(2, '0')}`, 'todo')
  const real = { watch: fs.watch, stat: fs.promises.stat }
  const hears = new Map()
  let looked = []
  fs.watch = (dir, hear) => {
    hears.set(dir, hear)
    return { on() {}, close() {} }
  }
  fs.promises.stat = (file, ...rest) => {
    if (String(file).endsWith('.md')) looked.push(path.basename(file))
    return real.stat(file, ...rest)
  }
  const told = []
  let watch
  try {
    watch = watchProject({ project: { key: temp, name: 'p' }, folders: [{ scope: 'project', dir: tasks }, { scope: 'project', dir: archived }] }, 600000, (change) => told.push(change))
    await until(() => watch.cards.size === 20, 'the first scan')
    looked = []
    put(tasks, 'CARD0007', 'dev')
    hears.get(tasks)('change', name('CARD0007'))
    await until(() => told.length === 2, 'the change')
    assert.deepEqual(columns(told[1].upsert), { CARD0007: 'dev' })
    assert.deepEqual(looked, [name('CARD0007')])
    // The two halves of a move may come apart: the card is only gone when a look at every file misses it too.
    fs.renameSync(path.join(tasks, name('CARD0009')), path.join(archived, name('CARD0009')))
    put(archived, 'CARD0009', 'complete')
    hears.get(tasks)('rename', name('CARD0009'))
    await until(() => told.length === 3, 'the move')
    assert.deepEqual([columns(told[2].upsert), told[2].remove], [{ CARD0009: 'complete' }, []])
    fs.rmSync(path.join(tasks, name('CARD0011')))
    hears.get(tasks)('rename', name('CARD0011'))
    await until(() => told.length === 4, 'the deleted card')
    assert.deepEqual([told[3].upsert, ids(told[3].remove)], [[], ['CARD0011']])
    // An event that does not say which file it was: every file is looked at. A temporary file is not worth a look.
    put(tasks, 'CARD0012', 'plan')
    looked = []
    hears.get(tasks)('rename', `${name('CARD0012')}.tmp`)
    await sleep(500)
    assert.deepEqual([looked, told.length], [[], 4])
    hears.get(tasks)('change', null)
    await until(() => told.length === 5, 'the change without a name')
    assert.deepEqual(columns(told[4].upsert), { CARD0012: 'plan' })
    // Many of them, after a quiet moment and with nothing changed: they share a look at the 19 files each 0.3 s, however long they go on.
    await sleep(1500)
    looked = []
    const begin = Date.now()
    while (Date.now() - begin < 2500) {
      hears.get(tasks)('change', null)
      await sleep(10)
    }
    const looks = looked.length / 19
    assert.ok(looks >= 2 && looks <= 2 + (Date.now() - begin) / 300, `${looks} looks at each file in ${Date.now() - begin} ms`)
    assert.equal(told.length, 5)
  } finally {
    Object.assign(fs, { watch: real.watch })
    fs.promises.stat = real.stat
    watch?.stop()
  }
})

test('a project carries its repository from the Git remote, in a worktree too, and never a password of its address', async () => {
  const h = await start()
  const config = (dir, url) => {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'config'), `[core]\n\tbare = false\n[remote "fork"]\n\turl = https://example.org/other/fork\n[remote "origin"]\n\turl = ${url}\n\tfetch = x\n`)
  }
  const repo = async (root) => (await locate({ root, projectDir: '', configDir: h.temp })).project.repo
  const proj = path.join(h.temp, 'proj')
  h.write('AAAAAAAA')
  assert.equal(await repo(proj), '', 'no repository')
  // Put together here: written whole, a made-up password looks like a real one to a secret scan.
  const secret = Object.assign(new URL('https://github.com/Owner/Some-Repo.git'), { username: 'user', password: 'hidden' }).href
  assert.match(secret, /user:hidden@/)
  for (const url of [secret, 'git@github.com:Owner/Some-Repo.git', 'ssh://git@github.com/owner/some-repo/']) {
    config(path.join(proj, '.git'), url)
    assert.equal(await repo(proj), 'owner/some-repo', url)
  }
  const tree = path.join(h.temp, 'tree')
  fs.mkdirSync(path.join(tree, 'design', 'tasks'), { recursive: true })
  const own = path.join(proj, '.git', 'worktrees', 'tree')
  fs.mkdirSync(own, { recursive: true })
  fs.writeFileSync(path.join(own, 'commondir'), '../..\n')
  fs.writeFileSync(path.join(tree, '.git'), `gitdir: ${own}\n`)
  assert.equal(await repo(tree), 'owner/some-repo')
})

test('blockers: ids of cards, other refs as written, flow and block lists, a decision with commas of its own', () => {
  const cases = [
    ['[TRDD-KBT7IQCT]', ['KBT7IQCT']],
    ['[i4y21ved, "FMHX7E2W", "#DOS2IZ6H"]', ['I4Y21VED', 'FMHX7E2W', 'DOS2IZ6H']],
    ['[gh:Emasoft/some-repo#12, other-project:TRDD-ABCD1234]', ['gh:Emasoft/some-repo#12', 'other-project:TRDD-ABCD1234']],
    ['[decision:user — one, two and three, I4Y21VED]', ['decision:user — one, two and three', 'I4Y21VED']],
    ['[Emasoft/one#1, Emasoft/two#2]', ['Emasoft/one#1', 'Emasoft/two#2']],
    ['[]', []], ['', []], ['null', []], [undefined, []],
  ]
  for (const [value, expected] of cases) assert.deepEqual(blockersOf(value), expected, String(value))
  const listed = headerOf('---\nblocked-by:\n  - TRDD-AAAAAAAA\n  - BBBBBBBB\ntitle: x\n---\n')
  assert.deepEqual([blockersOf(listed['blocked-by']), listed.title], [['AAAAAAAA', 'BBBBBBBB'], 'x'])
})

test('dates, blockers and a change of the body alone reach the page; the viewer gets every field and the whole text', async () => {
  const h = await start()
  const head = ['created: 2026-12-20T19:56:27+0100', 'updated: "2026-12-22T21:03:30+0100"', 'blocked-by: [TRDD-BBBBBBBB, gh:a/b#1]', 'labels:', '  - one', '  - two']
  const file = h.write('AAAAAAAA', 'blocked', { head, body: '## Text\n\n```\n---\n```' })
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  const [card] = (await p.next('cards')).upsert
  await p.next('instances')
  assert.deepEqual([card.created, card.updated, card.blockers], [Date.parse('2026-12-20T18:56:27Z'), Date.parse('2026-12-22T20:03:30Z'), ['BBBBBBBB', 'gh:a/b#1']])
  const cookie = await h.cookie()
  const view = async (k) => call(h.port, { path: `/card?k=${encodeURIComponent(k)}`, headers: { cookie } })
  const got = JSON.parse((await view(card.k)).text)
  assert.deepEqual(got.card, card)
  assert.equal(got.file, `tasks/${path.basename(file)}`)
  assert.deepEqual(got.meta, [['trdd-id', 'AAAAAAAA'], ['title', 'card AAAAAAAA'], ['column', 'blocked'], ['task-type', 'feature'], ['created', '2026-12-20T19:56:27+0100'],
    ['updated', '2026-12-22T21:03:30+0100'], ['blocked-by', '[TRDD-BBBBBBBB, gh:a/b#1]'], ['labels', 'one, two']])
  assert.equal(got.body, '\n## Text\n\n```\n---\n```\ncolumn: not-this\n')
  assert.ok(!JSON.stringify(got).includes(h.temp), 'no path of the machine')
  // Nothing on the card itself changes, yet an open viewer must learn of it.
  fs.appendFileSync(file, 'more\n')
  const [after] = (await p.next('cards')).upsert
  assert.deepEqual({ ...after, changed: 0 }, { ...card, changed: 0 })
  assert.ok(after.changed > card.changed)
  assert.match(JSON.parse((await view(card.k)).text).body, /more\n$/)
  for (const k of ['', 'nope', '../../etc/passwd', file]) assert.equal((await view(k)).status, 404, k)
  fs.rmSync(file)
  await p.next('cards')
  assert.equal((await view(card.k)).status, 404)
})

test('global cards are on the page without a session, once, also for a session that runs in their folder', async () => {
  const h = await start()
  h.write('AAAAAAAA', 'todo', { at: '.claude/3-pillars/design/tasks' })
  const data = '.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins'
  h.write('BBBBBBBB', 'dev', { at: `${data}/design/tasks` })
  await h.report({ root: path.join(h.temp, data) })
  await until(async () => (await h.health()).instances[0]?.cards === 2, 'both cards')
  assert.equal((await h.health()).instances[0].project.name, 'Global')
  await h.report({ bye: true })
  const hello = await (await h.page()).next('hello')
  assert.deepEqual(hello.instances, [])
  assert.deepEqual(hello.cards.map((c) => [c.id, c.scope, c.project.name]).sort(), [['AAAAAAAA', 'global', 'Global'], ['BBBBBBBB', 'global', 'Global']])
})

test('a card that changes folder moves, and never leaves the page', async () => {
  const h = await start()
  const from = h.write('AAAAAAAA', 'dev')
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  await p.next('cards')
  await p.next('instances')
  // Longer than a scan apart: a slow move must not blink either.
  fs.rmSync(from)
  await sleep(60)
  h.write('AAAAAAAA', 'complete', { at: 'proj/design/archived' })
  const moved = await p.next('cards')
  assert.deepEqual([columns(moved.upsert), moved.remove], [{ AAAAAAAA: 'complete' }, []])
})

test('two sessions share one project, read once; it leaves the page with the last of them', async () => {
  const h = await start()
  h.write('AAAAAAAA')
  fs.mkdirSync(path.join(h.temp, 'proj', 'src', 'deep'), { recursive: true })
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  await p.next('cards')
  await p.next('instances')
  // Started in a folder below: the project is found upwards.
  await h.report({ instance: 'two', root: path.join(h.temp, 'proj', 'src', 'deep') })
  assert.deepEqual(counts(await p.next('instances')), [['one', 'proj', 1], ['two', 'proj', 1]])
  await h.report({ bye: true })
  assert.deepEqual(counts(await p.next('instances')), [['two', 'proj', 1]])
  await h.report({ instance: 'two', bye: true })
  assert.deepEqual(ids((await p.next('cards')).remove), ['AAAAAAAA'])
  assert.deepEqual(await p.next('instances'), { instances: [] })
})

test('LOCAL cards are read from both LOCAL folders and by their name, under the path as typed', async () => {
  const h = await start()
  h.write('AAAAAAAA')
  h.write('BBBBBBBB', 'todo', { suffix: '_localscope' })
  h.write('CCCCCCCC', 'todo', { at: 'proj/.claude/local/design/tasks' })
  const link = path.join(h.temp, 'link')
  fs.symlinkSync(path.join(h.temp, 'proj'), link)
  h.write('DDDDDDDD', 'todo', { at: `config/projects/${link.replace(/[^A-Za-z0-9]/g, '-')}/design/tasks` })
  await h.report({ root: path.join(h.temp, 'proj'), projectDir: link })
  await until(async () => (await h.health()).instances[0]?.cards === 4, 'the four cards')
  const hello = await (await h.page()).next('hello')
  assert.deepEqual(Object.fromEntries(hello.cards.map((c) => [c.id, c.scope]).sort()), { AAAAAAAA: 'project', BBBBBBBB: 'local', CCCCCCCC: 'local', DDDDDDDD: 'local' })
})

test('a session that changes project shows the new one, and a half-written card keeps its last state', async () => {
  const h = await start()
  const file = h.write('AAAAAAAA', 'dev')
  h.write('BBBBBBBB', 'todo', { at: 'other/design/tasks' })
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  await p.next('cards')
  await p.next('instances')
  fs.writeFileSync(file, '---\ntrdd-id: AAAA')
  await sleep(400)
  await h.report({ root: path.join(h.temp, 'other') })
  const events = [await p.next('cards'), await p.next('instances'), await p.next('cards')]
  assert.deepEqual([ids(events[0].remove), events[0].upsert], [['AAAAAAAA'], []])
  assert.deepEqual(events[1].instances.map((i) => i.project.name), ['other'])
  assert.deepEqual(columns(events[2].upsert), { BBBBBBBB: 'todo' })
})

test('a session whose folder has no design folder is not shown until it has one', async () => {
  const h = await start()
  await h.report()
  fs.mkdirSync(path.join(h.temp, 'proj'))
  await h.report()
  await sleep(300)
  assert.deepEqual((await h.health()).instances, [])
  h.write('AAAAAAAA')
  await h.report()
  await until(async () => (await h.health()).instances[0]?.cards === 1, 'the card')
})

/** A running session as Claude Code lists it: a real process, and its file in <config dir>/sessions. */
function session(h, id, folder) {
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' })
  children.push(child)
  const dir = path.join(h.temp, 'config', 'sessions')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `${child.pid}.json`)
  fs.writeFileSync(file, JSON.stringify({ pid: child.pid, sessionId: id, cwd: path.join(h.temp, folder), status: 'idle' }))
  return { child, file }
}

test('a listed session needs no report, and leaves when its process ends although its file stays', async () => {
  const h = await start({ THREEP_KANBAN_SESSIONS_MS: '100' })
  h.write('AAAAAAAA')
  h.write('BBBBBBBB', 'dev', { at: 'other/design/tasks' })
  const one = session(h, 'one', 'proj')
  session(h, 'two', 'other')
  // Files that are no session: another program's, a broken one, a secret, a dead process.
  const dir = path.dirname(one.file)
  fs.writeFileSync(path.join(dir, '1.json'), '{"pid":')
  fs.writeFileSync(path.join(dir, '2.json'), JSON.stringify({ pid: -1, sessionId: 'x', cwd: '/' }))
  fs.writeFileSync(path.join(dir, '3.json'), JSON.stringify({ pid: 99999999, sessionId: 'dead', cwd: path.join(h.temp, 'proj') }))
  fs.writeFileSync(path.join(dir, `${one.child.pid}.abc.key`), 'secret')
  const shown = async () => (await h.health()).instances.map((i) => [i.id, i.cards]).sort()
  await until(async () => (await shown()).map((i) => i[1]).join() === '1,1', 'both sessions')
  assert.deepEqual(await shown(), [['one', 1], ['two', 1]])
  // The report of a listed session adds nothing and cannot keep it after its end.
  await h.report()
  assert.deepEqual(await shown(), [['one', 1], ['two', 1]])
  one.child.kill('SIGKILL')
  await until(async () => (await shown()).length === 1, 'the end of the first')
  assert.deepEqual(await shown(), [['two', 1]])
})

test('a listed session that says bye stays off the page, a late report included, until it reports again', async () => {
  const h = await start({ THREEP_KANBAN_SESSIONS_MS: '100', THREEP_KANBAN_LATE_MS: '3000' })
  h.write('AAAAAAAA')
  session(h, 'one', 'proj')
  await until(async () => (await h.health()).instances.length === 1, 'the session')
  await h.report({ bye: true })
  await h.report()
  await sleep(500)
  assert.deepEqual((await h.health()).instances, [])
  await sleep(3000)
  assert.deepEqual((await h.health()).instances, [])
  await h.report()
  await until(async () => (await h.health()).instances.length === 1, 'the session again')
})

test('a silent instance is dropped with its cards after the timeout, and keep-alive comments flow', async () => {
  const h = await start({ THREEP_KANBAN_INSTANCE_TIMEOUT_MS: '2500', THREEP_KANBAN_SESSIONS_MS: '100', THREEP_KANBAN_KEEPALIVE_MS: '100' })
  h.write('AAAAAAAA')
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  await p.next('cards')
  await p.next('instances')
  assert.deepEqual(ids((await p.next('cards')).remove), ['AAAAAAAA'])
  assert.deepEqual(await p.next('instances'), { instances: [] })
  await until(() => /^:/m.test(p.raw()), 'a comment line')
})

test('limits: the 65th instance and the 17th page are refused', async () => {
  const h = await start()
  h.write('AAAAAAAA')
  for (let i = 0; i < 64; i++) await h.report({ instance: `i${i}` })
  assert.equal((await h.token('POST', '/report', JSON.stringify(h.body({ instance: 'over' })))).status, 429)
  await until(async () => (await h.health()).instances.length === 64, 'all 64')
  const cookie = await h.cookie()
  for (let i = 0; i < 16; i++) await (await page(h.port, cookie)).next('hello')
  assert.equal((await call(h.port, { path: '/events', headers: { cookie } })).status, 429)
})

test('a page that stops reading is closed once its socket backs up', async () => {
  const h = await start({ THREEP_KANBAN_LATE_MS: '1' })
  const cookie = await h.cookie()
  const socket = net.connect(h.port, '127.0.0.1')
  sockets.push(socket)
  socket.on('error', () => {})
  await new Promise((done) => socket.once('connect', done))
  socket.pause()
  socket.write(`GET /events HTTP/1.1\r\nHost: 127.0.0.1:${h.port}\r\nCookie: ${cookie}\r\n\r\n`)
  await until(async () => (await h.health()).pages === 1, 'the page')
  // Two projects of many cards, shown and taken off in turn: every round is a large event the page never reads.
  for (let i = 0; i < 1500; i++) h.write(`C${String(i).padStart(7, '0')}`, 'todo', { title: 't'.repeat(200) })
  for (let round = 0; round < 400 && (await h.health()).pages === 1; round++) {
    await h.report()
    await until(async () => (await h.health()).instances[0]?.cards === 1500, 'the cards')
    await h.report({ bye: true })
  }
  assert.equal((await h.health()).pages, 0)
})

test('exits after the idle time with no page, and not while a page is open', async () => {
  const lonely = await start({ THREEP_KANBAN_IDLE_MS: '3000' })
  await until(() => lonely.child.exitCode !== null, 'the idle exit')
  assert.equal(lonely.child.exitCode, 0)
  assert.ok(!fs.existsSync(lonely.file))
  assert.deepEqual(endOf(lonely), ['no page was open for a while', 0])
  const h = await start({ THREEP_KANBAN_IDLE_MS: '6000' })
  const p = await h.page()
  await p.next('hello')
  await sleep(7000)
  assert.equal(h.child.exitCode, null)
  p.close()
  await until(() => h.child.exitCode !== null, 'the exit after the last page closed')
  assert.ok(!fs.existsSync(h.file))
})

/** Why the helper ended and with how many pages, from the note it leaves for the next launcher (TRDD-KVALLACC). */
function endOf(h) {
  const file = path.join(h.temp, '.claude', '3-pillars', 'kanban-live', 'end.json')
  if (process.platform !== 'win32') assert.equal(fs.statSync(file).mode & 0o777, 0o600)
  const note = JSON.parse(fs.readFileSync(file, 'utf8'))
  assert.ok(Math.abs(Date.now() - Date.parse(note.at)) < 60000, note.at)
  return [note.why, note.pages]
}

for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) {
  test(`${signal} removes the run file and is named in the note of the end`, { skip: process.platform === 'win32' }, async () => {
    const h = await start()
    const p = await h.page()
    await p.next('hello')
    h.child.kill(signal)
    await until(() => h.child.exitCode !== null, 'the exit')
    assert.equal(h.child.exitCode, 0)
    assert.ok(!fs.existsSync(h.file))
    assert.deepEqual(endOf(h), [signal, 1])
  })
}

test('TRDD-KVALLACC: an error of the helper is in the note, without folders and secrets', async () => {
  const preload = path.join(fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-crash-')), 'crash.cjs')
  temps.push(path.dirname(preload))
  fs.writeFileSync(preload, `
const file = process.env.HOME + '/crash-now'
setInterval(() => {
  if (require('node:fs').existsSync(file)) throw new TypeError('cannot read ' + file + ' with ${'ab'.repeat(32)}')
}, 200)
`)
  const h = await start({ NODE_OPTIONS: `--require ${preload}` })
  fs.writeFileSync(path.join(h.temp, 'crash-now'), '')
  await until(() => h.child.exitCode !== null, 'the crash')
  assert.notEqual(h.child.exitCode, 0)
  assert.deepEqual(endOf(h), ['TypeError: cannot read crash-now with …', 0])
  assert.ok(!fs.existsSync(h.file))
})

test('keeps a run file that another pid has taken over', { skip: process.platform === 'win32' }, async () => {
  const h = await start()
  fs.writeFileSync(h.file, JSON.stringify({ ...h.run, pid: process.pid }))
  h.child.kill('SIGTERM')
  await until(() => h.child.exitCode !== null, 'the exit')
  assert.ok(fs.existsSync(h.file))
})

test('a blocked-by computed from depends-on names TRDDs, TRDDs of other projects and whole projects, each on its own', async () => {
  const { blockersOf } = await import('../scripts/realtime-kanban/projects.mjs')
  assert.deepEqual(blockersOf('[TRDD-AAAA0001, my-tool, my-lib:TRDD-BBBB0002, other]'), ['AAAA0001', 'my-tool', 'my-lib:TRDD-BBBB0002', 'other'])
  assert.deepEqual(blockersOf('[decision: the owner, or the manager, TRDD-AAAA0001]'), ['decision: the owner, or the manager', 'AAAA0001'])
  assert.deepEqual(blockersOf('[]'), [])
})

test('TRDD-PSSTIBEL: a project of eight letters is shown as it is written; in a header older than depends-on it is read as an id', async () => {
  const h = await start()
  h.write('AAAAAAAA', 'blocked', { head: ['depends-on: [ghostcli, TRDD-bbbb0002, CCCC0003]', 'blocked-by: [ghostcli, TRDD-bbbb0002, CCCC0003]'] })
  h.write('DDDDDDDD', 'blocked', { head: ['blocked-by: [bbbb0002, "#cccc0003"]'] })
  const p = await h.page()
  await p.next('hello')
  await h.report()
  await p.next('instances')
  const shown = Object.fromEntries((await p.next('cards')).upsert.map((card) => [card.id, card.blockers]))
  assert.deepEqual(shown, { AAAAAAAA: ['ghostcli', 'BBBB0002', 'CCCC0003'], DDDDDDDD: ['BBBB0002', 'CCCC0003'] })
})

// ---- TRDD-3YR4FPV5: one helper and one page on the whole machine ----

/** The environment in which the system names this folder as the home of the account. The override for tests is off, so the real lookup runs. */
function accountHome(home) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-entry-'))
  temps.push(dir)
  const preload = path.join(dir, 'entry.cjs')
  fs.writeFileSync(preload, `const os = require('node:os'); const real = os.userInfo; os.userInfo = () => ({ ...real(), homedir: ${JSON.stringify(home)} })\n`)
  return { THREEP_KANBAN_HOME: '', NODE_OPTIONS: `--require ${preload}` }
}

/** Starts a helper beside one that runs, and gives its exit code. */
async function another(h, extra = {}) {
  const child = spawn(process.execPath, [SERVER], { env: { ...h.env, ...extra }, stdio: ['ignore', 'ignore', 'inherit'] })
  children.push(child)
  await until(() => child.exitCode !== null, 'the end of the second helper')
  return child.exitCode
}
const runOf = (config) => JSON.parse(fs.readFileSync(path.join(config, '3-pillars', 'kanban-live', 'run.json'), 'utf8'))

test('a second helper ends by itself, whatever its config folder and home folder, and changes nothing', async () => {
  const h = await start()
  assert.equal(await another(h), 3)
  assert.equal(await another(h, { CLAUDE_CONFIG_DIR: path.join(h.temp, 'other') }), 3)
  assert.equal(await another(h, { HOME: path.join(h.temp, 'home2'), USERPROFILE: path.join(h.temp, 'home2') }), 3)
  assert.deepEqual(runOf(h.env.CLAUDE_CONFIG_DIR), h.run)
  assert.deepEqual(runOf(path.join(h.temp, '.claude')), h.run)
  assert.equal(h.child.exitCode, null)
  assert.ok(!fs.existsSync(path.join(h.temp, '.claude', '3-pillars', 'kanban-live', 'end.json')), 'it was never the helper, so it has no end to tell')
  // It says who it is without a secret, so that the second one could know.
  const who = await call(h.port, { path: '/who' })
  assert.match(who.text, /^\{"v":1,"kanban":"[0-9a-f]{32}"\}$/)
})

test('a helper that does not answer is still the one helper, also for a caller with another home folder', { skip: process.platform === 'win32' }, async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-account-'))
  temps.push(home)
  const h = await start({ THREEP_KANBAN_PORTS: String(await freePorts(2)), ...accountHome(home) })
  assert.deepEqual(runOf(path.join(home, '.claude')), h.run)
  h.child.kill('SIGSTOP')
  assert.equal(await another(h), 3)
  assert.equal(await another(h, { HOME: path.join(h.temp, 'home2'), CLAUDE_CONFIG_DIR: '', THREEP_KANBAN_SILENT_MS: '500' }), 3)
  h.child.kill('SIGCONT')
  assert.equal((await h.health()).pid, h.child.pid)
})

test('an account whose home folder is missing uses HOME', async () => {
  const h = await start(accountHome('/no/such/home'))
  assert.deepEqual(runOf(path.join(h.temp, '.claude')), h.run)
})

test('an account that cannot write where the run file belongs uses HOME, and a wrong mode of the last folder is put right', { skip: process.platform === 'win32' || process.getuid() === 0 }, async () => {
  for (const locked of ['', '.claude', '.claude/3-pillars', '.claude/3-pillars/kanban-live']) {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-locked-'))
    temps.push(home)
    fs.mkdirSync(path.join(home, locked), { recursive: true })
    fs.chmodSync(path.join(home, locked), 0o500)
    try {
      const h = await start(accountHome(home))
      assert.deepEqual(runOf(path.join(locked.endsWith('kanban-live') ? home : h.temp, '.claude')), h.run, locked)
      h.child.kill('SIGTERM')
      await until(() => h.child.exitCode !== null, 'the end of the helper')
    } finally {
      fs.chmodSync(path.join(home, locked), 0o700)
    }
  }
})

test('a killed helper leaves the port free at once', async () => {
  const h = await start()
  h.child.kill('SIGKILL')
  await until(() => h.child.signalCode ?? h.child.exitCode, 'the kill')
  assert.equal((await start(h.env)).port, h.port)
})

test('another program on the port sends the helper to the next one, and there is still one', async () => {
  const [first, second] = await freePorts(2)
  // One that answers something else, and one that never answers.
  for (const other of [http.createServer((req, res) => res.end('hello')), net.createServer((socket) => sockets.push(socket))]) {
    await new Promise((done) => other.listen(first, '127.0.0.1', done))
    const h = await start({ THREEP_KANBAN_PORTS: `${first},${second}`, THREEP_KANBAN_SILENT_MS: '500' })
    assert.equal(h.port, second)
    for (const socket of sockets.splice(0)) socket.destroy()
    other.closeAllConnections?.()
    await new Promise((done) => other.close(done))
    // The first port is free again, and a new helper would get it.
    assert.equal(await another(h), 3)
    assert.equal(h.child.exitCode, null)
    h.child.kill('SIGTERM')
    await until(() => h.child.exitCode !== null, 'the end of the helper')
  }
})

test('one caller gets the page; the others wait, and none gets one while it is open', async () => {
  const h = await start({ THREEP_KANBAN_RELOAD_MS: '1500' })
  const mine = await h.open('a')
  assert.equal(mine.page, 'yours')
  assert.deepEqual(await h.open('b'), { v: 1, page: 'coming' })
  assert.deepEqual(await h.open('a'), mine, 'an answer that was lost is given again')
  const { headers } = await call(h.port, { path: `/?n=${mine.nonce}` })
  assert.equal((await h.open('b')).page, 'coming')
  const p = await page(h.port, headers['set-cookie'][0].split(';')[0])
  await p.next('hello')
  for (const id of ['a', 'b']) assert.deepEqual(await h.open(id), { v: 1, page: 'open' })
  // A reload looks the same as a page that was closed, for a moment.
  p.close()
  await until(async () => (await h.health()).pages === 0, 'the page to go')
  assert.equal((await h.open('b')).page, 'coming')
  await until(async () => (await h.open('b')).page === 'yours', 'the page to be given again')
  assert.equal((await h.open('c')).page, 'coming')
})

test('the page of a helper that was killed comes back to the next one, and no second one is given', async () => {
  const h = await start()
  const cookie = await h.cookie()
  const p = await page(h.port, cookie)
  await p.next('hello')
  assert.match(p.raw(), /^retry: 2000$/m)
  h.child.kill('SIGKILL')
  await until(() => h.child.signalCode ?? h.child.exitCode, 'the kill')
  const next = await start(h.env)
  assert.equal((await next.open('a')).page, 'coming')
  await (await page(next.port, cookie)).next('hello')
  assert.equal((await next.open('a')).page, 'open')
  assert.notEqual(next.run.token, h.run.token)
})

test('a page that does not come back is not waited for longer, and its access ends with that helper', async () => {
  const h = await start()
  const cookie = await h.cookie()
  await (await page(h.port, cookie)).next('hello')
  h.child.kill('SIGKILL')
  await until(() => h.child.signalCode ?? h.child.exitCode, 'the kill')
  const next = await start({ ...h.env, THREEP_KANBAN_RETURN_MS: '1000' })
  await until(async () => (await next.open('a')).page === 'yours', 'the page to be given')
  next.child.kill('SIGTERM')
  await until(() => next.child.exitCode !== null, 'the end')
  const last = await start(h.env)
  assert.equal((await call(last.port, { path: '/', headers: { cookie } })).status, 403)
  assert.equal((await last.open('a')).page, 'yours')
})

test('each config folder that calls has the run file and its sessions on the page, until the helper ends', async () => {
  const h = await start()
  const other = path.join(h.temp, 'other')
  h.write('AAAAAAAA')
  fs.mkdirSync(path.join(other, 'sessions'), { recursive: true })
  fs.writeFileSync(path.join(other, 'sessions', `${process.pid}.json`), JSON.stringify({ pid: process.pid, sessionId: 'elsewhere', cwd: path.join(h.temp, 'proj') }))
  await h.open('a', other)
  assert.deepEqual(runOf(other), h.run)
  await until(async () => (await h.health()).instances.some((i) => i.id === 'elsewhere' && i.cards === 1), 'the session of the other folder')
  h.child.kill('SIGTERM')
  await until(() => h.child.exitCode !== null, 'the end')
  for (const config of [other, h.env.CLAUDE_CONFIG_DIR, path.join(h.temp, '.claude')]) assert.throws(() => runOf(config), { code: 'ENOENT' }, config)
})
