// TRDD-RT5X9GDC, TRDD-3YR4FPV5: the launcher makes sure that the one helper runs and the one page is open. Every helper it spawns is recorded
// by a preload, so none outlives a test.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OPEN = path.join(ROOT, 'scripts', 'realtime-kanban', 'open.mjs')
const OPEN_SH = path.join(ROOT, 'scripts', 'realtime-kanban', 'open.sh')
const URL_LINE = /http:\/\/127\.0\.0\.1:(\d+)\/\?n=([0-9a-f]{64})/
let temp, env, spawned, runFile, port

const freePort = () => new Promise((done) => {
  const s = net.createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address()
    s.close(() => done(port))
  })
})

beforeEach(async () => {
  // Never the port of the user, whose own helper may be running.
  port = await freePort()
  temp = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-open-'))
  spawned = path.join(temp, 'helpers.log')
  const preload = path.join(temp, 'record.cjs')
  fs.writeFileSync(preload, `if ((process.argv[1] || '').endsWith('server.mjs')) require('node:fs').appendFileSync(${JSON.stringify(spawned)}, process.pid + ' ' + process.argv.slice(2).join(' ') + '\\n'), require('node:fs').writeFileSync(${JSON.stringify(path.join(temp, 'marks.json'))}, JSON.stringify([process.env.CLAUDE_PID, process.env.CLAUDE_CODE_SESSION_ID, process.cwd()]))\n`)
  env = {
    ...process.env,
    HOME: temp,
    USERPROFILE: temp,
    THREEP_KANBAN_HOME: temp,
    CLAUDE_CONFIG_DIR: path.join(temp, 'config'),
    THREEP_KANBAN_PORTS: String(port),
    NODE_OPTIONS: `--require ${preload}`,
    // A backstop: a helper the cleanup misses still ends on its own.
    THREEP_KANBAN_IDLE_MS: '60000',
    THREEP_KANBAN_WAIT_MS: '300',
    // A loaded host can take seconds just to start Node; the real time budget has its own test.
    THREEP_KANBAN_DEADLINE_MS: '90000',
  }
  runFile = path.join(temp, '.claude', '3-pillars', 'kanban-live', 'run.json')
})

const helpers = () => (spawned && fs.existsSync(spawned) ? fs.readFileSync(spawned, 'utf8').trim().split('\n').filter(Boolean) : [])
const alive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}
const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

afterEach(async () => {
  const pids = [...helpers().map((line) => Number(line.split(' ')[0])), ...browsers()]
  browsers = () => []
  for (const pid of pids) if (alive(pid)) process.kill(pid, 'SIGKILL')
  for (let i = 0; i < 200 && pids.some(alive); i++) await sleep(20)
  if (temp) fs.rmSync(temp, { recursive: true, force: true })
  temp = spawned = undefined
})

function run(command, args, extra = {}) {
  return new Promise((resolve) => {
    const started = Date.now()
    const child = spawn(command, args, { env: { ...env, ...extra }, stdio: ['ignore', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (d) => { stdout += d })
    child.stderr.on('data', (d) => { stderr += d })
    child.on('close', (status) => resolve({ status, stdout, stderr, ms: Date.now() - started }))
  })
}
const launch = (args = ['--no-browser'], extra = {}) => run(process.execPath, [OPEN, ...args], extra)

function get(port, route, headers = {}, method = 'GET', body = undefined) {
  return new Promise((resolve, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path: route, headers, agent: false }, (res) => {
      let text = ''
      res.on('data', (d) => { text += d })
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, text }))
    })
    req.on('error', reject)
    req.end(body)
  })
}
const readRun = () => JSON.parse(fs.readFileSync(runFile, 'utf8'))
const running = () => helpers().map((line) => Number(line.split(' ')[0])).filter(alive)
const health = async () => JSON.parse((await get(readRun().port, '/health', { 'x-kanban-token': readRun().token })).text)

// The opener is looked up on PATH, so a fake one is called and no real browser ever opens.
const posix = process.platform === 'darwin' || process.platform === 'linux'
const opener = process.platform === 'darwin' ? 'open' : 'xdg-open'

