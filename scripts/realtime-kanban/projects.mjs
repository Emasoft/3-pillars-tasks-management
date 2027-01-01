// The cards of one project, read and watched by the helper (TRDD-RT5X9GDC, "Wire contract", revision 2, and TRDD-S8IIACTB). The mod of each
// session does not read them: through its host every file read is a call that can take seconds on a loaded
// machine, while here a scan of 700 cards takes a fraction of one.
import fs from 'node:fs'
import fsp from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { groupOf, parseFrontmatter } from '../../bin/lib/card-graph.mjs'

const ZONES = ['tasks', 'proposals', 'archived']
const HEAD_BYTES = 4096
const MORE_BYTES = 262144
const READS_AT_ONCE = 64
const MAX_CARDS = 20000
const MAX_TEXT = 200
const MAX_BLOCKERS = 50
const MAX_VIEW_BYTES = 2 * 1024 * 1024
// One write is a few events: a temp file, a rename, often a second folder. Changes that come close together share one scan.
const SETTLE_MS = 300
// A change that comes alone is told almost at once. What follows it within a moment waits for the next scan, which is shared as above.
const FIRST_MS = 40
const QUIET_MS = 1000
const RECHECK_MS = 150
// A folder watch is only the fast way. macOS starts one late, and on a busy machine it lost 49 of 200 changes (2026-12-24, TRDD-LMRG2W4R). A
// file that is made, replaced or removed also changes the time of its folder, so that time is looked at this often: one stat for each folder.
const GLANCE_MS = 2000
const CARD_NAME = /^TRDD-\d{8}_\d{6}[+-]\d{4}-([A-Za-z0-9]{8})-/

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

/** The lines of the first fence and where the text goes on, 'open' when it has no closing line, null when there is none. */
function fenceOf(text) {
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/)
  if (lines[0].trimEnd() !== '---') return null
  const end = lines.findIndex((line, at) => at > 0 && line.trimEnd() === '---')
  return end === -1 ? 'open' : { lines: lines.slice(1, end), rest: lines.slice(end + 1) }
}

/** The top-level fields of a header as [name, text as written]; the lines of a block list or a folded text are joined. */
function fieldsOf(lines) {
  const fields = []
  for (const line of lines) {
    const found = /^([A-Za-z0-9_-]+):(?:\s+(.*))?$/.exec(line)
    if (found) fields.push([found[1], (found[2] ?? '').trim()])
    else if (fields.length && line.trim() && !line.startsWith('#')) {
      const last = fields.at(-1)
      const item = /^\s*-\s+(.*)$/.exec(line)
      last[1] = item ? `${last[1]}${last[1] ? ', ' : ''}${scalarOf(item[1])}` : `${last[1]} ${line.trim()}`.trim()
    }
  }
  return fields
}

const LISTED = new Set(['trdd-id', 'title', 'column', 'task-type', 'created', 'updated', 'blocked-by', 'depends-on'])

/** The fields the board shows, or 'open' or null as fenceOf says. The first value of a key wins, as on the board. */
export function headerOf(text) {
  const fence = fenceOf(text)
  if (fence === null || fence === 'open') return fence
  const fields = {}
  for (const [name, value] of fieldsOf(fence.lines)) {
    if (LISTED.has(name) && !Object.hasOwn(fields, name)) fields[name] = name === 'blocked-by' ? value : textOf(scalarOf(value))
  }
  return fields
}

/**
 * The refs of blocked-by: the id of a card, or the text as written for an issue, a decision, another project's card or a whole project.
 * A header with `depends-on` is `strict`: there a project may have a name of eight letters, so only capitals or a prefix make an id
 * (3P-FLD-201). An older header cannot tell the two apart, and an id is assumed.
 */
