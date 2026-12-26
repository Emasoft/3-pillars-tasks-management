// Helper of the realtime kanban page (TRDD-RT5X9GDC, "Wire contract", revision 3): loopback only, built-ins only. It
// finds the running sessions (sessions.mjs, and the reports of the mod kanban-live) and reads and watches the cards of
// their projects (projects.mjs).
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { globalProject, locate, watchProject } from './projects.mjs'
import { configDir, homeConfigDir, readPageNote, readRunFile, removePageNote, removeRunFile, writeEndNote, writePageNote, writeRunFile } from './run-file.mjs'
import { listSessions } from './sessions.mjs'
import { holderOf, isAlive, PORTS, RUNNING, WHO } from './single.mjs'

// Board order. A test holds this against DEFAULT_STATUSES and BRACKET_COLUMNS in src/.
const COLUMNS = [
  'proposal', 'planned',
  'backburner', 'approval', 'design', 'design_ai_review', 'design_human_review', 'todo', 'verify_assumptions', 'plan', 'dispatch',
  'dev', 'testing', 'ai_review', 'human_review', 'complete', 'publish', 'published', 'deploy', 'live', 'live_auditing',
  'blocked', 'failed', 'superseded',
  'refused', 'completed', 'cancelled',
]

const MAX_BODY = 1024 * 1024
const MAX_ID = 200
const MAX_PATH = 4096
const MAX_INSTANCES = 64
const MAX_PAGES = 16
const MAX_CONFIGS = 16
const BACKLOG = 4 * 1024 * 1024

const ms = (name, fallback) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback)
const IDLE_MS = ms('THREEP_KANBAN_IDLE_MS', 10 * 60 * 1000)
// Only for a session known from its reports alone; one in the list leaves with its process. Long, because the reports of
// a live session were seen more than two minutes apart on a host at load 900.
const TIMEOUT_MS = ms('THREEP_KANBAN_INSTANCE_TIMEOUT_MS', 300000)
const SESSIONS_MS = ms('THREEP_KANBAN_SESSIONS_MS', 2000)
// The folders are watched; this scan is the safety net for what a watcher misses.
const POLL_MS = ms('THREEP_KANBAN_POLL_MS', 20000)
const KEEPALIVE_MS = ms('THREEP_KANBAN_KEEPALIVE_MS', 15000)
// A report sent just before the bye can arrive after it, seconds later on a loaded machine.
const LATE_MS = ms('THREEP_KANBAN_LATE_MS', 15000)
const NONCE_MS = ms('THREEP_KANBAN_NONCE_MS', 60000)
// A page that disconnects may only be reloading: its place is kept this long.
const RELOAD_MS = ms('THREEP_KANBAN_RELOAD_MS', 10000)
// A page that was open when the last helper ended tries again every RETRY_MS, and gets this long to come back.
const RETRY_MS = 2000
const RETURN_MS = ms('THREEP_KANBAN_RETURN_MS', 15000)
// A program that takes the call on our port and says nothing for this long, and is not in the run file, is not a helper that is starting.
const SILENT_MS = ms('THREEP_KANBAN_SILENT_MS', 15000)
// The override exists for tests, which run before or without the real page files.
const WEB_DIR = process.env.THREEP_KANBAN_WEB_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'web')

const SCRIPT = 'text/javascript; charset=utf-8'
// A fixed list: a route never becomes a file name.
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
  ...Object.fromEntries(['app', 'glow', 'halo', 'logic', 'markdown', 'tips', 'viewer'].map((name) => [`/${name}.js`, [`${name}.js`, SCRIPT]])),
}
const TOKEN_ROUTES = new Set(['GET /health', 'POST /open', 'POST /stop', 'POST /report'])
const HEADERS = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}
// A browser that was closed brings the tab back without its access (TRDD-UKN30LKN).
const NO_COOKIE = 'This tab has no access to the realtime kanban, for example because the browser was closed since. Close this tab and run /show-realtime-kanban: it opens the page, or says that it is open already.\n'

