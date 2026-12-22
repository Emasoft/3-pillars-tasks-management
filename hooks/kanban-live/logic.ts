// kanban-live (TRDD-RT5X9GDC): the pure rules of the reporter mod of the realtime kanban page. ./register.ts does the
// I/O: on a timer it lists this session's design folders, reads the cards that changed and posts them to the helper the
// skill starts. Every shape on the wire follows the card's "Wire contract" section, which the helper is built against
// too, so a change here is a change of that section first.
import type { SwitchDef } from '../switches/logic'

export const MOD = 'kanban-live'
export const REPORT_SWITCH = 'kanban-live.report'
export const SWITCH_DEF: SwitchDef = { id: REPORT_SWITCH, mod: MOD, label: "Report this session's TRDD cards to the realtime kanban page", defaultOn: true }

/** How often a session looks at its design folders and reports; the helper drops an instance silent for 120 s. */
export const TICK_MS = 2_000
/** A tick running longer no longer holds the next ones back: probe e2 measured one tick at 18.6 s, cause unknown. */
export const STUCK_MS = 60_000
/** Each request to the helper is given up after this (owner decision after probe e2). */
export const FETCH_LIMIT_MS = 3_000
/** The most a bye waits at the end of a session: the whole end chain shares one short bound (SessionEndInput). */
export const BYE_LIMIT_MS = 150
/** A card's header is read from its first bytes; probe e2 timed 800 such reads, 50 at a time, under 3 s. */
export const HEAD_BYTES = 4_096
/** The longest read of a card whose closing fence is past HEAD_BYTES. */
export const MORE_BYTES = 262_144
export const READS_AT_ONCE = 50
export const PART_MAX = 300
export const BODY_MAX_BYTES = 1_048_576
export const TEXT_MAX = 200
export const FOLDERS = ['tasks', 'proposals', 'archived'] as const
/** The literal address everyone uses (Wire contract; probe g: localhost may resolve to ::1 first). */
export const HELPER_HOST = '127.0.0.1'

export type Scope = 'project' | 'local'
export type Card = { id: string; scope: Scope; column: string; title: string; taskType: string; created: string }
export type Gone = { id: string; scope: Scope }
export type Header = { id: string; title: string; column: string; taskType: string }
export type RunFile = { port: number; token: string }
export type Project = { key: string; name: string }
export type Folder = { scope: Scope; path: string }
export type ReportBody = { v: 1; instance: string; project: Project; seq: number; full: boolean; part: number; parts: number; cards: Card[]; gone: Gone[]; bye: boolean }
export type Command = { cmd: 'snapshot' }
export type ListedEntry = { name: string; kind: string; size: number; mtimeMs: number }
/** What a file of a listing stood at when it was last read; retry: that read found no header, so it is read again. */
export type Seen = { mtimeMs: number; size: number; retry: boolean }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}

const joined = (base: string, name: string): string => (base.endsWith('/') ? `${base}${name}` : `${base}/${name}`)

export function runFilePath(configDir: string): string {
  return joined(configDir, '3-pillars/kanban-live/run.json')
}

/** The helper's port and token, or undefined for anything else: the token goes into a header, so it must be printable. */
export function parseRunFile(text: unknown): RunFile | undefined {
  const value = typeof text === 'string' ? parseJson(text) : undefined
  if (!isRecord(value) || value.v !== 1) return undefined
  const { port, token } = value
  if (typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65_535) return undefined
  if (typeof token !== 'string' || !/^[\x21-\x7e]+$/.test(token)) return undefined
  return { port, token }
}

function printable(point: string): string {
  const code = point.codePointAt(0) ?? 0
  if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return ' '
  // Array.from gives a lone surrogate as a point of its own; JSON would escape it to six bytes.
  if (code >= 0xd800 && code <= 0xdfff) return '\ufffd'
  return point
}

/** A text field as sent: one line, at most `max` code points, so a part of 300 cards stays under 1 MiB. */
export function capText(value: string, max = TEXT_MAX): string {
  const points = Array.from(value, printable)
  return points.length <= max ? points.join('') : `${points.slice(0, max - 1).join('')}…`
}