/** A browser of one page: it takes the address, and holds the events of the page open. Its number of pages is the number of calls. */
function fakeBrowser() {
  const bin = path.join(temp, 'bin')
  const calls = path.join(temp, 'calls')
  const script = path.join(temp, 'browser.mjs')
  fs.mkdirSync(bin)
  fs.writeFileSync(script, `
import http from 'node:http'
import fs from 'node:fs'
const url = new URL(process.argv[2])
fs.appendFileSync(${JSON.stringify(calls)}, process.pid + ' ' + url + '\\n')
http.get(url, { agent: false }, (entry) => {
  const cookie = entry.headers['set-cookie'][0].split(';')[0]
  http.get({ host: url.hostname, port: url.port, path: '/events', headers: { cookie }, agent: false }, (res) => res.resume())
})
setTimeout(() => process.exit(), 120000)
`)
  // A real browser is no child of the session. With its marks, a tool that cleans up after commands can end this one in the middle of a test
  // (2026-12-25, TRDD-KVALLACC).
  fs.writeFileSync(path.join(bin, opener), `#!/bin/sh\nunset CLAUDE_PID CLAUDE_CODE_SESSION_ID\n'${process.execPath}' '${script}' "$1" >/dev/null 2>&1 &\n`, { mode: 0o755 })
  const pages = () => (fs.existsSync(calls) ? fs.readFileSync(calls, 'utf8').trim().split('\n') : [])
  browsers = () => pages().map((line) => Number(line.split(' ')[0]))
  return { env: { PATH: `${bin}:${process.env.PATH}` }, pages, close: () => browsers().filter(alive).forEach((pid) => process.kill(pid, 'SIGKILL')) }
}
let browsers = () => []

test('starts a detached helper, prints a URL whose nonce works, and reuses the helper next time', async () => {
  const first = await launch(['--no-browser', '--detach', '--whatever'])
  assert.equal(first.status, 0, first.stderr)
  const url = URL_LINE.exec(first.stdout)
  assert.ok(url, first.stdout)
  assert.match(first.stdout, /No session has reported yet/)
  const started = readRun()
  assert.equal(Number(url[1]), started.port)
  assert.ok(alive(started.pid), 'the helper must outlive the launcher')
  const entry = await get(started.port, `/?n=${url[2]}`)
  assert.equal(entry.status, 302)
  // No web-dir override here: the real files beside server.mjs are served.
  const cookie = entry.headers['set-cookie'][0].split(';')[0]
  for (const route of ['/', '/app.js', '/app.css']) {
    const file = await get(started.port, route, { cookie })
    assert.equal(file.status, 200, route)
    assert.ok(file.text && file.headers['content-security-policy'], route)
  }
  assert.deepEqual(helpers(), [`${started.pid} --detach`])
})

const OPEN_ALREADY = /^The realtime kanban page is already open: no other page was opened\.$/m

test('a call while the page is open starts nothing and opens nothing; one after it was closed opens one page', { skip: !posix }, async () => {
  const browser = fakeBrowser()
  assert.equal((await launch([], { ...browser.env, THREEP_KANBAN_RELOAD_MS: '1000' })).status, 0)
  for (let i = 0; i < 2; i++) {
    const again = await launch([], browser.env)
    assert.equal(again.status, 0, again.stderr)
    assert.match(again.stdout, OPEN_ALREADY)
    assert.doesNotMatch(again.stdout, URL_LINE)
  }
  assert.equal(browser.pages().length, 1)
  browser.close()
  const later = await launch([], browser.env)
  assert.match(later.stdout, URL_LINE)
  // The browser is slower than the launcher, which does not wait for it.
  for (let i = 0; i < 2000 && (await health()).pages === 0; i++) await sleep(20)
  assert.equal((await health()).pages, 1)
  assert.equal(browser.pages().length, 2)
  assert.equal(helpers().length, 1)
})

test('ten calls at the same moment, from different config folders, end with one helper and one page', { skip: !posix }, async () => {
  const browser = fakeBrowser()
  const all = await Promise.all(Array.from({ length: 10 }, (_, i) => launch([], { ...browser.env, CLAUDE_CONFIG_DIR: path.join(temp, `config${i % 5}`) })))
  for (const { status, stderr } of all) assert.equal(status, 0, stderr)
  assert.equal(all.filter(({ stdout }) => URL_LINE.test(stdout)).length, 1)
  assert.equal(all.filter(({ stdout }) => OPEN_ALREADY.test(stdout)).length, 9, all.map((r) => r.stdout).join('---\n'))
  assert.equal(browser.pages().length, 1)
  assert.deepEqual(running(), [readRun().pid])
  assert.equal((await health()).pages, 1)
})

