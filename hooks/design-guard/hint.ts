// design-guard's tool hint (TRDD-5XMB0D22): pure decisions only; ./register.ts wires the hook and asks the session.
//
// WHY: measured on 2026-12-26 (TRDD-5XMB0D22, notes), every session that missed the plugin's tools answered a question
// about a rule or a spec with grep, cat or Read in design/. When a call of the main agent or of a subagent only reads or
// searches a design folder by hand, the result gets one line for the model that names the tool that answers it. The
// line is added to the result (a tool.call hook's `context`, types ToolCallResult): the call and what it returned are
// left as they are. The paths are read with design-guard's own readers (placeOf, readCommand), never a second one.
import { dataFolderId } from '../debug-log/logic'
import { shellArg } from '../plugin-setup/logic'
import type { SwitchDef } from '../switches/logic'
import { MOD, ZONES, doesNothing, placeOf, readCommand, within } from './logic'

export const HINT_SWITCH = 'design-guard.tool-hint'

/** On by default; only the person and the main agent may switch it, so a subagent cannot turn it off for the session. */
export const HINT_DEF: SwitchDef = { id: HINT_SWITCH, mod: MOD, label: 'Name the tool when a call reads design/ by hand', defaultOn: true, mainAgentOnly: true }

/** What answers a zone: prrdgrep the rules (requirements/), specgrep the specs, trddgrep the cards. */
export type Zone = 'rules' | 'specs' | 'tasks'
export const ZONES_HINTED: readonly Zone[] = ['rules', 'specs', 'tasks']
const ZONE_OF: ReadonlyMap<string, Zone> = new Map([
  ['requirements', 'rules'],
  ['specs', 'specs'],
  ['tasks', 'tasks'],
  ['proposals', 'tasks'],
  ['archived', 'tasks'],
])
const TOOL_OF: Readonly<Record<Zone, string>> = { rules: 'prrdgrep', specs: 'specgrep', tasks: 'trddgrep' }
const PILLAR = /\b(?:trddgrep|prrdgrep|specgrep|kanbangrep)\b/
const DESIGN = /design/i
// A hit is a line that starts with a path in a design folder (grep -n, rg, Grep, Glob, find): not one that only holds
// such a path further on, as git status and a log print it. The capture is designPart's: whole folders up to the first
// one named design, and the part after it. Each folder can be taken one way only, so the scan is linear in the text; a
// split per line instead took 105 ms on 1 MB of hits, this 20 ms (2026-12-26), and the text a model reads is far shorter.
// TRDD-F3A04NRW point 11: either slash, and a drive in front, as the tools print a path on Windows (design\tasks\x.md:12:);
// the capture is read with forward slashes.
const HIT = /^(?:\.[\\/])?((?:[A-Za-z]:)?(?:[^\s:\\/]*[\\/])*?design[\\/][^\s:\\/]*)/gim
// A glob, or a part design-guard's reader could not read (its marks, in the private use area): every zone it may reach.
const ANY_ZONE = /[*?[{\uE000-\uE00F]/
/** The line stays under this many characters (TRDD-5XMB0D22). */
export const HINT_MAX = 200

/** The path cut after the part that follows its first folder named design: the corpus and its zone; undefined without one. */
function designPart(path: string): string | undefined {
  const parts = path.split('/')
  const at = parts.findIndex((part) => part.toLowerCase() === 'design')
  return at < 0 ? undefined : parts.slice(0, at + 2).join('/')
}

const parted = (paths: readonly string[]): string[] => [...new Set(paths.map(designPart).filter((part): part is string => part !== undefined))]

/** Whether a design part stands for the whole folder: the folder itself, or a glob or an unreadable part after it. */
const wholeFolder = (part: string): boolean => {
  const last = part.replace(/\/+$/, '').split('/').pop() ?? ''
  return last.toLowerCase() === 'design' || ANY_ZONE.test(last)
}

/**
 * The design paths a call names, as written (named), and those its result has hits in (hits), read where it names none
 * (a search of the project root) or names the whole folder (TRDD-5XMB0D22: then the zone of its hits is named). Undefined
 * for a call this hint never answers: another tool, a command that runs one of the four tools or may write, or one with
 * no design path. readOnly: the engine held the call read-only (ToolCallResult.isReadOnly). Text only.
 */
export function spotted(tool: string, input: Record<string, unknown>, output: string, readOnly: boolean): { named: string[]; hits: string[] } | undefined {
  const text = (key: string): string | undefined => (typeof input[key] === 'string' ? (input[key] as string) : undefined)
  let names: string[] = []
  // TRDD-F3A04NRW point 11: a path a tool is given on Windows has backslashes; designPart and zoneOf read forward ones.
  const slashed = (path: string | undefined): string => (path ?? '').replace(/\\/g, '/')
  if (tool === 'Read') names = [slashed(text('file_path'))]
  else if (tool === 'Grep') names = [slashed(text('path'))]
  else if (tool === 'Glob') names = [text('path') === undefined ? slashed(text('pattern')) : `${slashed(text('path'))}/${text('pattern') ?? ''}`]
  else if (tool === 'Bash') {
    const command = text('command') ?? ''
    // WHY: a command that runs one of the four tools already uses them, and one the engine did not hold read-only is no read.
    if (!readOnly || PILLAR.test(command)) return undefined
    if (DESIGN.test(command)) {
      const read = readCommand(command)
      // WHY both checks: the engine's read-only check and the guard's own reading must agree that nothing is written.
      if (!doesNothing(read)) return undefined
      // TRDD-F3A04NRW point 7: a path that is only searched for or printed (a grep pattern, the text of echo) is not read,
      // and naming it once used up the line for the zone.
      names = [...read.names].filter((name) => !read.said.has(name))
    }
  } else return undefined
  const named = parted(names)
  const hits = new Set<string>()
  if (tool !== 'Read' && (named.length === 0 || named.some(wholeFolder)) && DESIGN.test(output)) for (const match of output.matchAll(HIT)) hits.add(match[1]!.replace(/\\/g, '/'))
  return named.length > 0 || hits.size > 0 ? { named, hits: [...hits] } : undefined
}

/**
 * The zones a call touches: those of the paths it names, and for a name of the whole folder (or a glob over it) the zone
 * of its hits when they are all in one, else every zone: in the live check the line that named every tool was mostly
 * ignored (TRDD-5XMB0D22). With no path named, the zones of its hits.
 */
export function touchedZones(named: ReadonlyArray<Zone | 'all'>, hits: ReadonlyArray<Zone | 'all'>): Set<Zone> {
  const each = (zone: Zone | 'all'): readonly Zone[] => (zone === 'all' ? ZONES_HINTED : [zone])
  const hit = new Set(hits.flatMap(each))
  const out = new Set<Zone>()
  for (const zone of named.length > 0 ? named : hits) for (const one of zone === 'all' && named.length > 0 && hit.size === 1 ? hit : each(zone)) out.add(one)
  return out
}

/**
 * The zone of an absolute, folded path in a corpus, with the corpus folder; 'all' for the corpus itself or a glob over it;
 * undefined outside a corpus or in a part no tool answers (handoffs/, requirements-drafts/, a file at the top). What is a
 * corpus is placeOf's to say: one of `roots`, the LOCAL root, or a folder named design followed by a zone.
 */
export function zoneOf(path: string, roots: readonly string[]): { zone: Zone | 'all'; corpus: string } | undefined {
  if (placeOf(path, roots) !== 'corpus') return undefined
  const parts = path.split('/')
  const names = parts.map((part) => part.toLowerCase())
  const root = roots.find((one) => within(path, one))
  let at = root === undefined ? -1 : root.replace(/\/+$/, '').split('/').length - 1
  // As placeOf reads it: the first folder named design, before any design_dev, that is the LOCAL root or holds a zone.
  for (let i = 0; at < 0 && i < names.length && names[i] !== 'design_dev'; i++) {
    if (names[i] === 'design' && ((names[i - 1] === 'local' && names[i - 2] === '.claude') || ZONES.has(names[i + 1] ?? ''))) at = i
  }
  if (at < 0) return undefined
  const corpus = parts.slice(0, at + 1).join('/')
  const next = parts[at + 1] ?? ''
  if (next === '' || ANY_ZONE.test(next)) return { zone: 'all', corpus }
  const zone = ZONE_OF.get(next.toLowerCase())
  return zone === undefined ? undefined : { zone, corpus }
}

/** The shim folder the rules name ({{3P_BIN_DIR}}): bin/ in the plugin data folder, as the debug log finds that folder. */
export function binOf(config: string, name: string, root: string): string {
  return shellArg(`${config}/plugins/data/${dataFolderId(name, root)}/bin`)
}

/** The line for the model. Named by the shim folder's path when it fits under HINT_MAX, else bare, as PATH answers them. */
export function hintText(zones: ReadonlySet<Zone>, bin: string | undefined): string {
  const list = ZONES_HINTED.filter((zone) => zones.has(zone))
  const line = (dir: string): string => {
    const at = dir === '' ? '' : `${dir}/`
    if (list.length > 1) return `3-pillars tools${dir === '' ? '' : ` in ${at}`}: ${list.map((zone) => `${TOOL_OF[zone]} "word" (${zone})`).join(', ')}.`
    const zone = list[0]!
    if (zone === 'tasks') return `3-pillars: tasks are read with ${at}trddgrep "word", trddgrep cat <id>, trddgrep next.`
    return `3-pillars: ${zone} are read with ${at}${TOOL_OF[zone]} "word", a ranked search${zone === 'rules' ? ' of the PRRD' : ''}.`
  }
  const full = bin === undefined ? '' : line(bin)
  return full !== '' && full.length < HINT_MAX ? full : line('')
}
