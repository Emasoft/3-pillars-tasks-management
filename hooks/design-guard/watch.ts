// design-guard's change check (TRDD-SIADVR8L, next package point 1): pure decisions only; ./register.ts lists the folders
// and tells the main agent.
//
// WHY: the guard reads the text of a call and does not run it, so a write it cannot see (a script in a language it does
// not read, a program it does not know) gets past it. When a subagent run that is not exempt ends, the folders of each
// corpus are compared with their state at its start, by name, size and time, never by content, and the main agent is told
// in one line which files changed while it ran. The line does not say that the subagent made them: the main agent and the
// mods work at the same time. One listing of each folder at the start and one at the end, one level deep, the folders
// of a look at the same time.
//
// WHAT IT CAN MISS: the start of a run waits for the first look at most 100 ms (register.ts, FIRST_LOOK_WAIT_MS; on a
// loaded machine the look took 391 ms, 2026-12-27), then the run goes on beside it. A file the run writes in a folder the
// look has not listed yet is seen as there from the start: a new one is not reported, a changed one only when it changes
// again. Two changes within one tick of the file system's time with the same size, and a change put back before the end,
// are not seen either; nothing is read of a file's content.
import type { SwitchDef } from '../switches/logic'
import { MOD, ZONES } from './logic'

export const CHANGE_SWITCH = 'design-guard.change-check'

/** On by default; only the person and the main agent may switch it, so a subagent cannot silence the check of its run. */
export const CHANGE_DEF: SwitchDef = { id: CHANGE_SWITCH, mod: MOD, label: 'Tell the main agent what changed in design while a subagent ran', defaultOn: true, mainAgentOnly: true }

/** One entry of a folder as $.fs.list gives it. */
export type Entry = { name: string; kind: string; size: number; mtimeMs: number }
/** What one look saw: the entries of each folder listed, by name; undefined for a folder that is not there. */
export type Snapshot = ReadonlyMap<string, ReadonlyMap<string, Entry> | undefined>
export type Change = { path: string; how: 'new' | 'gone' | 'changed' }

// The index the pillar CLIs write by themselves on a read (TRDD-3XJNZ7XG), and Finder's file: neither is a change of a
// card, and the index changes at every read of a subagent.
const IGNORED = /_index_3ps\.db|^\.DS_Store$/
/**
 * How many changed paths the line names; the rest is counted. WHY 8: the main agent edits cards while agents run, so the
 * line comes often, and it is re-read on every later request.
 */
const NAMED = 8
/**
 * The line reaches the model as a row of the type user (the one kind of row it reads), so it says itself that no person
 * wrote it (coordinator, 2026-12-27).
 */
const FROM = '[3-pillars design-guard, a mod: not a message of the user]'

/** The folders to list in a corpus: the corpus itself and each zone folder in it, one level deep. */
export function zoneFolders(corpus: string, entries: readonly Entry[] | undefined): string[] {
  return [corpus, ...(entries ?? []).filter((entry) => entry.kind !== 'file' && ZONES.has(entry.name.toLowerCase())).map((entry) => `${corpus}/${entry.name}`)]
}

/**
 * What changed between two looks, sorted by path: a file or folder that is new or gone, and a file whose size or time
 * changed. A folder whose time changed only got new files, which its own listing names, so it is no change by itself.
 */
export function changedFiles(before: Snapshot, after: Snapshot): Change[] {
  const out: Change[] = []
  for (const folder of new Set([...before.keys(), ...after.keys()])) {
    const was = before.get(folder) ?? new Map<string, Entry>()
    const is = after.get(folder) ?? new Map<string, Entry>()
    for (const name of new Set([...was.keys(), ...is.keys()])) {
      if (IGNORED.test(name)) continue
      const [old, now] = [was.get(name), is.get(name)]
      if (old === undefined) out.push({ path: `${folder}/${name}`, how: 'new' })
      else if (now === undefined) out.push({ path: `${folder}/${name}`, how: 'gone' })
      else if (now.kind === 'file' && (now.size !== old.size || now.mtimeMs !== old.mtimeMs)) out.push({ path: `${folder}/${name}`, how: 'changed' })
    }
  }
  return out.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

/** A path as the line shows it: from the project root inside it, from ~ inside the home folder, else whole. */
function shown(path: string, root: string, home: string | undefined): string {
  if (path.startsWith(`${root}/`)) return path.slice(root.length + 1)
  return home !== undefined && path.startsWith(`${home}/`) ? `~/${path.slice(home.length + 1)}` : path
}

/** The one line the main agent reads: what changed while the run went on, at most NAMED paths, and no claim of who. */
export function changeLine(agentId: string, changes: readonly Change[], root: string, home: string | undefined): string {
  const named = changes.slice(0, NAMED).map((change) => `${shown(change.path, root, home)} (${change.how})`)
  const more = changes.length > NAMED ? `, and ${changes.length - NAMED} more` : ''
  const count = `${changes.length} file${changes.length === 1 ? '' : 's'}`
  return `${FROM} while subagent ${agentId} ran, ${count} changed in a design folder: ${named.join(', ')}${more}. Not necessarily by it: the main agent works at the same time.`
}