test('a helper that does not answer is waited for, and none is started beside it', { skip: !posix }, async () => {
  assert.equal((await launch()).status, 0)
  const { pid } = readRun()
  process.kill(pid, 'SIGSTOP')
  const result = await launch(['--no-browser'], { THREEP_KANBAN_DEADLINE_MS: '6000' })
  assert.equal(result.status, 1, result.stdout)
  assert.match(result.stderr, /does not answer/)
  process.kill(pid, 'SIGCONT')
  assert.equal(helpers().length, 1)
  assert.equal((await health()).pid, pid)
})

test('the helper carries no mark of the session that starts it, and sits in the home folder', async () => {
  const result = await launch(undefined, { CLAUDE_PID: '1', CLAUDE_CODE_SESSION_ID: 'x', HOME: temp })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(temp, 'marks.json'), 'utf8')), [null, null, fs.realpathSync(temp)])
})

test('TRDD-KVALLACC: a call that starts a new helper says why the last one took the page away', { skip: !posix }, async () => {
  const browser = fakeBrowser()
  // The fake page does not come back by itself, so it is not waited for long.
  const call = async () => (await launch([], { ...browser.env, THREEP_KANBAN_RETURN_MS: '500' })).stdout
  const stop = async (signal) => {
    const { pid } = readRun()
    const asked = Date.now()
    let state = await health()
    for (; state.pages === 0 && Date.now() - asked < 60000; state = await health()) await sleep(20)
    assert.equal(state.pages, 1, `no page after ${Date.now() - asked} ms, asked of the browser: ${browser.pages().length}`)
    process.kill(pid, signal)
    for (let i = 0; i < 2000 && alive(pid); i++) await sleep(20)
    browser.close()
  }
  assert.doesNotMatch(await call(), /The last helper/)
  await stop('SIGTERM')
  assert.match(await call(), /^The last helper ended at \d\d:\d\d:\d\d while the page was open: SIGTERM$/m)
  // Said once: this helper runs.
  assert.doesNotMatch(await call(), /The last helper/)
  await stop('SIGKILL')
  // Not the older end, which is still in the note.
  assert.match(await call(), /^The last helper was cut off while the page was open: it was killed, or the machine went off\.$/m)
  await stop('SIGTERM')
  const note = path.join(path.dirname(runFile), 'end.json')
  fs.writeFileSync(note, JSON.stringify({ ...JSON.parse(fs.readFileSync(note, 'utf8')), at: new Date(Date.now() - 11 * 60 * 1000).toISOString() }))
  assert.doesNotMatch(await call(), /The last helper/)
})

test('replaces a dead helper', async () => {
  fs.mkdirSync(path.dirname(runFile), { recursive: true })
  fs.writeFileSync(runFile, JSON.stringify({ v: 1, port, token: 'x', pid: 999999 }))
  const result = await launch()
  assert.equal(result.status, 0, result.stderr)
  assert.notEqual(readRun().pid, 999999)
  assert.equal(helpers().length, 1)
})

// On the real budgets; the limit is the launcher's own, so a slow host shows a slow start and not a failure.
test('a normal start works on the default budgets', async () => {
  const result = await launch(['--no-browser'], { THREEP_KANBAN_DEADLINE_MS: '', THREEP_KANBAN_WAIT_MS: '' })
  assert.equal(result.status, 0, result.stderr)
  assert.ok(result.ms < 30000, `took ${result.ms} ms`)
})
test('reports the number of instances and their project names, without control characters', async () => {
  assert.equal((await launch(undefined, { THREEP_KANBAN_NONCE_MS: '1000' })).status, 0)
  const { token } = readRun()
  const report = (instance, name) => {
    const root = path.join(temp, name)
    fs.mkdirSync(path.join(root, 'design', 'tasks'), { recursive: true })
    return get(port, '/report', { 'x-kanban-token': token }, 'POST', JSON.stringify({ v: 1, instance, root, projectDir: '', configDir: env.CLAUDE_CONFIG_DIR, bye: false }))
  }
  assert.equal((await report('one', 'alpha')).status, 200)
  assert.equal((await report('two', 'be\u001bta')).status, 200)
  const result = await launch()
  assert.match(result.stdout, /2 sessions reporting: alpha, be ta$/m)
})

test('exits 1 when the helper cannot start', async () => {
  const file = path.join(temp, 'not-a-folder')
  fs.writeFileSync(file, '')
  const result = await launch(['--no-browser'], { HOME: file, USERPROFILE: file, THREEP_KANBAN_HOME: file })
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.stderr.trim())
})

