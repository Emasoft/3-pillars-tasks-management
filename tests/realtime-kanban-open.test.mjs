// TRDD-RT5X9GDC: the launcher starts or reuses the one helper. Every helper it spawns is recorded by a preload, so none outlives a test.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const OPEN = path.join(ROOT, 'scripts', 'realtime-kanban', 'open.mjs')
const OPEN_SH = path.join(ROOT, 'scripts', 'realtime-kanban', 'open.sh')
const URL_LINE = /http:\/\/127\.0\.0\.1:(\d+)\/\?n=([0-9a-f]{64})/
let temp, env, spawned, runFile

beforeEach(() => {
  temp = fs.mkdtempSync(path.join(os.tmpdir(), '3p-kanban-open-'))
  spawned = path.join(temp, 'helpers.log')
  const preload = path.join(temp, 'record.cjs')
  fs.writeFileSync(preload, `if ((process.argv[1] || '').endsWith('server.mjs')) require('node:fs').appendFileSync(${JSON.stringify(spawned)}, process.pid + ' ' + process.argv.slice(2).join(' ') + '\\n'), require('node:fs').writeFileSync(${JSON.stringify(path.join(temp, 'marks.json'))}, JSON.stringify([process.env.CLAUDE_PID, process.env.CLAUDE_CODE_SESSION_ID, process.cwd()]))\n`)
  env = {
    ...process.env,
    CLAUDE_CONFIG_DIR: path.join(temp, 'config'),
    NODE_OPTIONS: `--require ${preload}`,
    // A backstop: a helper the cleanup misses still ends on its own.
    THREEP_KANBAN_IDLE_MS: '60000',
    THREEP_KANBAN_WAIT_MS: '300',
    // A loaded host can take seconds just to start Node; the real time budget has its own test.
    THREEP_KANBAN_START_MS: '60000',
    THREEP_KANBAN_DEADLINE_MS: '90000',
  }
  runFile = path.join(env.CLAUDE_CONFIG_DIR, '3-pillars', 'kanban-live', 'run.json')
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
  const pids = helpers().map((line) => Number(line.split(' ')[0]))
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
  const second = await launch()
  assert.equal(second.status, 0, second.stderr)
  assert.equal(readRun().pid, started.pid)
  assert.deepEqual(helpers(), [`${started.pid} --detach`])
})

test('the helper carries no mark of the session that starts it, and sits in the home folder', async () => {
  const result = await launch(undefined, { CLAUDE_PID: '1', CLAUDE_CODE_SESSION_ID: 'x', HOME: temp })
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(temp, 'marks.json'), 'utf8')), [null, null, fs.realpathSync(temp)])
})

test('two launchers at the same moment end with one helper', async () => {
  const [a, b] = await Promise.all([launch(), launch()])
  assert.equal(a.status, 0, a.stderr)
  assert.equal(b.status, 0, b.stderr)
  assert.equal(URL_LINE.exec(a.stdout)[1], URL_LINE.exec(b.stdout)[1])
  assert.equal(helpers().length, 1, helpers().join(', '))
  assert.ok(!fs.existsSync(`${runFile}.lock`))
})

test('replaces a dead helper and a stale lock', async () => {
  fs.mkdirSync(path.dirname(runFile), { recursive: true })
  fs.writeFileSync(runFile, JSON.stringify({ v: 1, port: 9, token: 'x', pid: 999999 }))
  fs.writeFileSync(`${runFile}.lock`, '')
  const old = new Date(Date.now() - 60000)
  fs.utimesSync(`${runFile}.lock`, old, old)
  const result = await launch()
  assert.equal(result.status, 0, result.stderr)
  assert.notEqual(readRun().pid, 999999)
  assert.equal(helpers().length, 1)
})

test('two launchers over one stale lock and a stale claim end with one helper', async () => {
  fs.mkdirSync(path.dirname(runFile), { recursive: true })
  const old = new Date(Date.now() - 60000)
  fs.writeFileSync(`${runFile}.lock`, '')
  fs.mkdirSync(`${runFile}.lock.break`)
  for (const left of [`${runFile}.lock`, `${runFile}.lock.break`]) fs.utimesSync(left, old, old)
  const [a, b] = await Promise.all([launch(), launch()])
  assert.equal(a.status, 0, a.stderr)
  assert.equal(b.status, 0, b.stderr)
  assert.equal(helpers().length, 1, helpers().join(', '))
  assert.ok(!fs.existsSync(`${runFile}.lock`))
  assert.ok(!fs.existsSync(`${runFile}.lock.break`))
})

// On the real budgets; the limit is the launcher's own, so a slow host shows a slow start and not a failure.
test('a normal start works on the default budgets', async () => {
  const result = await launch(['--no-browser'], { THREEP_KANBAN_START_MS: '', THREEP_KANBAN_DEADLINE_MS: '', THREEP_KANBAN_WAIT_MS: '' })
  assert.equal(result.status, 0, result.stderr)
  assert.ok(result.ms < 30000, `took ${result.ms} ms`)
})
test('reports the number of instances and their project names, without control characters', async () => {
  assert.equal((await launch()).status, 0)
  const { port, token } = readRun()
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
  const result = await launch(['--no-browser'], { CLAUDE_CONFIG_DIR: file })
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.stderr.trim())
})

test('gives up by itself within its own time budget', async () => {
  // A fresh lock held by nobody: the launcher can neither start a helper nor find one.
  fs.mkdirSync(path.dirname(runFile), { recursive: true })
  fs.writeFileSync(`${runFile}.lock`, '')
  const result = await launch(['--no-browser'], { THREEP_KANBAN_DEADLINE_MS: '4000.5' })
  assert.equal(result.status, 1, result.stdout)
  assert.ok(result.ms < 15000, `took ${result.ms} ms`)
  assert.equal(helpers().length, 0)
})

// The opener is looked up on PATH, so a fake one records the call and no real browser ever opens.
const posix = process.platform === 'darwin' || process.platform === 'linux'
const opener = process.platform === 'darwin' ? 'open' : 'xdg-open'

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
