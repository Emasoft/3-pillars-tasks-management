// One helper on the whole machine for each user (TRDD-3YR4FPV5). The system keeps count, not a file: the helper listens on a port that is
// always the same for this user, and no two processes can hold it. It is free again the moment the process ends, however it ends, and it does
// not depend on the config folder, the load, or who started the helper.
import http from 'node:http'
import os from 'node:os'
import { createHash } from 'node:crypto'
import { readRunFile } from './run-file.mjs'

/** The exit code of a helper that found another one running. */
export const RUNNING = 3

function user() {
  try {
    const { uid, username } = os.userInfo()
    return `${uid}:${username}`
  } catch {
    return os.homedir() // an account without an entry, as in some containers
  }
}

/** Tells the helper of this user from another program, and from the helper of another user. No secret. */
export const WHO = createHash('sha256').update(`3-pillars kanban ${user()}`).digest('hex').slice(0, 32)

const SLOTS = 4000
const EACH = 3
const first = 20000 + (parseInt(WHO.slice(0, 8), 16) % SLOTS) * EACH
/** The first, and two more for when another program holds it. Below the range that systems hand out by themselves. The override is for tests. */
export const PORTS = process.env.THREEP_KANBAN_PORTS?.split(',').map(Number) ?? Array.from({ length: EACH }, (_, i) => first + i)

export const isAlive = (pid) => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM' // running, but another user's
  }
}

/** Who holds a port: `free`, `ours`, `foreign`, or `silent` for one that takes the call and does not answer. */
function whoHolds(port, waitMs) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/who', agent: false, signal: AbortSignal.timeout(waitMs) }, (res) => {
      let text = ''
      res.setEncoding('utf8')
      res.on('data', (d) => {
        text += d
        if (text.length > 1000) req.destroy() // a long answer is not ours
      })
      res.on('close', () => resolve(text === `{"v":1,"kanban":"${WHO}"}` ? 'ours' : 'foreign'))
    })
    // A free port refuses the call at once, so running out of time never means free.
    req.on('error', (error) => resolve(error.code === 'ECONNREFUSED' ? 'free' : error.name === 'AbortError' ? 'silent' : 'foreign'))
  })
}

/**
 * The same, but a silent one is judged: it is the helper when the run file names this port and a living process. A stopped or very busy helper is
 * still the one helper, and a second one must not take its place.
 */
export async function holderOf(port, waitMs = 2000) {
  const who = await whoHolds(port, waitMs)
  if (who !== 'silent') return who
  const run = readRunFile()
  return run?.port === port && isAlive(run.pid) ? 'ours' : 'silent'
}
