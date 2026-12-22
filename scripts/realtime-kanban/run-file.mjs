// The run file is how the launcher and the reporter mod find the helper. It holds the token, hence 0600 in a 0700 folder.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

/** Claude Code's configuration folder, as the mod finds it (hooks/mod-manager/files.ts). */
export const configDir = () => process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')

export function runFilePath() {
  return path.join(configDir(), '3-pillars', 'kanban-live', 'run.json')
}

export function ensureRunDir() {
  const dir = path.dirname(runFilePath())
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  // The umask or an older folder could leave it wider than asked.
  fs.chmodSync(dir, 0o700)
  return dir
}

export function readRunFile() {
  try {
    const run = JSON.parse(fs.readFileSync(runFilePath(), 'utf8'))
    const ok = run?.v === 1 && Number.isInteger(run.port) && run.port > 0 && run.port < 65536 &&
      typeof run.token === 'string' && Number.isInteger(run.pid)
    return ok ? run : null
  } catch {
    return null
  }
}

export function writeRunFile(run) {
  ensureRunDir()
  const file = runFilePath()
  const temp = `${file}.${process.pid}.${randomBytes(4).toString('hex')}.tmp`
  try {
    fs.writeFileSync(temp, JSON.stringify(run), { flag: 'wx', mode: 0o600 })
    fs.chmodSync(temp, 0o600)
    fs.renameSync(temp, file)
  } finally {
    fs.rmSync(temp, { force: true })
  }
}

// A newer helper may have replaced the file: only its owner may remove it.
export function removeRunFile(pid) {
  if (readRunFile()?.pid === pid) fs.rmSync(runFilePath(), { force: true })
}
