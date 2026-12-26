// Makes sure that the one kanban helper runs and that the one page is open; when both are, it does nothing (TRDD-RT5X9GDC, TRDD-3YR4FPV5).
// --stop ends the helper instead, when no page is open. --json is for a program that shows the page itself, such as the button in Herdr
// (TRDD-DNFV62OL): one line of JSON on stdout, nothing else there, and no browser. Unknown arguments are ignored.
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { configDir, readEndNote, readPageNote, readRunFile } from './run-file.mjs'
import { holderOf, isAlive, PORTS, RUNNING } from './single.mjs'

const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), 'server.mjs')
// --detach is the keep marker of the node-close hook; the process that must be kept is the helper, so it gets it too.
const KEEP = process.argv.includes('--detach') ? ['--detach'] : []
const JSON_ANSWER = process.argv.includes('--json')
const NO_BROWSER = JSON_ANSWER || process.argv.includes('--no-browser')
const STOP = process.argv.includes('--stop')
// The caller that --stop speaks for: the id that --json gave it.
const ID = process.argv.includes('--id') ? process.argv[process.argv.indexOf('--id') + 1] : undefined
const ms = (name, fallback) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback)
const WAIT_MS = ms('THREEP_KANBAN_WAIT_MS', 4000)
const SETTLE_MS = 1000
const RECENT_MS = 10 * 60 * 1000
// How long --stop waits for a page that is closing.
const CLOSING_MS = 3000
// The whole run ends within this, whatever the single waits below add up to. Node's own start-up counts against it.
const deadline = Date.now() + ms('THREEP_KANBAN_DEADLINE_MS', 25000) - process.uptime() * 1000
// Whole milliseconds: uptime has a fraction, and AbortSignal.timeout refuses one.
const left = () => Math.max(1, Math.floor(deadline - Date.now()))
const sleep = (time) => new Promise((done) => setTimeout(done, time))

function request(run, method, route, body) {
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
    req.end(body)
  })
}

async function liveHelper() {
  const run = readRunFile()
  return run && (await request(run, 'GET', '/health')) ? run : null
}

/** The exit code of a helper that has ended, null while it runs. */
function startHelper() {
  // The helper serves every session, so it must not carry the marks of the one that starts it: process cleaners end or
  // report what a session left behind by them. The home folder, so that no project or worktree is held open either.
  const env = { ...process.env }
  delete env.CLAUDE_PID
  delete env.CLAUDE_CODE_SESSION_ID
  const child = spawn(process.execPath, [SERVER, ...KEEP], { detached: true, stdio: 'ignore', windowsHide: true, env, cwd: os.homedir() })
  let ended = null
  child.on('error', () => { ended = -1 })
  child.on('exit', (code) => { ended = code ?? -1 })
  child.unref()
  return () => ended
}

/** Whether a helper holds one of the ports, also one that is only starting or too busy to answer. */
async function helperHoldsPort() {
  for (const port of PORTS) if ((await holderOf(port, Math.min(2000, left()))) === 'ours') return true
  return false
}

// Any number of launchers may be here at once: the helper that gets the port stays, and the others end by themselves.
async function ensureHelper() {
  let ended = null
  while (Date.now() < deadline) {
    const run = await liveHelper()
    if (run) return run
    const code = ended?.()
    if (typeof code === 'number' && code !== RUNNING) return null
    if ((ended === null || code === RUNNING) && !(await helperHoldsPort())) ended = startHelper()
    await sleep(100)
  }
  return null
}

