// Starts or reuses the kanban helper, then opens the page (TRDD-RT5X9GDC). Unknown arguments are ignored.
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { runFilePath, ensureRunDir, readRunFile } from './run-file.mjs'

const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'server.mjs')
// --detach is the keep marker of the node-close hook; the process that must be kept is the helper, so it gets it too.
const KEEP = process.argv.includes('--detach') ? ['--detach'] : []
const NO_BROWSER = process.argv.includes('--no-browser')
const ms = (name, fallback) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback)
const WAIT_MS = ms('THREEP_KANBAN_WAIT_MS', 4000)
const SETTLE_MS = 1000
// Long, because a loaded machine was seen to take over 7 s just to start the helper; elsewhere it takes well under one.
const START_MS = ms('THREEP_KANBAN_START_MS', 20000)
// Longer than any launcher lives, so a slow one never loses its lock.
const STALE_LOCK_MS = 40000
// The whole run ends within this, whatever the single waits below add up to. Node's own start-up counts against it.
const deadline = Date.now() + ms('THREEP_KANBAN_DEADLINE_MS', 25000) - process.uptime() * 1000
// Whole milliseconds: uptime has a fraction, and AbortSignal.timeout refuses one.
const left = () => Math.max(1, Math.floor(deadline - Date.now()))
const sleep = (time) => new Promise((done) => setTimeout(done, time))

function request(run, method, route) {
  return new Promise((resolve) => {
    const req = http.request(
      { host: '127.0.0.1', port: run.port, method, path: route, headers: { 'x-kanban-token': run.token }, agent: false, signal: AbortSignal.timeout(Math.min(2000, left())) },
      (res) => {
        let text = ''
        res.on('data', (d) => { text += d })
        res.on('error', () => resolve(null))
        res.on('end', () => {
          try {
            const data = res.statusCode === 200 ? JSON.parse(text) : null
            resolve(data?.v === 1 ? data : null)
          } catch {
            resolve(null)
          }
        })
      },
    )
    req.on('error', () => resolve(null))
    req.end()
  })
}

async function liveHelper() {
  const run = readRunFile()
  return run && (await request(run, 'GET', '/health')) ? run : null
}

async function startHelper() {
  // The helper serves every session, so it must not carry the marks of the one that starts it: process cleaners end or
  // report what a session left behind by them. The home folder, so that no project or worktree is held open either.
  const env = { ...process.env }
  delete env.CLAUDE_PID
  delete env.CLAUDE_CODE_SESSION_ID
  const child = spawn(process.execPath, [SERVER, ...KEEP], { detached: true, stdio: 'ignore', windowsHide: true, env, cwd: os.homedir() })
  let failed = false
  child.on('error', () => { failed = true })
  child.on('exit', () => { failed = true })
  child.unref()
  const end = Math.min(deadline, Date.now() + START_MS)
  while (!failed && Date.now() < end) {
    await sleep(50)
    const run = await liveHelper()
    if (run) return run
  }
  return null
}

const isStale = (file) => {
  try {
    return Date.now() - fs.statSync(file).mtimeMs > STALE_LOCK_MS
  } catch {
    return false // gone meanwhile
  }
}

// Another launcher may have removed the claim first: that is the wanted end, not a failure.
function dropClaim(claim) {
  try {
    fs.rmdirSync(claim)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
}

// Only the launcher holding the claim folder may clear a stale lock, and it looks again first: else two launchers
// could each see the old lock and the second clear the fresh one the first had just made.
function breakStaleLock(lock) {
  if (!isStale(lock)) return
  const claim = `${lock}.break`
  try {
    fs.mkdirSync(claim)
  } catch {
    // Left by a launcher that died while holding it.
    if (isStale(claim)) dropClaim(claim)
    return
  }
  try {
    if (isStale(lock)) fs.rmSync(lock, { force: true })
  } finally {
    dropClaim(claim)
  }
}

// The lock makes two launches at the same moment end with one helper.
async function ensureHelper() {
  const running = await liveHelper()
  if (running) return running
  ensureRunDir()
  const lock = `${runFilePath()}.lock`
  while (Date.now() < deadline) {
    try {
      fs.closeSync(fs.openSync(lock, 'wx', 0o600))
    } catch (error) {
      if (error.code !== 'EEXIST') throw error
      breakStaleLock(lock)
      await sleep(100)
      continue
    }
    const release = () => fs.rmSync(lock, { force: true })
    process.once('exit', release)
    try {
      // Whoever held the lock before may have started it.
      return (await liveHelper()) ?? (await startHelper())
    } finally {
      release()
      process.off('exit', release)
    }
  }
  return liveHelper()
}

// Argument arrays and no shell: the URL is never parsed as a command.
function openBrowser(url) {
  const [command, args] = process.platform === 'darwin'
    ? ['open', [url]]
    : process.platform === 'win32'
      ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
      : ['xdg-open', [url]]
  return new Promise((resolve) => {
    const child = spawn(command, args, { detached: true, stdio: 'ignore' })
    child.on('error', () => resolve(false))
    child.on('exit', (code) => resolve(code === 0))
    child.unref()
    // Some openers stay until the browser closes.
    setTimeout(() => resolve(true), Math.min(1500, left()))
  })
}

// Instances report on their own tick, so wait until the number stops growing.
async function waitForInstances(run) {
  const end = Math.min(deadline, Date.now() + WAIT_MS)
  let instances = []
  let changed = Date.now()
  for (;;) {
    const health = await request(run, 'GET', '/health')
    if (health && health.instances.length !== instances.length) changed = Date.now()
    if (health) instances = health.instances
    if (Date.now() >= end || (instances.length && Date.now() - changed >= SETTLE_MS)) return instances
    await sleep(100)
  }
}

async function main() {
  const run = await ensureHelper()
  const reply = run && (await request(run, 'POST', '/nonce'))
  if (!reply) {
    console.error('show-realtime-kanban: the helper did not start or does not answer.')
    return 1
  }
  const url = `http://127.0.0.1:${run.port}/?n=${reply.nonce}`
  const opened = NO_BROWSER || (await openBrowser(url))
  const instances = await waitForInstances(run)
  console.log(`Realtime kanban: ${url}`)
  if (!opened) console.log('Could not open a browser: open the URL above yourself.')
  if (!instances.length) {
    console.log('No session has reported yet: the page fills by itself as they do.')
    return 0
  }
  // Project names come from the disk: no control characters on the terminal.
  const names = [...new Set(instances.map((i) => i.project.name.replace(/\p{Cc}/gu, '')))]
  console.log(`${instances.length} session${instances.length === 1 ? '' : 's'} reporting: ${names.join(', ')}`)
  return 0
}

process.exitCode = await main().catch((error) => {
  console.error(`show-realtime-kanban: ${error.message}`)
  return 1
})