const token = randomBytes(32).toString('hex')
// The page of the last helper keeps its access, so it comes back by itself and no second one has to be opened beside it.
const lastPage = readPageNote()
const session = lastPage ?? randomBytes(32).toString('hex')
let nonce = null // {id, value, until}: the address handed out last, and the caller that got it
// Until then one page is on its way or may come back, so nobody else gets an address.
let coming = 0
// The caller whose page is on its way, null when it is one that was open and may come back.
let comingFor = null
const configs = new Set() // the config folders whose sessions are shown and where the mod finds the run file
const instances = new Map() // id -> {id, seen: last report or 0, listed, place, key: project key, null while looked up}
const ended = new Map() // id -> when it said bye; kept while it is in the list: it is closing, or switched the page off
const projects = new Map() // key -> the watch of projects.mjs
const pages = new Set()
const GLOBAL = globalProject()
let shownInstances = '[]'
let idle = null
let port = 0
let run = null
let why = 'no reason known'

function same(given, secret) {
  const a = Buffer.from(typeof given === 'string' ? given : '')
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function armIdle() {
  clearTimeout(idle)
  idle = pages.size ? null : setTimeout(() => end('no page was open for a while'), IDLE_MS)
}

function end(reason) {
  why = reason
  process.exit(0)
}

/** What went wrong and in which line of the helper, without the folders and without anything that could be a secret. */
function tell(error) {
  const [first, ...frames] = String(error?.stack ?? error).split('\n')
  const frame = frames.find((line) => line.includes('realtime-kanban')) ?? ''
  return `${first}${frame && ` ${frame.trim()}`}`
    .replace(/[^\s'"`(]*[\\/]/g, '')
    .replace(/[0-9a-f]{32,}/gi, '…')
    .slice(0, 300)
}

// ---- state ----

const shown = () => [...instances.values()].filter((i) => projects.has(i.key))
const instanceList = () => shown().map((i) => ({ id: i.id, project: projects.get(i.key).project, cards: projects.get(i.key).cards.size }))

function broadcast(text) {
  for (const res of pages) {
    // A page that stopped reading would make us buffer without end; it reconnects and gets a new hello.
    if (res.writableLength > res.backlog) {
      pageGone(res)
      res.destroy()
    } else res.write(text)
  }
}

const sse = (event, data) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`

function tellInstances() {
  const list = instanceList()
  const text = JSON.stringify(list)
  if (text === shownInstances) return
  shownInstances = text
  broadcast(sse('instances', { instances: list }))
}

// A project leaves the page with its last session.
function prune() {
  // The global cards belong to no session: they stay while the helper runs.
  const used = new Set([GLOBAL.project.key, ...[...instances.values()].map((i) => i.key)])
  for (const [key, watch] of projects) {
    if (used.has(key)) continue
    watch.stop()
    projects.delete(key)
    if (watch.cards.size) broadcast(sse('cards', { upsert: [], remove: [...watch.cards.keys()] }))
  }
  tellInstances()
}

function show(found) {
  const { key } = found.project
  if (projects.has(key)) return
  projects.set(key, watchProject(found, POLL_MS, (change) => {
    broadcast(sse('cards', change))
    tellInstances()
  }))
}

// ---- reports ----

const isText = (v, max) => typeof v === 'string' && v.length <= max
const isConfig = (v) => isText(v, MAX_PATH) && path.isAbsolute(v) && !v.includes('\0')

const isAsk = (r) => isText(r.id, MAX_ID) && r.id !== '' && isConfig(r.configDir)
const isStop = (r) => r.id === undefined || isText(r.id, MAX_ID)
const isReport = (r) => isText(r.instance, MAX_ID) && r.instance !== '' && typeof r.bye === 'boolean' && isText(r.projectDir, MAX_PATH) && [r.root, r.configDir].every(isConfig)

function parse(text, isValid) {
  try {
    const r = JSON.parse(text)
    return r?.v === 1 && isValid(r) ? r : null
  } catch {
    return null
  }
}

/** Puts a session on the page; false when the table is full. */
function join(id, where, source) {
  const known = instances.get(id)
  if (!known && instances.size >= MAX_INSTANCES) return false
  if (known) Object.assign(known, source)
  // A listed session is placed by the list alone: the two sources may spell or see its folder differently.
  if (known?.listed && !source.listed) return true
  const place = JSON.stringify(where)
  // No project found is looked up again each time: its design folder may be made later.
  if (known?.place === place && known.key !== undefined) return true
  // Moved to another project: the old one stays on the page until the new one is found.
  const instance = { id, seen: 0, listed: false, ...known, ...source, place, key: known?.key ?? null }
  instances.set(id, instance)
  locate(where).catch(() => null).then((found) => {
    // A bye or a later report came first.
    if (instances.get(id) !== instance) return
    instance.key = found?.project.key
    if (found) show(found)
    prune()
  })
  return true
}

function apply({ instance: id, bye, root, projectDir, configDir: config }) {
  if (!bye) {
    if (Date.now() - ended.get(id) < LATE_MS) return true
    ended.delete(id)
    return join(id, { root, projectDir, configDir: config }, { seen: Date.now() })
  }
  ended.set(id, Date.now())
  if (instances.delete(id)) prune()
  return true
}

/** Shows the sessions of this config folder too, and puts the run file where their mod looks for it. */
function adopt(config) {
  if (configs.has(config) || configs.size >= MAX_CONFIGS) return
  configs.add(config)
  try {
    writeRunFile(run, config)
  } catch (error) {
    if (config === homeConfigDir()) throw error
    console.error(`kanban: no run file in ${config}: ${error.message}`)
  }
}

async function syncSessions() {
  const lists = await Promise.all([...configs].map(async (config) => (await listSessions(config))?.map((found) => ({ ...found, config }))))
  // One list that cannot be read could hold any of the sessions that are missing.
  const listed = lists.every(Boolean) ? lists.flat() : null
  const ids = new Set(listed?.map((s) => s.id))
  for (const { id, root, config } of lists.flatMap((list) => list ?? [])) if (!ended.has(id)) join(id, { root, projectDir: '', configDir: config }, { listed: true })
  if (listed) for (const [id, at] of ended) if (!ids.has(id) && Date.now() - at >= LATE_MS) ended.delete(id)
  const limit = Date.now() - TIMEOUT_MS
  let left = false
  for (const [id, instance] of instances) {
    // Out of a readable list means that the process ended, whatever it reported just before.
    if (instance.listed ? listed && !ids.has(id) : instance.seen < limit) left = instances.delete(id) || left
  }
  if (left) prune()
}

// One look after the other: a slow one must not run into the next.
function watchSessions() {
  syncSessions().catch((error) => console.error(`kanban: reading the sessions failed: ${error.message}`)).finally(() => setTimeout(watchSessions, SESSIONS_MS))
}

// ---- http ----

function send(res, status, body, type = 'text/plain; charset=utf-8', extra = {}) {
  res.writeHead(status, { ...HEADERS, 'content-type': type, ...extra })
  res.end(body)
}
const sendJson = (res, data) => send(res, 200, JSON.stringify(data), 'application/json')

function readBody(req, res, done) {
  const tooBig = () => {
    res.on('finish', () => req.destroy())
    send(res, 413, 'Body over 1 MiB.\n', undefined, { connection: 'close' })
  }
  if (Number(req.headers['content-length']) > MAX_BODY) return tooBig()
  const chunks = []
  let size = 0
  const collect = (chunk) => {
    size += chunk.length
    if (size <= MAX_BODY) return chunks.push(chunk)
    req.off('data', collect)
    req.pause()
    tooBig()
  }
  req.on('data', collect)
  req.on('end', () => {
    if (size <= MAX_BODY) done(Buffer.concat(chunks).toString('utf8'))
  })
}

function openPage(req, res) {
  if (pages.size >= MAX_PAGES) return send(res, 429, 'Too many open kanban pages: close one and reload.\n')
  res.writeHead(200, { ...HEADERS, 'content-type': 'text/event-stream; charset=utf-8' })
  const hello = sse('hello', { v: 1, columns: COLUMNS, instances: instanceList(), cards: [...projects.values()].flatMap((p) => [...p.cards.values()]) })
  // The hello itself may be large and still draining when the first change comes.
  res.backlog = Buffer.byteLength(hello) + BACKLOG
  res.write(`retry: ${RETRY_MS}\n${hello}`)
  pages.add(res)
  coming = 0
  if (pages.size === 1) keepNote(() => writePageNote(session))
  armIdle()
  // The page asked for the full state: nothing a watcher missed may stay stale.
  for (const project of projects.values()) project.refresh()
  res.on('close', () => pageGone(res))
}

// Without the note a page only does not come back by itself after a crash of the helper: no reason to end over it.
function keepNote(change) {
  try {
    change()
  } catch (error) {
    console.error(`kanban: the note of the open page: ${error.message}`)
  }
}

function pageGone(res) {
  if (!pages.delete(res)) return
  if (!pages.size) {
    coming = Date.now() + RELOAD_MS
    comingFor = null
    keepNote(removePageNote)
  }
  armIdle()
}

/** One page: only one caller gets an address, and none while a page is open or on its way. */
function grantPage(id) {
  if (pages.size) return { v: 1, page: 'open' }
  if (nonce?.id === id && Date.now() < nonce.until) return { v: 1, page: 'yours', nonce: nonce.value }
  if (Date.now() < coming) return { v: 1, page: 'coming' }
  nonce = { id, value: randomBytes(32).toString('hex'), until: Date.now() + NONCE_MS }
  coming = nonce.until
  comingFor = id
  armIdle() // a page is about to open: do not exit under it
  return { v: 1, page: 'yours', nonce: nonce.value }
}

/**
 * Whether the helper may end for a caller that has closed its page (TRDD-DNFV62OL): `stopped`, or why not. Never under a page, and never while the
 * page of another caller is on its way. A page that has just gone may be reloading, but there is one page: it is the one of the caller.
 */
function mayStop(id) {
  if (pages.size) return 'open'
  return Date.now() < coming && comingFor !== null && comingFor !== id ? 'coming' : 'stopped'
}

// Only a card on the board can be read, by its key: no path comes from the page.
async function sendCard(res, k) {
  const watch = [...projects.values()].find((p) => p.cards.has(k))
  const read = await watch?.read(k)
  const card = watch?.cards.get(k)
  if (!read || !card) return send(res, 404, 'No such card.\n')
  sendJson(res, { v: 1, card, ...read })
}

function handle(req, res) {
  const host = req.headers.host
  if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return send(res, 403, 'Refused: wrong Host.\n')
  const { origin } = req.headers
  if (origin !== undefined && origin !== `http://${host}`) return send(res, 403, 'Refused: foreign Origin.\n')
  if (req.method === 'OPTIONS') return send(res, 405, 'Refused: no cross-origin access.\n')
  const at = req.url.indexOf('?')
  const route = at === -1 ? req.url : req.url.slice(0, at)
  const name = `${req.method} ${route}`

  if (TOKEN_ROUTES.has(name)) {
    if (!same(req.headers['x-kanban-token'], token)) return send(res, 401, 'Wrong token.\n')
    if (name === 'GET /health') return sendJson(res, { v: 1, pid: process.pid, pages: pages.size, instances: instanceList() })
    return readBody(req, res, (text) => {
      const said = parse(text, name === 'POST /open' ? isAsk : name === 'POST /stop' ? isStop : isReport)
      if (said && name === 'POST /stop') {
        const page = mayStop(said.id)
        if (page === 'stopped') {
          // No page of this helper comes back, so the next one has none to wait for.
          keepNote(removePageNote)
          server.close() // nobody gets an address of a helper that is ending
          res.on('close', () => end('a caller that had closed the page ended it'))
        }
        return sendJson(res, { v: 1, page })
      }
      if (said && name === 'POST /open') {
        adopt(said.configDir)
        return sendJson(res, grantPage(said.id))
      }
      if (!said) return send(res, 400, 'Not a kanban request.\n')
      if (!apply(said)) return send(res, 429, 'Too many instances.\n')
      sendJson(res, { v: 1 })
    })
  }

  // No secret in it: it tells another helper of this user, or its launcher, that this port is taken by one.
  if (name === 'GET /who') return sendJson(res, { v: 1, kanban: WHO })
  if (req.method !== 'GET' || !(route === '/events' || route === '/card' || Object.hasOwn(FILES, route))) return send(res, 404, 'Unknown route.\n')
  const cookieName = `kanban_${port}`
  const given = route === '/' && at !== -1 ? new URLSearchParams(req.url.slice(at + 1)).get('n') : null
  if (given !== null) {
    const known = nonce !== null && Date.now() < nonce.until && same(given, nonce.value)
    if (!known) return send(res, 403, NO_COOKIE)
    nonce = null
    return send(res, 302, '', undefined, { location: '/', 'set-cookie': `${cookieName}=${session}; HttpOnly; SameSite=Strict; Path=/` })
  }
  const cookie = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).find((c) => c.startsWith(`${cookieName}=`))
  if (!same(cookie?.slice(cookieName.length + 1), session)) return send(res, 403, NO_COOKIE)
  if (route === '/events') return openPage(req, res)
  if (route === '/card') return sendCard(res, new URLSearchParams(at === -1 ? '' : req.url.slice(at + 1)).get('k') ?? '')
  const [file, type] = FILES[route]
  fs.readFile(path.join(WEB_DIR, file), (error, data) => {
    if (error) return send(res, 404, 'Page file missing.\n')
    send(res, 200, data, type)
  })
}

const server = http.createServer(handle)
// Only looks: the helper still ends as Node ends on an error.
process.on('uncaughtExceptionMonitor', (error) => { why = tell(error) })
process.on('exit', () => {
  // One that found another helper on the port was never the helper.
  if (!run) return
  for (const config of configs) removeRunFile(process.pid, config)
  try {
    writeEndNote(why, pages.size)
  } catch {
    // It ends in any case.
  }
})
// SIGHUP too: a helper run from a terminal gets it when the terminal closes, and it must not leave its run file behind.
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => end(signal))

