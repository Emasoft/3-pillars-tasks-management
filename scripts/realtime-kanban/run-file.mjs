// The run file is how the launcher and the reporter mod find the helper. It holds the token, hence 0600 in a 0700 folder.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { randomBytes } from 'node:crypto'

export const configDir = (env = process.env) => env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude')

export function runFilePath(env = process.env) {
  return path.join(configDir(env), '3-pillars', 'kanban-live', 'run.json')
}

export function ensureRunDir(env = process.env) {
  const dir = path.dirname(runFilePath(env))
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
  // The umask or an older folder could leave it wider than asked.
  fs.chmodSync(dir, 0o700)
  return dir
}

export function readRunFile(env = process.env) {
  try {
    const run = JSON.parse(fs.readFileSync(runFilePath(env), 'utf8'))
    const ok = run?.v === 1 && Number.isInteger(run.port) && run.port > 0 && run.port < 65536 &&
      typeof run.token === 'string' && Number.isInteger(run.pid)
    return ok ? run : null
  } catch {
    return null
  }
}

export function writeRunFile(run, env = process.env) {
  ensureRunDir(env)
  const file = runFilePath(env)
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
export function removeRunFile(pid, env = process.env) {
  if (readRunFile(env)?.pid === pid) fs.rmSync(runFilePath(env), { force: true })
}
