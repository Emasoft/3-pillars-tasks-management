// Helper of the realtime kanban page (TRDD-RT5X9GDC, "Wire contract"): loopback only, built-ins only, all state in memory.
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { fileURLToPath } from 'node:url'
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
const MAX_TEXT = 200
const MAX_PART_CARDS = 300
const MAX_INSTANCES = 64
const MAX_CARDS = 20000
const MAX_PAGES = 16
const MAX_NONCES = 100
const BACKLOG = 4 * 1024 * 1024

const ms = (name, fallback) => (Number(process.env[name]) > 0 ? Number(process.env[name]) : fallback)
const IDLE_MS = ms('THREEP_KANBAN_IDLE_MS', 10 * 60 * 1000)
// A closing session says bye, so this is only for a killed one. It is long because a reporter's tick took 20 to 40 s on
// a host at load 230, and a shorter limit would take live projects off the page and put them back.
const TIMEOUT_MS = ms('THREEP_KANBAN_INSTANCE_TIMEOUT_MS', 120000)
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
const instances = new Map() // id -> {id, project, cards: Set, seen, snapshot, buffer}
const cards = new Map() // k -> {card, owners: Set}
const touched = new Map() // k -> the card as JSON before this change, or null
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

const instanceList = () => [...instances.values()].map((i) => ({ id: i.id, project: i.project, cards: i.cards.size }))

function touch(k) {
  if (!touched.has(k)) touched.set(k, cards.has(k) ? JSON.stringify(cards.get(k).card) : null)
}

function own(instance, card) {
  if (!instance.cards.has(card.k) && instance.cards.size >= MAX_CARDS) return
  touch(card.k)
  let entry = cards.get(card.k)
  if (!entry) cards.set(card.k, (entry = { card, owners: new Set() }))
  entry.card = card // the newest report wins
  entry.owners.add(instance.id)
  instance.cards.add(card.k)
}

function disown(instance, k) {
  if (!instance.cards.delete(k)) return
  touch(k)
  const entry = cards.get(k)
  entry.owners.delete(instance.id)
  if (!entry.owners.size) cards.delete(k)
}

function drop(instance) {
  for (const k of [...instance.cards]) disown(instance, k)
  instances.delete(instance.id)
}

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

// One event per change set, and none for a report that changed nothing.
function flush() {
  const upsert = []
  const remove = []
  for (const [k, before] of touched) {
    const entry = cards.get(k)
    if (!entry) {
      if (before !== null) remove.push(k)
    } else if (JSON.stringify(entry.card) !== before) upsert.push(entry.card)
  }
  touched.clear()
  if (upsert.length || remove.length) broadcast(sse('cards', { upsert, remove }))
  const list = instanceList()
  const text = JSON.stringify(list)
  if (text !== shownInstances) {
    shownInstances = text
    broadcast(sse('instances', { instances: list }))
  }
}

// ---- reports ----

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
// Identity strings are refused, not cut: two long ids must never merge.
const isIdentity = (v) => typeof v === 'string' && v !== '' && v.length <= MAX_TEXT
const isRef = (v) => isObject(v) && typeof v.id === 'string' && /^[A-Z0-9]{8}$/.test(v.id) && (v.scope === 'project' || v.scope === 'local')
const keyOf = (project, ref) => `${project.key}/${ref.scope}/${ref.id}`
// By code points, as the reporter caps: a cut by UTF-16 units could split a character in two.
const capped = (v) => (v.length <= MAX_TEXT ? v : Array.from(v).slice(0, MAX_TEXT).join(''))

function cleanCard(project, raw) {
  if (!isRef(raw)) return null
  const card = { k: keyOf(project, raw), id: raw.id, scope: raw.scope }
  for (const name of ['column', 'title', 'taskType', 'created']) {
    const value = raw[name] ?? ''
    if (typeof value !== 'string') return null
    card[name] = capped(value)
  }
  card.project = project
  return card
}

