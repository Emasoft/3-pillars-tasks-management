// Helper of the realtime kanban page (TRDD-RT5X9GDC, "Wire contract", revision 3): loopback only, built-ins only. It
// finds the running sessions (sessions.mjs, and the reports of the mod kanban-live) and reads and watches the cards of
// their projects (projects.mjs).
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { globalProject, locate, watchProject } from './projects.mjs'
import { configDir, writeRunFile, removeRunFile } from './run-file.mjs'
import { listSessions } from './sessions.mjs'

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
const MAX_NONCES = 100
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
// The override exists for tests, which run before or without the real page files.
const WEB_DIR = process.env.THREEP_KANBAN_WEB_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'web')

const SCRIPT = 'text/javascript; charset=utf-8'
// A fixed list: a route never becomes a file name.
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
  ...Object.fromEntries(['app', 'glow', 'logic', 'markdown', 'tips', 'viewer'].map((name) => [`/${name}.js`, [`${name}.js`, SCRIPT]])),
}
const TOKEN_ROUTES = new Set(['GET /health', 'POST /nonce', 'POST /report'])
const HEADERS = {
  'x-content-type-options': 'nosniff',
  'cache-control': 'no-store',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
}
const NO_COOKIE = 'No access to this page: run /show-realtime-kanban to open it.\n'

const token = randomBytes(32).toString('hex')
const session = randomBytes(32).toString('hex')
const nonces = new Map() // nonce -> expiry
const instances = new Map() // id -> {id, seen: last report or 0, listed, place, key: project key, null while looked up}
const ended = new Map() // id -> when it said bye; kept while it is in the list: it is closing, or switched the page off
const projects = new Map() // key -> the watch of projects.mjs
const pages = new Set()
const GLOBAL = globalProject()
let shownInstances = '[]'
let idle = null
let port = 0

function same(given, secret) {
  const a = Buffer.from(typeof given === 'string' ? given : '')
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

function armIdle() {
  clearTimeout(idle)
  idle = pages.size ? null : setTimeout(() => process.exit(0), IDLE_MS)
}

// ---- state ----

const shown = () => [...instances.values()].filter((i) => projects.has(i.key))
const instanceList = () => shown().map((i) => ({ id: i.id, project: projects.get(i.key).project, cards: projects.get(i.key).cards.size }))

function broadcast(text) {
  for (const res of pages) {
    // A page that stopped reading would make us buffer without end; it reconnects and gets a new hello.
    if (res.writableLength > res.backlog) {
      pages.delete(res)
      res.destroy()
      armIdle()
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

function parseReport(text) {
  let r
  try {
    r = JSON.parse(text)
  } catch {
    return null
  }
  const ok = r !== null && typeof r === 'object' && r.v === 1 && isText(r.instance, MAX_ID) && r.instance !== '' && typeof r.bye === 'boolean' &&
    isText(r.projectDir, MAX_PATH) && [r.root, r.configDir].every((v) => isText(v, MAX_PATH) && path.isAbsolute(v) && !v.includes('\0'))
  return ok ? r : null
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

async function syncSessions() {
  const listed = await listSessions(configDir())
  const ids = new Set(listed?.map((s) => s.id))
  for (const { id, root } of listed ?? []) if (!ended.has(id)) join(id, { root, projectDir: '', configDir: configDir() }, { listed: true })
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
  res.write(hello)
  pages.add(res)
  armIdle()
  // The page asked for the full state: nothing a watcher missed may stay stale.
  for (const project of projects.values()) project.refresh()
  res.on('close', () => {
    if (pages.delete(res)) armIdle()
  })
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
    if (name === 'POST /nonce') {
      const now = Date.now()
      for (const [n, expiry] of nonces) if (expiry < now || nonces.size >= MAX_NONCES) nonces.delete(n)
      const nonce = randomBytes(32).toString('hex')
      nonces.set(nonce, now + NONCE_MS)
      armIdle() // a page is about to open: do not exit under it
      return sendJson(res, { v: 1, nonce })
    }
    return readBody(req, res, (text) => {
      const report = parseReport(text)
      if (!report) return send(res, 400, 'Not a kanban report.\n')
      if (!apply(report)) return send(res, 429, 'Too many instances.\n')
      sendJson(res, { v: 1 })
    })
  }

  if (req.method !== 'GET' || !(route === '/events' || route === '/card' || Object.hasOwn(FILES, route))) return send(res, 404, 'Unknown route.\n')
  const cookieName = `kanban_${port}`
  const nonce = route === '/' && at !== -1 ? new URLSearchParams(req.url.slice(at + 1)).get('n') : null
  if (nonce !== null) {
    const expiry = nonces.get(nonce)
    nonces.delete(nonce)
    if (!expiry || expiry < Date.now()) return send(res, 403, NO_COOKIE)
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
process.on('exit', () => {
  if (port) removeRunFile(process.pid)
})
// SIGHUP too: a helper run from a terminal gets it when the terminal closes, and it must not leave its run file behind.
for (const signal of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(signal, () => process.exit(0))

server.listen(0, '127.0.0.1', () => {
  port = server.address().port
  writeRunFile({ v: 1, port, token, pid: process.pid, started: new Date().toISOString() })
  armIdle()
  show(GLOBAL)
  watchSessions()
  setInterval(() => broadcast(': keep-alive\n\n'), KEEPALIVE_MS)
})