/** The lines between the first fence and its closing one; 'open' when the closing fence is not in the text. */
function fenceOf(text: string): string[] | 'none' | 'open' {
  const lines = (text.startsWith('\ufeff') ? text.slice(1) : text).split(/\r?\n/)
  if (lines[0]?.trimEnd() !== '---') return 'none'
  const end = lines.findIndex((line, at) => at > 0 && line.trimEnd() === '---')
  return end < 0 ? 'open' : lines.slice(1, end)
}

export const needsMore = (text: string): boolean => fenceOf(text) === 'open'

/** A YAML scalar of one line: double-quoted (JSON), single-quoted, or plain with its comment left out. */
function scalarOf(raw: string): string {
  const value = raw.trim()
  if (value.startsWith('"')) {
    const parsed = parseJson(value)
    if (typeof parsed === 'string') return parsed
    const close = value.lastIndexOf('"')
    return close > 0 ? value.slice(1, close) : value.slice(1)
  }
  if (value.startsWith("'")) {
    const close = value.lastIndexOf("'")
    return (close > 0 ? value.slice(1, close) : value.slice(1)).split("''").join("'")
  }
  const plain = value.startsWith('#') ? '' : value.replace(/\s+#.*$/, '')
  return plain === '~' || plain === 'null' ? '' : plain
}

/** The four fields the page shows, from the first fence only; a key's first value wins, as the board reads it. */
export function headerOf(text: string): Header | undefined {
  const lines = fenceOf(text)
  if (typeof lines === 'string') return undefined
  const fields = new Map<string, string>()
  for (const line of lines) {
    const found = /^([A-Za-z0-9_-]+):(?:\s(.*))?$/.exec(line)
    if (found?.[1] !== undefined && !fields.has(found[1])) fields.set(found[1], scalarOf(found[2] ?? ''))
  }
  const id = fields.get('trdd-id') ?? ''
  if (id === '') return undefined
  return { id: capText(id), title: capText(fields.get('title') ?? ''), column: capText(fields.get('column') ?? ''), taskType: capText(fields.get('task-type') ?? '') }
}

const CARD_NAME = /^TRDD-(\d{8}_\d{6})[+-]\d{4}-([A-Za-z0-9]{8})-/

/** The YYYYMMDD_HHMMSS of a card's file name, or empty (Wire contract). */
export const createdOf = (name: string): string => CARD_NAME.exec(name)?.[1] ?? ''

export const idOfName = (name: string): string | undefined => CARD_NAME.exec(name)?.[2]?.toUpperCase()

/** A file named as a card: one with no header is caught mid-write, not a note. */
export const isCardName = (name: string): boolean => /^TRDD-/i.test(name)

export function cardOf(header: Header, scope: Scope, name: string): Card {
  return { id: header.id, scope, column: header.column, title: header.title, taskType: header.taskType, created: createdOf(name) }
}

export const cardKey = (scope: Scope, id: string): string => `${scope}:${id}`

/** A hash of the real project path, so no path is sent (Wire contract). */
export async function projectKey(realPath: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(realPath))
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

export function projectName(realPath: string): string {
  const parts = realPath.split('/').filter((part) => part !== '')
  return capText(parts[parts.length - 1] ?? '/')
}

/** The LOCAL slug, as src/lib/pillar/state-dir.ts slugOf makes it: no collapsing, fed the path as typed. */
export const slugOf = (path: string): string => path.replace(/[^A-Za-z0-9]/g, '-')

/** The project's folders, then both LOCAL roots the plugin recognises (src/lib/pillar/kinds.ts). */
export function designFolders(root: string, configDir: string, slug: string): Folder[] {
  const under = (scope: Scope, base: string): Folder[] => FOLDERS.map((name) => ({ scope, path: joined(base, name) }))
  return [...under('project', joined(root, 'design')), ...under('local', joined(root, '.claude/local/design')), ...under('local', joined(configDir, `projects/${slug}/design`))]
}

/** The folders above `path`, nearest first, ending before `stop` and before the filesystem root. */
export function ancestorsOf(path: string, stop: string): string[] {
  const found: string[] = []
  let dir = path
  for (;;) {
    const cut = dir.lastIndexOf('/')
    if (cut <= 0) return found
    dir = dir.slice(0, cut)
    if (dir === stop) return found
    found.push(dir)
  }
}

/** Which card files of a listing to read again: new ones, ones whose time or size moved, and ones still to retry. */
export function listingDelta<S extends Seen>(prev: ReadonlyMap<string, S>, entries: readonly ListedEntry[]): { keep: Array<[string, S]>; read: ListedEntry[]; removed: string[] } {
  const keep: Array<[string, S]> = []
  const read: ListedEntry[] = []
  const names = new Set<string>()
  for (const entry of entries) {
    if (entry.kind !== 'file' || !/\.md$/i.test(entry.name)) continue
    names.add(entry.name)
    const old = prev.get(entry.name)
    if (old !== undefined && !old.retry && old.mtimeMs === entry.mtimeMs && old.size === entry.size) keep.push([entry.name, old])
    else read.push(entry)
  }
  return { keep, read, removed: [...prev.keys()].filter((name) => !names.has(name)) }
}

/**
 * One card per scope and id. Two files can hold one id for a moment (a move between folders): the newer file wins, so a
 * moved card is a changed card, never a gone one; on a tie the first path.
 */
export function snapshotOf(files: Iterable<{ card: Card; mtimeMs: number; path: string }>): Map<string, Card> {
  const best = new Map<string, { card: Card; mtimeMs: number; path: string }>()
  for (const file of files) {
    const key = cardKey(file.card.scope, file.card.id)
    const held = best.get(key)
    if (held === undefined || file.mtimeMs > held.mtimeMs || (file.mtimeMs === held.mtimeMs && file.path < held.path)) best.set(key, file)
  }
  return new Map([...best].map(([key, file]) => [key, file.card]))
}

const sameCard = (a: Card, b: Card): boolean =>
  a.id === b.id && a.scope === b.scope && a.column === b.column && a.title === b.title && a.taskType === b.taskType && a.created === b.created

/** What changed since the report the helper acknowledged: gone holds only ids that no file has any more. */
export function deltaOf(reported: ReadonlyMap<string, Card>, current: ReadonlyMap<string, Card>): { cards: Card[]; gone: Gone[] } {
  const cards = [...current].filter(([key, card]) => {
    const held = reported.get(key)
    return held === undefined || !sameCard(held, card)
  })
  const gone = [...reported].filter(([key]) => !current.has(key)).map(([, card]) => ({ id: card.id, scope: card.scope }))
  return { cards: cards.map(([, card]) => card), gone }
}

export type ReportInput = { instance: string; project: Project; seq: number; full: boolean; cards: readonly Card[]; gone: readonly Gone[]; bye: boolean }

const bytesOf = (value: unknown): number => new TextEncoder().encode(JSON.stringify(value)).length

/** The parts of one report: at most 300 cards and 300 gone each, every body under 1 MiB, at least one part. */
export function reportParts(input: ReportInput): ReportBody[] {
  const { instance, project, seq, full, bye } = input
  // The body with nothing in it, plus room for the part numbers it will carry.
  const base = bytesOf({ v: 1, instance, project, seq, full, part: 0, parts: 0, cards: [], gone: [], bye }) + 24
  type Open = { cards: Card[]; gone: Gone[]; size: number }
  const parts: Open[] = []
  let open: Open = { cards: [], gone: [], size: base }
  const add = (size: number, count: number): void => {
    if (count >= PART_MAX || (open.size + size > BODY_MAX_BYTES && open.cards.length + open.gone.length > 0)) {
      parts.push(open)
      open = { cards: [], gone: [], size: base }
    }
    open.size += size
  }
  for (const gone of input.gone) {
    add(bytesOf(gone) + 1, open.gone.length)
    open.gone.push(gone)
  }
  for (const card of input.cards) {
    add(bytesOf(card) + 1, open.cards.length)
    open.cards.push(card)
  }
  parts.push(open)
  return parts.map((part, at) => ({ v: 1, instance, project, seq, full, part: at + 1, parts: parts.length, cards: part.cards, gone: part.gone, bye }))
}

/** The last report of an instance: the session ends, and the helper drops it at once instead of after its 120 s timeout. */
export function byeBody(instance: string, project: Project, seq: number): ReportBody {
  return { v: 1, instance, project, seq, full: false, part: 1, parts: 1, cards: [], gone: [], bye: true }
}

/** The commands of a helper reply: snapshot is the only one there is, and anything else is ignored. */
export function commandsOf(reply: unknown): Command[] {
  if (!isRecord(reply) || !Array.isArray(reply.commands)) return []
  return reply.commands.some((item) => isRecord(item) && item.cmd === 'snapshot') ? [{ cmd: 'snapshot' }] : []
}
