/**
 * The design folders of the agent groups (GitHub issues 21 and 22, TRDD-D0R82LRP, TRDD-OTBTVSLA).
 *
 * The owner gave each group a folder, <home>/.claude/cross-projects-coordination/<GROUP>/design, of USER scope, that only the agents and
 * persons may read or write whom the MANAGER of an AI Maestro server registered in that group. A non-member is refused; the folder need not
 * be hidden from it (owner, recorded on TRDD-VHTTXPUE of AI Maestro).
 *
 * So a tool has to know who calls it, and nothing on a machine can tell it that yet: an environment variable is set by the caller itself, the
 * groups of AI Maestro are open lists that every agent may join by itself, and the contract by which a server vouches for an agent waits for
 * the owner (TRDD-BKF4CA49). Until a server can vouch, nobody is known to be a member, and the tools refuse every such folder, read and write
 * alike. Nothing here creates one: outside the harness there are no groups.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'

const FOLDER = ['.claude', 'cross-projects-coordination']

/** The home folder in the account database. `os.homedir()` answers with the variable HOME, which the caller sets. */
function accountHome(): string[] {
  try {
    return [os.userInfo().homedir]
  } catch {
    return [] // an account without an entry, as in some containers: then HOME is all there is
  }
}

/** The path as the disk spells it, links and letter case, as far as it is there; what is not there yet stays as given. */
function onDisk(target: string): string {
  const rest: string[] = []
  for (let at = path.resolve(target); ; at = path.dirname(at)) {
    try {
      return path.join(fs.realpathSync.native(at), ...rest)
    } catch {
      if (path.dirname(at) === at) return path.resolve(target)
      rest.unshift(path.basename(at))
    }
  }
}

/** Device and file number, which tell one folder from another whatever path leads to it; undefined for one that is not there. */
function identity(folder: string): string | undefined {
  try {
    const { dev, ino } = fs.statSync(folder, { bigint: true })
    return `${dev}:${ino}`
  } catch {
    return undefined
  }
}

/**
 * The name right below the folder `base` on the way to `target`, or null. macOS shows each file below /System/Volumes/Data too, and no real
 * path undoes that. A part of `base` that is not there yet is compared by name, below the first folder above it that is.
 */
function belowSame(base: string, target: string): string | null {
  const missing: string[] = []
  let there = path.resolve(base)
  let wanted = identity(there)
  while (wanted === undefined && path.dirname(there) !== there) {
    missing.unshift(path.basename(there).toLowerCase())
    there = path.dirname(there)
    wanted = identity(there)
  }
  if (wanted === undefined) return null
  for (const spelled of [path.resolve(target), onDisk(target)]) {
    const below: string[] = []
    for (let at = spelled; path.dirname(at) !== at; at = path.dirname(at)) {
      below.unshift(path.basename(at))
      if (below.length > missing.length && identity(path.dirname(at)) === wanted && missing.every((name, each) => below[each].toLowerCase() === name)) return below[missing.length]
    }
  }
  return null
}

/**
 * The group in whose folder this path lies, or null. A link to it is seen through, and so is a folder that is not there yet. Letter case is
 * ignored, because macOS and Windows open a folder by any; where it counts, only a folder that nearly has this name is refused with it.
 */
export function groupOf(target: string, home: string = os.homedir()): string | null {
  for (const groups of [home, ...accountHome()].map((dir) => path.join(dir, ...FOLDER))) {
    const inside = belowSame(groups, target)
    if (inside !== null) return inside
    for (const [base, at] of [[path.resolve(groups), path.resolve(target)], [onDisk(groups), onDisk(target)]]) {
      if (at.toLowerCase().startsWith(base.toLowerCase() + path.sep)) return at.split(path.sep)[base.split(path.sep).length]
    }
  }
  return null
}

/** Why a tool does not touch this design folder, or null where it is no group's. */
export function groupRefusal(designDir: string): string | null {
  const group = groupOf(designDir)
  if (group === null) return null
  return `${designDir} belongs to the group ${JSON.stringify(group)}. Only its members read and write it, and nothing on this machine can vouch that the ` +
    'caller is one: membership is given by the MANAGER of an AI Maestro server, and no server can confirm it to these tools yet'
}