test('gives up by itself within its own time budget', async () => {
  // A helper that takes every call and never answers: this process, by the run file.
  const sockets = []
  const silent = net.createServer((socket) => sockets.push(socket))
  await new Promise((done) => silent.listen(port, '127.0.0.1', done))
  fs.mkdirSync(path.dirname(runFile), { recursive: true })
  fs.writeFileSync(runFile, JSON.stringify({ v: 1, port, token: 'x', pid: process.pid }))
  const result = await launch(['--no-browser'], { THREEP_KANBAN_DEADLINE_MS: '4000.5' })
  for (const socket of sockets) socket.destroy()
  await new Promise((done) => silent.close(done))
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.ms < 15000, `took ${result.ms} ms`)
  assert.equal(helpers().length, 0)
})

test('passes the URL to the system opener as one argument', { skip: !posix }, async () => {
  const bin = path.join(temp, 'bin')
  fs.mkdirSync(bin)
  const seen = path.join(temp, 'seen')
  fs.writeFileSync(path.join(bin, opener), `#!/bin/sh\nprintf '%s|%s' "$#" "$1" > '${seen}'\n`, { mode: 0o755 })
  const result = await launch([], { PATH: bin })
  assert.equal(result.status, 0, result.stderr)
  assert.equal(fs.readFileSync(seen, 'utf8'), `1|${URL_LINE.exec(result.stdout)[0]}`)
})

test('still exits 0 and prints the URL when no browser can be opened', { skip: !posix }, async () => {
  const result = await launch([], { PATH: path.join(temp, 'empty') })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, URL_LINE)
  assert.match(result.stdout, /Could not open a browser/)
})

test('open.sh is executable, runs the launcher with its arguments, and exits 2 without Node', { skip: process.platform === 'win32' }, async () => {
  assert.equal(fs.statSync(OPEN_SH).mode & 0o777, 0o755)
  const ok = await run('/bin/bash', [OPEN_SH, '--no-browser'])
  assert.equal(ok.status, 0, ok.stderr)
  assert.match(ok.stdout, URL_LINE)
  // Only dirname on PATH and no candidate anywhere: the host's own Node must not be found.
  const bin = path.join(temp, 'bin')
  fs.mkdirSync(bin)
  fs.symlinkSync('/usr/bin/dirname', path.join(bin, 'dirname'))
  const none = await run('/bin/bash', [OPEN_SH, '--no-browser'], { PATH: bin, THREEP_NODE_CANDIDATES: '', NVM_DIR: bin })
  assert.equal(none.status, 2, none.stderr)
  assert.match(none.stderr, /brew install node@22/)
})

// ---- a program that shows the page itself (TRDD-DNFV62OL) ----

/** What a program reads: stdout is one line of JSON and nothing else. */
async function asked(args, extra) {
  const said = await launch(['--json', ...args], extra)
  const lines = said.stdout.split('\n')
  assert.equal(lines.length, 2, said.stdout)
  assert.equal(lines[1], '')
  const answer = JSON.parse(lines[0])
  assert.equal(answer.v, 1)
  assert.equal(said.status, answer.state === 'failed' ? 1 : 0, said.stderr)
  return answer
}
/** Loads an address as a browser does; the answer holds the events of the page open until close(). */
async function openPage(url) {
  const entry = await get(port, new URL(url).pathname + new URL(url).search)
  assert.equal(entry.status, 302, url)
  const cookie = entry.headers['set-cookie'][0].split(';')[0]
  return new Promise((resolve, reject) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/events', headers: { cookie }, agent: false }, (res) => {
      res.resume()
      resolve({ close: () => req.destroy() })
    })
    req.on('error', reject)
  })
}

test('--json: the address and an id for one caller, "open" for the next, no browser, and --stop ends the helper once the page is closed', async () => {
  const mine = await asked([], { PATH: `${path.join(temp, 'none')}:${process.env.PATH}` })
  assert.deepEqual(Object.keys(mine), ['v', 'state', 'url', 'id'])
  assert.equal(mine.state, 'yours')
  const page = await openPage(mine.url)
  assert.deepEqual(await asked([]), { v: 1, state: 'open' })
  // Not under an open page, whoever asks.
  assert.deepEqual(await asked(['--stop', '--id', mine.id]), { v: 1, state: 'open' })
  assert.equal(running().length, 1)
  // The page may still be closing when the order comes.
  setTimeout(page.close, 700)
  assert.deepEqual(await asked(['--stop', '--id', mine.id]), { v: 1, state: 'stopped' })
  assert.deepEqual(running(), [], 'the helper must be gone when the answer comes')
  assert.equal(fs.existsSync(runFile), false)
  assert.deepEqual(await asked(['--stop']), { v: 1, state: 'none' })
})

