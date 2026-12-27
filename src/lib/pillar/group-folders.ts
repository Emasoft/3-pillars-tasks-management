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
import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'

const FOLDER = ['.claude', 'cross-projects-coordination']

/** The home folder in the account database. `os.homedir()` answers with the variable HOME, which the caller sets. */
function accountHome(): string[] {
  try {
    return [os.userInfo().homedir]
  } catch {
    return [] // an account without an entry, as in some containers: then HOME is all there is
  }
}

/** The group in whose folder this path lies, or null. A link to it is seen through, and so is a folder that is not there yet. */
export function groupOf(target: string, home: string = os.homedir()): string | null {
  for (const groups of [home, ...accountHome()].map((dir) => path.join(dir, ...FOLDER))) {
    for (const [base, at] of [[groups, path.resolve(target)], [corpusIdentity(groups), corpusIdentity(target)]]) {
      const [group] = path.relative(base, at).split(path.sep)
      if (group !== '' && group !== '..' && !path.isAbsolute(path.relative(base, at))) return group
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
