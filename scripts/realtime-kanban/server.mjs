// Helper of the realtime kanban page (TRDD-RT5X9GDC, "Wire contract", revision 2): loopback only, built-ins only. Each
// running session reports where it runs; the helper reads and watches the cards of those projects (projects.mjs).
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import { locate, watchProject } from './projects.mjs'
import { writeRunFile, removeRunFile } from './run-file.mjs'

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
// A closing session says bye, so this is only for a killed one. It is long because a session's own timer was seen to run
// 20 to 40 s late on a host at load 230: a shorter limit would take live projects off the page and put them back.
const TIMEOUT_MS = ms('THREEP_KANBAN_INSTANCE_TIMEOUT_MS', 120000)
// The folders are watched; this scan is the safety net for what a watcher misses.
const POLL_MS = ms('THREEP_KANBAN_POLL_MS', 5000)
const KEEPALIVE_MS = ms('THREEP_KANBAN_KEEPALIVE_MS', 15000)
const NONCE_MS = ms('THREEP_KANBAN_NONCE_MS', 60000)
// The override exists for tests, which run before or without the real page files.
const WEB_DIR = process.env.THREEP_KANBAN_WEB_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), 'web')

const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
  '/app.css': ['app.css', 'text/css; charset=utf-8'],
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
const instances = new Map() // id -> {id, seen, place, project key or null while it is looked up}
const projects = new Map() // key -> the watch of projects.mjs
const pages = new Set()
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
  const used = new Set([...instances.values()].map((i) => i.key))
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

/** False when the instance table is full. */
function apply(report) {
  const { instance: id, bye } = report
  if (bye) {
    if (instances.delete(id)) prune()
    return true
  }
  const place = JSON.stringify([report.root, report.projectDir, report.configDir])
  const known = instances.get(id)
  if (known) known.seen = Date.now()
  // A root that did not exist is looked up again at each report: it may be a moment too early.
  if (known?.place === place && known.key !== undefined) return true
  if (!known && instances.size >= MAX_INSTANCES) return false
  // Moved to another project: the old one stays on the page until the new one is found.
  const instance = { id, seen: Date.now(), place, key: known?.key ?? null }
  instances.set(id, instance)
  locate(report).catch(() => null).then((found) => {
    // A bye or a later report came first.
    if (instances.get(id) !== instance) return
    instance.key = found?.project.key
    if (found) show(found)
    prune()
  })
  return true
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

  if (req.method !== 'GET' || !(route === '/events' || Object.hasOwn(FILES, route))) return send(res, 404, 'Unknown route.\n')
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
  setInterval(() => {
    const limit = Date.now() - TIMEOUT_MS
    let left = false
    for (const [id, instance] of instances) if (instance.seen < limit) left = instances.delete(id) || left
    if (left) prune()
  }, Math.min(1000, TIMEOUT_MS / 4))
  setInterval(() => broadcast(': keep-alive\n\n'), KEEPALIVE_MS)
})
