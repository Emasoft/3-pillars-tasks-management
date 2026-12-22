// The cards of one project, read and watched by the helper (TRDD-RT5X9GDC, "Wire contract", revision 2). The mod of each
// session does not read them: through its host every file read is a call that can take seconds on a loaded
// machine, while here a scan of 700 cards takes a fraction of one.
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'

const ZONES = ['tasks', 'proposals', 'archived']
const HEAD_BYTES = 4096
const MORE_BYTES = 262144
const READS_AT_ONCE = 64
const MAX_CARDS = 20000
const MAX_TEXT = 200
// One write is a few events: a temp file, a rename, often a second folder.
const SETTLE_MS = 40
const RECHECK_MS = 150
const CARD_NAME = /^TRDD-(\d{8}_\d{6})[+-]\d{4}-([A-Za-z0-9]{8})-/

const isGone = (error) => error.code === 'ENOENT' || error.code === 'ENOTDIR'
const realOf = (dir) => fsp.realpath(dir).catch(() => null)
const isFolder = (dir) => fsp.stat(dir).then((s) => s.isDirectory(), () => false)

// ---- a card file ----

// One line, at most 200 characters (code points: a cut by UTF-16 units could split one).
const textOf = (value) => Array.from(value.replace(/\p{Cc}/gu, ' ')).slice(0, MAX_TEXT).join('')

/** A YAML scalar of one line: double-quoted (JSON), single-quoted, or plain without its comment. */
function scalarOf(raw) {
  const value = raw.trim()
  const close = value.length > 1 ? value.lastIndexOf(value[0]) : 0
  if (value.startsWith('"')) {
    try {
      return String(JSON.parse(value))
    } catch {
      return close > 0 ? value.slice(1, close) : value.slice(1)
    }
  }
  if (value.startsWith("'")) return (close > 0 ? value.slice(1, close) : value.slice(1)).replaceAll("''", "'")
  const plain = value.startsWith('#') ? '' : value.replace(/\s+#.*$/, '')
  return plain === '~' || plain === 'null' ? '' : plain
}

/** The fields of the first fence, or 'open' when its closing line is not in the text, or null when there is no header. */
export function headerOf(text) {
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/)
  if (lines[0].trimEnd() !== '---') return null
  const end = lines.findIndex((line, at) => at > 0 && line.trimEnd() === '---')
  if (end === -1) return 'open'
  const fields = {}
  for (const line of lines.slice(1, end)) {
    const found = /^(trdd-id|title|column|task-type):(?:\s(.*))?$/.exec(line)
    // The first value of a key wins, as on the board.
    if (found && !Object.hasOwn(fields, found[1])) fields[found[1]] = textOf(scalarOf(found[2] ?? ''))
  }
  return fields
}

async function readHeader(file, size) {
  const handle = await fsp.open(file)
  try {
    const read = async (length) => {
      const { buffer, bytesRead } = await handle.read(Buffer.alloc(length), 0, length, 0)
      return headerOf(buffer.toString('utf8', 0, bytesRead))
    }
    const header = await read(HEAD_BYTES)
    return header === 'open' && size > HEAD_BYTES ? await read(MORE_BYTES) : header
  } finally {
    await handle.close()
  }
}

function cardOf(project, scope, name, header) {
  const named = CARD_NAME.exec(name)
  const id = [header['trdd-id'], named?.[2]].map((v) => (v ?? '').toUpperCase()).find((v) => /^[A-Z0-9]{8}$/.test(v))
  if (!id || !header['trdd-id']) return null
  // A LOCAL card kept inside the project's own design folder is known by its name.
  const at = /_localscope\.md$/i.test(name) ? 'local' : scope
  return {
    k: `${project.key}/${at}/${id}`, id, scope: at,
    column: header.column ?? '', title: header.title ?? '', taskType: header['task-type'] ?? '', created: named?.[1] ?? '', project,
  }
}

// ---- a project ----

/** The folders from `dir` up, `dir` first. */
function upward(dir) {
  const found = [dir]
  while (path.dirname(dir) !== dir) found.push((dir = path.dirname(dir)))
  return found
}

/**
 * The project a session runs in: the real path of its root, or the nearest folder above it, below the home folder, that
 * has design/tasks. Null when the root does not exist or no design folder is there: most sessions have no cards.
 */