function parseReport(text) {
  let r
  try {
    r = JSON.parse(text)
  } catch {
    return null
  }
  if (!isObject(r) || r.v !== 1 || !isIdentity(r.instance)) return null
  if (!isObject(r.project) || !isIdentity(r.project.key) || typeof r.project.name !== 'string') return null
  if (!Number.isSafeInteger(r.seq) || typeof r.full !== 'boolean' || typeof r.bye !== 'boolean') return null
  if (!Number.isInteger(r.part) || !Number.isInteger(r.parts) || r.part < 1 || r.part > r.parts || r.parts > MAX_CARDS) return null
  if (!Array.isArray(r.cards) || r.cards.length > MAX_PART_CARDS || !Array.isArray(r.gone)) return null
  const project = { key: r.project.key, name: capped(r.project.name) }
  return {
    ...r,
    project,
    cards: r.cards.map((c) => cleanCard(project, c)).filter(Boolean),
    gone: r.gone.filter(isRef).map((g) => keyOf(project, g)),
  }
}

function applyDelta(instance, delta) {
  for (const k of delta.gone) disown(instance, k)
  for (const card of delta.cards) own(instance, card)
}

// Parts are grouped by seq only; arrival order, not seq, decides what is newest, so a restarted counter cannot freeze an instance.
function applyFull(instance, report) {
  let buffer = instance.buffer
  if (!buffer || buffer.seq !== report.seq || buffer.total !== report.parts) {
    buffer = instance.buffer = { seq: report.seq, total: report.parts, parts: new Map(), size: 0, later: [], laterSize: 0 }
  }
  buffer.size -= buffer.parts.get(report.part)?.length ?? 0
  const part = report.cards.slice(0, MAX_CARDS - buffer.size)
  buffer.parts.set(report.part, part)
  buffer.size += part.length
  if (buffer.parts.size < buffer.total) return
  instance.buffer = null
  const next = new Map()
  for (let n = 1; n <= buffer.total; n++) for (const card of buffer.parts.get(n)) next.set(card.k, card)
  for (const k of [...instance.cards]) if (!next.has(k)) disown(instance, k)
  for (const card of next.values()) own(instance, card)
  // Deltas that arrived between the parts are newer than the parts.
  for (const delta of buffer.later) applyDelta(instance, delta)
}

// Returns the commands for the reply, or null when the instance table is full.
function apply(report) {
  let instance = instances.get(report.instance)
  // Same id in another project: the old cards are not its cards any more.
  if (instance && instance.project.key !== report.project.key) {
    drop(instance)
    instance = undefined
  }
  if (report.bye) {
    if (instance) drop(instance)
    flush()
    return []
  }
  if (!instance) {
    if (instances.size >= MAX_INSTANCES) return null
    instance = { id: report.instance, cards: new Set(), snapshot: !report.full, buffer: null }
    instances.set(instance.id, instance)
  }
  instance.project = report.project
  instance.seen = Date.now()
  if (report.full) applyFull(instance, report)
  else {
    applyDelta(instance, report)
    const buffer = instance.buffer
    if (buffer) {
      buffer.later.push({ gone: report.gone, cards: report.cards })
      buffer.laterSize += report.gone.length + report.cards.length + 1
      if (buffer.laterSize > MAX_CARDS) instance.buffer = null
    }
  }
  flush()
  const commands = instance.snapshot ? [{ cmd: 'snapshot' }] : []
  instance.snapshot = false
  return commands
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
  const hello = sse('hello', { v: 1, columns: COLUMNS, instances: instanceList(), cards: [...cards.values()].map((e) => e.card) })
  // The hello itself may be large and still draining when the first change comes.
  res.backlog = Buffer.byteLength(hello) + BACKLOG
  res.write(hello)
  pages.add(res)
  armIdle()
  for (const instance of instances.values()) instance.snapshot = true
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
      const commands = apply(report)
      if (!commands) return send(res, 429, 'Too many instances.\n')
      sendJson(res, { v: 1, commands })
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
process.on('SIGTERM', () => process.exit(0))
process.on('SIGINT', () => process.exit(0))

server.listen(0, '127.0.0.1', () => {
  port = server.address().port
  writeRunFile({ v: 1, port, token, pid: process.pid, started: new Date().toISOString() })
  armIdle()
  setInterval(() => {
    const limit = Date.now() - TIMEOUT_MS
    for (const instance of [...instances.values()]) if (instance.seen < limit) drop(instance)
    flush()
  }, Math.min(1000, TIMEOUT_MS / 4))
  setInterval(() => broadcast(': keep-alive\n\n'), KEEPALIVE_MS)
})