/** Asks for the page until it is ours to open, or open. Null when the helper never answers. */
async function askForPage(run) {
  // The same id each time: an answer that came too late is given again, not lost with the page it grants.
  const id = randomUUID()
  const ask = JSON.stringify({ v: 1, id, configDir: path.resolve(configDir()) })
  let last = null
  do {
    last = (await request(run, 'POST', '/open', ask)) ?? last
    if (last && last.page !== 'coming') break
    await sleep(200)
  } while (Date.now() < deadline - 1000)
  return last && { ...last, id }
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

/** Why the last helper ended, when that took the page away from the reader a short time ago; read before the next one starts. */
function lastEnd() {
  const run = readRunFile()
  if (run && isAlive(run.pid)) return null
  // One that ends by itself removes its run file.
  if (run) return readPageNote() && 'The last helper was cut off while the page was open: it was killed, or the machine went off.'
  const note = readEndNote()
  if (!note?.pages || Date.now() - note.at > RECENT_MS) return null
  // It may hold the text of an error: no control characters on the terminal.
  return `The last helper ended at ${new Date(note.at).toTimeString().slice(0, 8)} while the page was open: ${note.why.replace(/\p{Cc}/gu, '')}`
}

const NO_ANSWER = 'the helper did not start or does not answer.'

/** Ends the helper when no page is open and none is on its way. The state, and what went wrong. */
async function stop() {
  const run = await liveHelper()
  if (!run) return (await helperHoldsPort()) ? { state: 'failed', message: NO_ANSWER } : { state: 'none' }
  // The browser of the caller may still be closing.
  const until = Math.min(deadline, Date.now() + CLOSING_MS)
  let reply
  for (;;) {
    reply = await request(run, 'POST', '/stop', JSON.stringify({ v: 1, id: ID }))
    if (reply?.page !== 'open' || Date.now() >= until) break
    await sleep(100)
  }
  // Another caller may have ended it in between; one of an older version does not know the order.
  if (!reply && (await liveHelper())) return { state: 'failed', message: 'the running helper does not take the order to end; it ends by itself 10 minutes after the page is closed.' }
  if (reply && reply.page !== 'stopped') return { state: reply.page }
  while (isAlive(run.pid)) {
    if (Date.now() >= deadline) return { state: 'failed', message: 'the helper was told to end and still runs.' }
    await sleep(20)
  }
  return { state: 'stopped' }
}

const STOP_LINES = {
  stopped: 'Realtime kanban: the helper has ended.',
  none: 'Realtime kanban: no helper was running.',
  open: 'The realtime kanban page is open: the helper goes on.',
  coming: 'Another call is opening the realtime kanban page: the helper goes on.',
}

function answer({ state, message, ...more }) {
  if (JSON_ANSWER) console.log(JSON.stringify({ v: 1, state, ...(message && { message }), ...more }))
  else if (message) console.error(`show-realtime-kanban: ${message}`)
  else console.log(STOP_LINES[state])
  return state === 'failed' ? 1 : 0
}

async function main() {
  if (STOP) return answer(await stop())
  const ended = lastEnd()
  const run = await ensureHelper()
  const reply = run && (await askForPage(run))
  if (!reply) return answer({ state: 'failed', message: NO_ANSWER })
  const url = `http://127.0.0.1:${run.port}/?n=${reply.nonce}`
  // The program shows the page by itself; it waits for no list of sessions.
  if (JSON_ANSWER) return answer(reply.page === 'yours' ? { state: 'yours', url, id: reply.id } : { state: reply.page })
  if (ended) console.log(ended)
  if (reply.page === 'yours') {
    const opened = NO_BROWSER || (await openBrowser(url))
    console.log(`Realtime kanban: ${url}`)
    if (!opened) console.log('Could not open a browser: open the URL above yourself.')
  } else {
    console.log(reply.page === 'open' ? 'The realtime kanban page is already open: no other page was opened.' : 'Another call is opening the realtime kanban page: no other page was opened.')
  }
  const instances = await waitForInstances(run)
  if (!instances.length) {
    console.log('No session has reported yet: the page fills by itself as they do.')
    return 0
  }
  // Project names come from the disk: no control characters on the terminal.
  const names = [...new Set(instances.map((i) => i.project.name.replace(/\p{Cc}/gu, '')))]
  console.log(`${instances.length} session${instances.length === 1 ? '' : 's'} reporting: ${names.join(', ')}`)
  return 0
}

process.exitCode = await main().catch((error) => answer({ state: 'failed', message: error.message }))