export function blockersOf(value, strict = false) {
  const inner = scalarOf(value ?? '').replace(/^\[|\]$/g, '')
  // An old `decision:` is free text and may hold commas of its own: there only a comma before the next ref parts two of them. Without
  // one every comma does, because `depends-on` names whole projects too, and a project name has no form of its own.
  const parts = inner.includes('decision:')
    ? /,(?=\s*["']?(?:(?:TRDD-|#)?[A-Za-z0-9]{8}["']?\s*(?:,|$)|gh:|[\w.-]+\/[\w.-]+#\d|decision:|[a-z0-9-]+:TRDD-))/
    : ','
  const refs = inner.split(parts)
  return refs.map((ref) => {
    const text = textOf(scalarOf(ref)).trim()
    const [, prefix, id] = /^(TRDD-|#)?([A-Za-z0-9]{8})$/i.exec(text) ?? []
    return id && (prefix || !strict || id === id.toUpperCase()) ? id.toUpperCase() : text
  }).filter(Boolean).slice(0, MAX_BLOCKERS)
}

/** A header date in ms; `+0100` gets its colon, which not every parser wants to do without. 0 when it is no date. */
const dateOf = (value) => Date.parse((value ?? '').replace(/([+-]\d\d)(\d\d)$/, '$1:$2')) || 0

/** The date in a card's file name, YYYYMMDD_HHMMSS and an offset. */
function dateOfName(name) {
  const m = /^TRDD-(\d{4})(\d\d)(\d\d)_(\d\d)(\d\d)(\d\d)([+-]\d{4})-/.exec(name)
  return m ? dateOf(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}${m[7]}`) : 0
}

/**
 * Why trddgrep cannot read this header, in one line, or '' (TRDD-6UQZQI53). Asked of the reader trddgrep itself uses, so the page has no
 * rule of its own for what is damaged: with one, a card whose header lost its closing line stood in its column like a healthy one.
 */
function damageOf(text, name) {
  try {
    parseFrontmatter(text, name)
    return ''
  } catch (error) {
    return textOf(String(error.message).split('\n')[0]) || 'the header does not parse'
  }
}

/** The fields of a card file, or null when it has no header, and the print of its content; `damaged` says why trddgrep refuses it. */
async function readCardFile(file, name) {
  const hash = createHash('sha256')
  const kept = []
  let size = 0
  // In pieces: 64 files are read at once, and of a long one only its beginning is needed.
  for await (const piece of fs.createReadStream(file)) {
    hash.update(piece)
    if (size < MORE_BYTES) kept.push(piece)
    size += piece.length
  }
  const print = hash.digest('base64')
  const bytes = Buffer.concat(kept)
  let text = bytes.toString('utf8', 0, HEAD_BYTES)
  if (headerOf(text) === 'open' && bytes.length > HEAD_BYTES) text = bytes.toString('utf8', 0, MORE_BYTES)
  const [header, damaged] = [headerOf(text), damageOf(text, name)]
  if (damaged) return { print, header: { ...(header === 'open' ? {} : header), damaged } }
  return { print, header: header === 'open' ? null : header }
}

function cardOf(project, scope, name, header, mtimeMs) {
  const id = [header['trdd-id'], CARD_NAME.exec(name)?.[1]].map((v) => (v ?? '').toUpperCase()).find((v) => /^[A-Z0-9]{8}$/.test(v))
  if (!id || !(header['trdd-id'] || header.damaged)) return null
  // A LOCAL card kept inside the project's own design folder is known by its name.
  const at = /_localscope\.md$/i.test(name) ? 'local' : scope
  return {
    k: `${project.key}/${at}/${id}`, id, scope: at,
    // A damaged card is in no column: the one it names may be a line of its text. It is shown, because a card that vanishes looks deleted.
    column: header.damaged ? '' : header.column ?? '', title: header.title ?? '', taskType: header['task-type'] ?? '',
    created: dateOf(header.created) || dateOfName(name), updated: dateOf(header.updated), changed: Math.round(mtimeMs),
    blockers: blockersOf(header['blocked-by'], 'depends-on' in header), project, ...(header.damaged ? { damaged: header.damaged } : {}),
  }
}

// ---- a project ----

/** The folders from `dir` up, `dir` first. */
function upward(dir) {
  const found = [dir]
  while (path.dirname(dir) !== dir) found.push((dir = path.dirname(dir)))
  return found
}

/** owner/repo in lower case, from the Git remote named origin; '' without one. Read from the files: git itself is a process per project. */
async function repoOf(dir) {
  const text = (file) => fsp.readFile(file, 'utf8').catch(() => '')
  let git = path.join(dir, '.git')
  // In a worktree .git is a file that names its folder, and that folder names the shared one.
  const link = /^gitdir:\s*(.+)$/m.exec(await text(git))
  if (link) {
    git = path.resolve(dir, link[1].trim())
    git = path.resolve(git, (await text(path.join(git, 'commondir'))).trim())
  }
  const origin = /^\s*\[remote "origin"\]([^[]*)/m.exec(await text(path.join(git, 'config')))?.[1] ?? ''
  const url = /^\s*url\s*=\s*(\S+)\s*$/m.exec(origin)?.[1] ?? ''
  // The last two names only: what comes before them may hold a password.
  return /[/:]([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url)?.[1].toLowerCase() ?? ''
}

/** The two roots of cards that belong to no project: the plugin's own user root and the janitor's. */
const globalBases = () => [
  process.env.PILLARS_USER_DESIGN_DIR || path.join(os.homedir(), '.claude', '3-pillars', 'design'),
  path.join(os.homedir(), '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design'),
].filter((base) => groupOf(base) === null)

const foldersOf = (bases) => bases.flatMap(([scope, base]) => ZONES.map((zone) => ({ scope, dir: path.join(base, zone) })))

/** The global cards as a project of their own. */
export const globalProject = () => ({ project: { key: 'global', name: 'Global', repo: '' }, folders: foldersOf(globalBases().map((base) => ['global', base])) })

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
  // The cards of an agent group are for its members, and the page cannot know who looks at it (TRDD-D0R82LRP).
  if (groupOf(found) !== null) return null
  // A session of the tool that owns a global root works on the global cards.
  if (globalBases().includes(path.join(found, 'design'))) return globalProject()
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
    project: { key: createHash('sha256').update(found).digest('hex'), name: textOf(path.basename(found) || found), repo: await repoOf(found) },
    folders: foldersOf(bases),
  }
}

/** A card's whole file for the viewer, or null when it is gone. */
async function readCard(file) {
  let handle
  try {
    handle = await fsp.open(file)
    const { size } = await handle.stat()
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(Math.min(size, MAX_VIEW_BYTES)), 0, Math.min(size, MAX_VIEW_BYTES), 0)
    const text = buffer.toString('utf8', 0, bytesRead)
    const fence = fenceOf(text)
    // Without a header that can be found, the whole file is its text: that is how the reader sees what is damaged.
    const whole = fence === null || fence === 'open'
    const meta = whole ? [] : fieldsOf(fence.lines).map(([name, value]) => [name, scalarOf(value)])
    return { file: `${path.basename(path.dirname(file))}/${path.basename(file)}`, meta, body: whole ? text : fence.rest.join('\n'), ...(size > MAX_VIEW_BYTES ? { cut: true } : {}) }
  } catch {
    return null
  } finally {
    await handle?.close()
  }
}

async function inPool(jobs, run) {
  let next = 0
  const worker = async () => {
    while (next < jobs.length) await run(jobs[next++])
  }
  await Promise.all(Array.from({ length: Math.min(READS_AT_ONCE, jobs.length) }, worker))
}

const isCardFile = (name) => /\.md$/i.test(name ?? '')

/**
 * Reads a project's cards, then calls changed({upsert, remove}) for each change until stop(). A file that a watcher names is read alone, within
 * milliseconds; the look at every file, which takes a second or more on a busy disk with thousands of cards, only follows as the safety net.
 */
export function watchProject({ project, folders }, pollMs, changed) {
  let files = new Map() // path -> {stamp, print, since, mtimeMs, card}
  const cards = new Map() // k -> card, as last told
  const places = new Map() // k -> its file
  const missing = new Set()
  const watchers = new Map()
  const times = new Map() // folder -> its time when it was last read, 0 while it is not there
  const named = new Map() // path -> the file that a watcher named and nobody has read since
  let whole = false // whether the next scan looks at every file, and not only at the named ones
  let timer = null
  let busy = false
  let stopped = false
  let told = 0 // when the last change was told
  let looked = 0 // when the last look at every file ended

  /** At once after a quiet moment, else spaced: by the last change told, and a look at every file by the last such look too, changed or not. */
  function pause() {
    const last = whole ? Math.max(told, looked) : told
    return Date.now() - last > QUIET_MS ? FIRST_MS : SETTLE_MS
  }

  function request(delay = pause()) {
    if (!stopped && !busy) timer ??= setTimeout(run, delay)
  }

  function requestAll() {
    whole = true
    // At once, also when a named file is waiting already.
    clearTimeout(timer)
    timer = null
    request(0)
  }

  function unwatch(dir) {
    watchers.get(dir)?.close()
    watchers.delete(dir)
  }

  function watch(scope, dir) {
    if (watchers.has(dir)) return
    try {
      const watcher = fs.watch(dir, (_, name) => {
        // Some systems do not say which file it was, and one that was changed in place leaves the time of its folder alone.
        if (!name) {
          whole = true
          return request()
        }
        // Another name is a temporary file; what it became has an event of its own, or is found by the glance at the folder.
        if (!isCardFile(name)) return
        const file = path.join(dir, name)
        named.set(file, { scope, name, file })
        request()
      })
      watcher.on('error', () => unwatch(dir))
      watchers.set(dir, watcher)
    } catch {
      // No watcher to be had (a limit, a network folder): the regular scan still sees every change.
    }
  }

  const timeOf = (dir) => fsp.stat(dir).then((stat) => stat.mtimeMs, () => 0)

  async function glance() {
    const now = await Promise.all(folders.map(({ dir }) => timeOf(dir)))
    if (folders.some(({ dir }, i) => times.has(dir) && times.get(dir) !== now[i])) requestAll()
    if (!stopped) setTimeout(glance, GLANCE_MS)
  }

  async function run() {
    timer = null
    busy = true
    const jobs = [...named.values()]
    const all = whole
    named.clear()
    whole = false
    try {
      await (all ? scanAll() : scanNamed(jobs))
    } catch (error) {
      console.error(`kanban: a scan of ${project.name} failed: ${error.message}`)
    }
    busy = false
    if (all) looked = Date.now()
    if (whole || named.size) request()
  }

  // The folder times stay as they are, so the next glance looks at every file: one named event says nothing about the events that were lost.
  async function scanNamed(jobs) {
    const next = new Map(files)
    for (const { file } of jobs) next.delete(file)
    await readFiles(jobs, next)
  }

  async function scanAll() {
    const next = new Map()
    const jobs = []
    await Promise.all(folders.map(async ({ scope, dir }) => {
      // The project is its own, and this folder may still be a link into the folder of an agent group (TRDD-3ZKNXMK3).
      if (groupOf(dir) !== null) return unwatch(dir)
      let names
      // Before the names: what changes from here on makes the next glance read the folder again.
      times.set(dir, await timeOf(dir))
      try {
        names = await fsp.readdir(dir)
        watch(scope, dir)
      } catch (error) {
        if (isGone(error)) return unwatch(dir)
        // Unreadable for now: its cards are not gone.
        for (const [file, held] of files) if (path.dirname(file) === dir) next.set(file, held)
        return
      }
      for (const name of names) if (isCardFile(name)) jobs.push({ scope, name, file: path.join(dir, name) })
    }))
    await readFiles(jobs, next)
  }

  /** Puts what these files hold now into `next`, which replaces what was known, and tells the difference. */
  async function readFiles(jobs, next) {
    await inPool(jobs, async (job) => {
      const { scope, name, file } = job
      const held = files.get(file)
      try {
        const stat = await fsp.stat(file)
        if (!stat.isFile()) return
        const stamp = `${stat.mtimeMs}:${stat.size}:${stat.ino}`
        if (held?.stamp === stamp) return next.set(file, held)
        if ((await fsp.lstat(file)).isSymbolicLink() && groupOf(file) !== null) return
        const { print, header } = await readCardFile(file, name)
        // Touched and not changed, as a checkout of Git does it: the page lights up what changed, so the old time stays.
        const since = held?.print === print ? held.since : stat.mtimeMs
        const card = header ? cardOf(project, scope, name, header, since) : null
        // Caught half-written: the last known card stays, and with no stamp the file is read again. Damaged at that second look too, it is so.
        const doubtful = held?.card && !held.card.damaged && (!card || (card.damaged && !held.doubtful))
        if (doubtful && card) named.set(file, job)
        next.set(file, doubtful ? { ...held, stamp: '', doubtful: true } : { stamp, print, since, mtimeMs: stat.mtimeMs, card })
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
    for (const [k, { card, file }] of best) {
      missing.delete(k)
      const old = cards.get(k)
      if (!old && cards.size >= MAX_CARDS) continue
      if (old !== card && (!old || JSON.stringify(old) !== JSON.stringify(card))) upsert.push(card)
      cards.set(k, card)
      places.set(k, file)
    }
    for (const k of cards.keys()) {
      if (best.has(k)) continue
      if (missing.delete(k)) {
        cards.delete(k)
        places.delete(k)
        remove.push(k)
      } else {
        // It may be on its way from one folder to another: gone only when a second look misses it too.
        missing.add(k)
      }
    }
    if (missing.size) setTimeout(requestAll, RECHECK_MS)
    if (!upsert.length && !remove.length) return
    told = Date.now()
    changed({ upsert, remove })
  }

  const poll = setInterval(requestAll, pollMs)
  requestAll()
  setTimeout(glance, GLANCE_MS)
  return {
    project,
    cards,
    refresh: requestAll,
    read: async (k) => (places.has(k) ? readCard(places.get(k)) : null),
    stop() {
      stopped = true
      clearInterval(poll)
      clearTimeout(timer)
      for (const dir of [...watchers.keys()]) unwatch(dir)
    },
  }
}
