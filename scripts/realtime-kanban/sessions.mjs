// The running sessions, from the list Claude Code keeps: one <config dir>/sessions/<pid>.json per running session
// (TRDD-RT5X9GDC, "Wire contract", revision 3). It is not a documented interface, so a file that does not look as
// expected is skipped and the reports of the mod still count. The .key files beside them are secrets: never read.
import fsp from 'node:fs/promises'
import path from 'node:path'

function isRunning(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM' // running, but another user's
  }
}

/** The running sessions as {id, root}, or null when the list cannot be read. */
export async function listSessions(configDir) {
  const dir = path.join(configDir, 'sessions')
  let names
  try {
    names = await fsp.readdir(dir)
  } catch {
    return null
  }
  const found = await Promise.all(names.filter((name) => /^\d+\.json$/.test(name)).map(async (name) => {
    try {
      const { pid, sessionId, cwd } = JSON.parse(await fsp.readFile(path.join(dir, name), 'utf8'))
      const ok = Number.isSafeInteger(pid) && pid > 0 && typeof sessionId === 'string' && sessionId !== '' && typeof cwd === 'string' && path.isAbsolute(cwd)
      return ok && isRunning(pid) ? { id: sessionId, root: cwd } : null
    } catch {
      return null // gone meanwhile, or caught half-written: the next look decides
    }
  }))
  return found.filter(Boolean)
}
