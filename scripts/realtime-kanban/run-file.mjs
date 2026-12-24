// The run file is how the launcher and the reporter mod find the helper. It holds the token, hence 0600 in a 0700 folder.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

/** The home folder of the account, not of $HOME: a caller with another HOME must meet the same helper (TRDD-YSNUFI14). The override is for tests. */
function accountHome() {
  if (process.env.THREEP_KANBAN_HOME) return process.env.THREEP_KANBAN_HOME
  try {
    const home = os.userInfo().homedir
    fs.accessSync(home)
    // The nearest folder that is there decides whether the run file can be written. Its own folder, when it belongs to the account, is
    // opened up by writePrivate, so a wrong mode there is no reason to go elsewhere.
    const own = path.dirname(runFilePath(path.join(home, '.claude')))
    let dir = own
    while (!fs.existsSync(dir)) dir = path.dirname(dir)
    if (dir !== own || fs.statSync(dir).uid !== process.getuid?.()) fs.accessSync(dir, fs.constants.W_OK)
    return home
  } catch {
    // An account without an entry, or with a home folder that is missing or read-only, as in some containers: every caller falls back alike.
    return os.homedir()
  }
}

/** The one place of this user, whatever CLAUDE_CONFIG_DIR and HOME say: there is one helper, and every launcher looks here. */
export const homeConfigDir = () => path.join(accountHome(), '.claude')

/** Claude Code's configuration folder, as the mod finds it (hooks/mod-manager/files.ts). */
export const configDir = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')

export const runFilePath = (config = homeConfigDir()) => path.join(config, '3-pillars', 'kanban-live', 'run.json')

/** Left behind by a helper that ended while a page was open; the next one goes on with that page. */
const pageNotePath = () => path.join(path.dirname(runFilePath()), 'page.json')

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function writePrivate(file, data) {
  const dir = path.dirname(file)
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  // The umask or an older folder could leave it wider than asked.
  fs.chmodSync(dir, 0o700)
  const temp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  try {
    fs.writeFileSync(temp, JSON.stringify(data), { flag: 'wx', mode: 0o600 })
    fs.chmodSync(temp, 0o600)
    fs.renameSync(temp, file)
  } finally {
    fs.rmSync(temp, { force: true })
  }
}

export function readRunFile(config) {
  const run = readJson(runFilePath(config))
  const ok = run?.v === 1 && Number.isInteger(run.port) && run.port > 0 && run.port < 65536 &&
    typeof run.token === 'string' && Number.isInteger(run.pid)
  return ok ? run : null
}

export const writeRunFile = (run, config) => writePrivate(runFilePath(config), run)

// A newer helper may have replaced the file: only its owner may remove it.
export function removeRunFile(pid, config) {
  if (readRunFile(config)?.pid === pid) fs.rmSync(runFilePath(config), { force: true })
}

/** The cookie secret of the page that was open, or null. */
export function readPageNote() {
  const note = readJson(pageNotePath())
  return note?.v === 1 && /^[0-9a-f]{64}$/.test(note.session) ? note.session : null
}

export const writePageNote = (session) => writePrivate(pageNotePath(), { v: 1, session })
export const removePageNote = () => fs.rmSync(pageNotePath(), { force: true })

const endNotePath = () => path.join(path.dirname(runFilePath()), 'end.json')

/** When and why the last helper ended, and how many pages were open. It has no other output, so this is its only trace (TRDD-KVALLACC). */
export const writeEndNote = (why, pages) => writePrivate(endNotePath(), { v: 1, at: new Date().toISOString(), why, pages })

export function readEndNote() {
  const note = readJson(endNotePath())
  const at = Date.parse(note?.at)
  return note?.v === 1 && at && typeof note.why === 'string' && Number.isInteger(note.pages) ? { at, why: note.why, pages: note.pages } : null
}