const listen = (candidate) => new Promise((resolve) => {
  const done = (code) => {
    server.off('error', failed)
    server.off('listening', bound)
    resolve(code)
  }
  const failed = (error) => done(error.code)
  const bound = () => {
    port = candidate // at once: the next caller may already ask who this is
    done(null)
  }
  server.once('error', failed)
  server.once('listening', bound)
  server.listen(candidate, '127.0.0.1')
})

/** Takes the port of this user, or ends: there is one helper on the machine (single.mjs). */
async function takePort() {
  const giveUp = Date.now() + SILENT_MS
  for (const candidate of PORTS) {
    for (;;) {
      const failure = await listen(candidate)
      if (failure === null) {
        // An earlier helper may have had to go to another port, while another program held this one.
        const other = readRunFile()
        if (other && other.port !== candidate && isAlive(other.pid) && (await holderOf(other.port)) === 'ours') process.exit(RUNNING)
        return
      }
      const holder = failure === 'EADDRINUSE' ? await holderOf(candidate) : 'foreign'
      if (holder === 'ours') process.exit(RUNNING)
      if (holder === 'foreign' || Date.now() > giveUp) break
      // Free: it has just ended. Silent: it may be a helper that is starting.
      await new Promise((done) => setTimeout(done, 100))
    }
  }
  throw new Error(`other programs hold the ports ${PORTS.join(', ')}`)
}

await takePort()
run = { v: 1, port, token, pid: process.pid, started: new Date().toISOString() }
for (const config of [homeConfigDir(), configDir()]) adopt(config)
armIdle()
if (lastPage) {
  coming = Date.now() + RETURN_MS
  setTimeout(() => { if (!pages.size) keepNote(removePageNote) }, RETURN_MS)
}
show(GLOBAL)
watchSessions()
setInterval(() => broadcast(': keep-alive\n\n'), KEEPALIVE_MS)