export async function locate({ root, projectDir, configDir }) {
  const real = await realOf(root)
  if (!real) return null
  let found = real
  if (!(await isFolder(path.join(real, 'design')))) {
    const home = await realOf(os.homedir())
    for (const dir of upward(real)) {
      if (dir === home) break
      if (await isFolder(path.join(dir, 'design', 'tasks'))) {
        found = dir
        break
      }
    }
  }
  // The LOCAL folder is named after the path as typed, not the real one (src/lib/pillar/state-dir.ts): of the two
  // spellings the session has, the one that is this project.
  let typed = found
  for (const candidate of [projectDir, ...upward(root)]) {
    if (candidate && (await realOf(candidate)) === found) {
      typed = candidate
      break
    }
  }
  const bases = [
    ['project', path.join(found, 'design')],
    ['local', path.join(found, '.claude', 'local', 'design')],
    ['local', path.join(configDir, 'projects', typed.replace(/[^A-Za-z0-9]/g, '-'), 'design')],
  ]
  if (!(await Promise.all(bases.map(([, base]) => isFolder(base)))).includes(true)) return null
  return {
    project: { key: createHash('sha256').update(found).digest('hex'), name: textOf(path.basename(found) || found) },
    folders: bases.flatMap(([scope, base]) => ZONES.map((zone) => ({ scope, dir: path.join(base, zone) }))),
  }
}

async function inPool(jobs, run) {
  let next = 0
  const worker = async () => {
    while (next < jobs.length) await run(jobs[next++])
  }
  await Promise.all(Array.from({ length: Math.min(READS_AT_ONCE, jobs.length) }, worker))
}

/** Reads a project's cards, then calls changed({upsert, remove}) for each change until stop(). */
export function watchProject({ project, folders }, pollMs, changed) {
  let files = new Map() // path -> {stamp, mtimeMs, card}
  const cards = new Map() // k -> card, as last told
  const missing = new Set()
  const watchers = new Map()
  let timer = null
  let busy = false
  let again = false
  let stopped = false

  function request(delay = SETTLE_MS) {
    if (stopped) return
    if (busy) again = true
    else timer ??= setTimeout(run, delay)
  }

  function unwatch(dir) {
    watchers.get(dir)?.close()
    watchers.delete(dir)
  }

  function watch(dir) {
    if (watchers.has(dir)) return
    try {
      const watcher = fs.watch(dir, () => request())
      watcher.on('error', () => unwatch(dir))
      watchers.set(dir, watcher)
    } catch {
      // No watcher to be had (a limit, a network folder): the regular scan still sees every change.
    }
  }

  async function run() {
    timer = null
    busy = true
    again = false
    try {
      await scan()
    } catch (error) {
      console.error(`kanban: a scan of ${project.name} failed: ${error.message}`)
    }
    busy = false
    if (again) request()
  }

  async function scan() {
    const next = new Map()
    const jobs = []
    await Promise.all(folders.map(async ({ scope, dir }) => {
      let names
      try {
        names = await fsp.readdir(dir)
        watch(dir)
      } catch (error) {
        if (isGone(error)) return unwatch(dir)
        // Unreadable for now: its cards are not gone.
        for (const [file, held] of files) if (path.dirname(file) === dir) next.set(file, held)
        return
      }
      for (const name of names) if (/\.md$/i.test(name)) jobs.push({ scope, name, file: path.join(dir, name) })
    }))
    await inPool(jobs, async ({ scope, name, file }) => {
      const held = files.get(file)
      try {
        const stat = await fsp.stat(file)
        if (!stat.isFile()) return
        const stamp = `${stat.mtimeMs}:${stat.size}:${stat.ino}`
        if (held?.stamp === stamp) return next.set(file, held)
        const header = await readHeader(file, stat.size)
        const card = header && header !== 'open' ? cardOf(project, scope, name, header) : null
        // Caught half-written: the last known card stays, and with no stamp the file is read again at the next scan.
        next.set(file, card || !held?.card ? { stamp, mtimeMs: stat.mtimeMs, card } : { ...held, stamp: '' })
      } catch (error) {
        if (!isGone(error) && held) next.set(file, held)
      }
    })
    if (stopped) return
    files = next
    tell()
  }

  function tell() {
    // Two files can hold one id for a moment, when a card moves between folders: the newer one counts.
    const best = new Map()
    for (const [file, { mtimeMs, card }] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
      if (card && !(best.get(card.k)?.mtimeMs >= mtimeMs)) best.set(card.k, { mtimeMs, card, file })
    }
    const upsert = []
    const remove = []
    for (const [k, { card }] of best) {
      missing.delete(k)
      const old = cards.get(k)
      if (!old && cards.size >= MAX_CARDS) continue
      if (!old || JSON.stringify(old) !== JSON.stringify(card)) upsert.push(card)
      cards.set(k, card)
    }
    for (const k of cards.keys()) {
      if (best.has(k)) continue
      if (missing.delete(k)) {
        cards.delete(k)
        remove.push(k)
      } else {
        // It may be on its way from one folder to another: gone only when a second look misses it too.
        missing.add(k)
      }
    }
    if (missing.size) setTimeout(() => request(0), RECHECK_MS)
    if (upsert.length || remove.length) changed({ upsert, remove })
  }

  const poll = setInterval(() => request(0), pollMs)
  request(0)
  return {
    project,
    cards,
    refresh: () => request(0),
    stop() {
      stopped = true
      clearInterval(poll)
      clearTimeout(timer)
      for (const dir of [...watchers.keys()]) unwatch(dir)
    },
  }
}