test('after --stop the next call gets its page at once, and hears of no loss', async () => {
  const first = await asked([])
  const page = await openPage(first.url)
  page.close()
  assert.equal((await asked(['--stop'])).state, 'stopped')
  // A helper that waited for the last page to come back would give no address for this long.
  const next = await launch(['--no-browser'], { THREEP_KANBAN_RETURN_MS: '60000', THREEP_KANBAN_DEADLINE_MS: '20000' })
  assert.match(next.stdout, URL_LINE)
  assert.doesNotMatch(next.stdout, /last helper/)
})

test('--json says "coming" to a second caller while the page of the first is on its way, and gives it no address', async () => {
  const mine = await asked([])
  assert.equal(mine.state, 'yours')
  assert.deepEqual(await asked([], { THREEP_KANBAN_DEADLINE_MS: '4000' }), { v: 1, state: 'coming' })
  assert.equal(running().length, 1)
})

test('--stop leaves the page of another caller that is on its way alone, and gives up its own', async () => {
  const mine = await asked([])
  assert.deepEqual(await asked(['--stop']), { v: 1, state: 'coming' })
  assert.deepEqual(await asked(['--stop', '--id', 'somebody else']), { v: 1, state: 'coming' })
  assert.equal(running().length, 1)
  assert.deepEqual(await asked(['--stop', '--id', mine.id]), { v: 1, state: 'stopped' })
  assert.deepEqual(running(), [])
})

test('--json says what failed, and --stop says so of a helper that does not know the order', async () => {
  const busy = net.createServer((socket) => { socket.on('error', () => {}).resume().end('not ours\n') }).listen(port, '127.0.0.1')
  await new Promise((done) => busy.once('listening', done))
  try {
    const failed = await asked([], { THREEP_KANBAN_DEADLINE_MS: '4000' })
    assert.equal(failed.state, 'failed')
    assert.match(failed.message, /did not start or does not answer/)
  } finally {
    await new Promise((done) => busy.close(done))
  }
  // A helper of an older release: it answers for its health and refuses the unknown route.
  assert.equal((await launch()).status, 0)
  const { token, pid } = readRun()
  process.kill(pid, 'SIGKILL')
  for (let i = 0; i < 200 && alive(pid); i++) await sleep(20)
  const old = http.createServer((req, res) => {
    const known = req.url === '/health' && req.headers['x-kanban-token'] === token
    res.writeHead(known ? 200 : 404).end(known ? '{"v":1,"pid":1,"pages":0,"instances":[]}' : 'Unknown route.\n')
  }).listen(port, '127.0.0.1')
  await new Promise((done) => old.once('listening', done))
  try {
    const refused = await asked(['--stop'])
    assert.equal(refused.state, 'failed')
    assert.match(refused.message, /does not take the order to end/)
  } finally {
    old.closeAllConnections()
    await new Promise((done) => old.close(done))
  }
})

test('--stop without --json speaks in plain lines', async () => {
  assert.equal((await launch(['--stop'])).stdout, 'Realtime kanban: no helper was running.\n')
  await launch()
  assert.match((await launch(['--stop'])).stdout, /^Another call is opening/)
})

test('bin/realtime-kanban runs the launcher, also through a link, and answers in JSON when there is no Node', { skip: !posix }, async () => {
  const link = path.join(temp, 'kanban')
  fs.symlinkSync(path.join(ROOT, 'bin', 'realtime-kanban'), link)
  const said = await run(link, ['--stop', '--json'])
  assert.equal(said.stdout, '{"v":1,"state":"none"}\n', said.stderr)
  const bin = path.join(temp, 'bin')
  fs.mkdirSync(bin)
  fs.symlinkSync('/usr/bin/dirname', path.join(bin, 'dirname'))
  const none = await run('/bin/bash', [path.join(ROOT, 'bin', 'realtime-kanban'), '--json'], { PATH: bin, THREEP_NODE_CANDIDATES: '', NVM_DIR: bin })
  assert.equal(none.status, 2, none.stderr)
  assert.deepEqual(Object.keys(JSON.parse(none.stdout)), ['v', 'state', 'message'])
  assert.match(none.stdout, /"state":"failed","message":"needs Node \d+-\d+; none found\."/)
})
