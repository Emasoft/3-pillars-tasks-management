/**
 * The kanban as a picture (TRDD-0L8OPJFX). The TRDD files ARE the kanban (USER, 2026-12-25); this reads them, at the moment of the call and
 * with the reader of trddgrep, and writes what they say in a format that another program or a person can use. It keeps nothing and writes
 * no file, so there is no second kanban that could disagree with the first.
 */
import fs from 'node:fs'
import path from 'node:path'
import { listTrddFiles, parseTrddFile, TRDD_ZONES } from '../trdd-store'
import { normalizePriority, normalizeTrddRef } from '../trdd-graph'
import { declaresDependencies } from '../trdd-dependencies'
import { VALID_COLUMNS, refValues, splitFlowList } from '../trdd-vocabulary'
import { isLocalScopeName, scopeOfDesignDir, type TrddZone } from './kinds'
import { corpusProjectNames } from './prrd-init'
import { groupRefusal } from './group-folders'

export const FORMATS = ['text', 'json', 'ndjson', 'xml', 'html', 'md', 'tsv'] as const
export type Format = (typeof FORMATS)[number]

export interface ExportCard {
  project: string
  scope: string
  zone: string
  column: string
  id: string
  title: string
  priority: string
  'task-type': string
  assignee: string
  created: string
  updated: string
  'parent-trdd': string
  'depends-on': string[]
  'blocked-by': string[]
  path: string
  /** Why the header cannot be read. The other fields are empty then, except what the file name and the folder say. */
  damaged: string
}
export interface Kanban {
  /** When the files were read. */
  taken: string
  projects: { project: string; scope: string; path: string; cards: number }[]
  /** Folders and files that could not be read, with the reason. */
  unread: { path: string; reason: string }[]
  cards: ExportCard[]
}
export interface Filter {
  columns?: readonly string[]
  zones?: readonly string[]
  project?: string
  assignee?: string
  /** What trddgrep searches: id, title, labels and text. */
  pattern?: RegExp
}

const FIELDS = ['project', 'scope', 'zone', 'column', 'id', 'title', 'priority', 'task-type', 'assignee', 'created', 'updated', 'parent-trdd', 'depends-on', 'blocked-by', 'path', 'damaged'] as const

const textOf = (value: unknown): string => (value instanceof Date ? value.toISOString() : value === null || value === undefined || typeof value === 'object' ? '' : String(value).trim())

/**
 * The ids of TRDDs of this project, and every other reference as it is written: a TRDD of another project, a whole project, an issue or a
 * decision. WHY not refList: it cuts all of them to eight characters, so `other-project:TRDD-ZZZZ0009` was exported as `OTHER-PR`.
 * A bare id is read in either case only for a header older than `depends-on`. In a newer one eight lower-case letters are the name of a
 * project (3P-FLD-201), in `blocked-by` too, which the tools compute from `depends-on`.
 */
const refsOf = (raw: readonly string[], anyCase: boolean): string[] => raw.map((ref) => (/^TRDD-/i.test(ref) || /^[A-Z0-9]{8}$/.test(anyCase ? ref.toUpperCase() : ref) ? normalizeTrddRef(ref) : ref))

type Trdd = NonNullable<ReturnType<typeof parseTrddFile>>

function cardOf(trdd: Trdd, project: string, scope: string): ExportCard {
  const { filePath: file, zone } = trdd
  const fm = trdd.frontmatter ?? {}
  const dependsOn = fm['depends-on']
  const parent = refsOf(refValues(fm['parent-trdd']), true)[0]
  return {
    project,
    scope,
    zone,
    column: String(trdd.column ?? '').trim() || '(none)',
    id: normalizeTrddRef(trdd.id),
    title: String(trdd.title ?? '').trim(),
    priority: normalizePriority(fm.priority) ?? '',
    'task-type': textOf(fm['task-type']),
    assignee: textOf(fm.assignee),
    created: textOf(fm.created),
    updated: textOf(fm.updated),
    'parent-trdd': parent ?? '',
    'depends-on': refsOf(typeof dependsOn === 'string' ? splitFlowList(dependsOn) : refValues(dependsOn), false),
    'blocked-by': refsOf(refValues(fm['blocked-by']), !declaresDependencies(fm)),
    path: file,
    damaged: trdd.parseError ? trdd.parseError.split('\n')[0] : '',
  }
}

/** Does the filter let this TRDD through? A damaged one always passes: leaving it out would say that the answer is complete. */
function wanted(trdd: Trdd, card: ExportCard, { columns, assignee, pattern }: Filter): boolean {
  if (card.damaged) return true
  if (columns && !columns.includes(card.column)) return false
  if (assignee !== undefined && assignee !== card.assignee) return false
  return !pattern || [card.id, card.title, String(trdd.frontmatter.labels ?? ''), trdd.body].some((text) => pattern.test(text))
}

/** Reads the cards of these design folders. One folder under two names is read once. */
export function readKanban(designDirs: readonly string[], filter: Filter = {}): Kanban {
  const kanban: Kanban = { taken: new Date().toISOString(), projects: [], unread: [], cards: [] }
  const seen = new Set<string>()
  for (const dir of designDirs) {
    const ofGroup = groupRefusal(dir)
    if (ofGroup !== null) {
      kanban.unread.push({ path: dir, reason: ofGroup })
      continue
    }
    let real: string
    try {
      real = fs.realpathSync(dir)
      if (!fs.statSync(real).isDirectory()) throw new Error('not a folder')
    } catch (err) {
      kanban.unread.push({ path: dir, reason: (err as NodeJS.ErrnoException).code === 'ENOENT' ? 'the folder is gone' : (err as Error).message })
      continue
    }
    if (seen.has(real)) continue
    seen.add(real)
    const project = corpusProjectNames(dir)[0] ?? ''
    if (filter.project !== undefined && filter.project !== project) continue
    const scope = scopeOfDesignDir(dir)
    const before = kanban.cards.length
    try {
      for (const zone of TRDD_ZONES) {
        if (filter.zones && !filter.zones.includes(zone)) continue
        const folderScope = scopeOfDesignDir(path.join(dir, zone))
        for (const file of listTrddFiles(dir, zone)) {
          const trdd = parseTrddFile(file, zone)
          if (!trdd) {
            kanban.unread.push({ path: file, reason: 'moved or removed while the folder was read' })
            continue
          }
          // The scope of a path costs a dozen questions to the disk, too much for each card of thousands (TRDD-PA2DC9T1): the folder answers
          // for all of its cards, and only a name that makes a card LOCAL or a link that leads elsewhere is a matter of the card.
          const local = scope === 'project' && (isLocalScopeName(file) || folderScope === 'local' || (fs.lstatSync(file, { throwIfNoEntry: false })?.isSymbolicLink() && scopeOfDesignDir(file) === 'local'))
          const card = cardOf(trdd, project, local ? 'local' : scope)
          if (wanted(trdd, card, filter)) kanban.cards.push(card)
        }
      }
    } catch (err) {
      kanban.unread.push({ path: dir, reason: (err as Error).message })
    }
    kanban.projects.push({ project, scope, path: dir, cards: kanban.cards.length - before })
  }
  return kanban
}

/** The order of the kanban page: what waits for a decision stands before the work. */
const BOARD: readonly string[] = [...new Set(['proposal', 'planned', ...VALID_COLUMNS])]

/** Each column that holds a card, in the order of the board; what is no column comes last. */
export function byColumn(cards: readonly ExportCard[]): [string, ExportCard[]][] {
  const lanes = new Map<string, ExportCard[]>()
  for (const card of cards) {
    const column = card.damaged ? 'damaged' : card.column
    const lane = lanes.get(column)
    if (lane) lane.push(card)
    else lanes.set(column, [card])
  }
  const place = (column: string): number => (BOARD.includes(column) ? BOARD.indexOf(column) : BOARD.length)
  return [...lanes].sort(([a], [b]) => place(a) - place(b) || a.localeCompare(b))
}

const oneLine = (text: string): string => text.replace(/[\s\p{Cc}]+/gu, ' ').trim()
const flat = (value: string | string[]): string => oneLine(Array.isArray(value) ? value.join(', ') : value)
/** XML has no spelling at all for most control characters. */
const markup = (text: string): string =>
  text.replace(/[^\t\n\r\u{20}-\u{D7FF}\u{E000}-\u{FFFD}\u{10000}-\u{10FFFF}]/gu, '\u{FFFD}').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
const cell = (value: string | string[]): string => flat(value).replace(/[\\|<>`*_[\]]/g, (c) => `\\${c}`)

function text({ projects, cards }: Kanban): string {
  const many = projects.length > 1
  return byColumn(cards)
    .map(([column, list]) => [`${column} (${list.length})`, ...list.map((c) => `  ${c.id}  ${many ? `${c.project}  ` : ''}${flat(c.damaged ? `${c.title || c.path}: ${c.damaged}` : c.title)}`)].join('\n'))
    .join('\n\n')
}

function xml({ taken, projects, unread, cards }: Kanban): string {
  const attributes = (o: Record<string, unknown>): string => Object.entries(o).map(([k, v]) => ` ${k}="${markup(String(v))}"`).join('')
  const field = (name: string, value: string | string[]): string =>
    Array.isArray(value) ? value.map((v) => `<${name}>${markup(v)}</${name}>`).join('') : value === '' ? '' : `<${name}>${markup(value)}</${name}>`
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<kanban schema="1" taken="${taken}">`,
    ...projects.map((p) => `  <project${attributes(p)}/>`),
    ...unread.map((u) => `  <unread${attributes(u)}/>`),
    ...cards.map((c) => `  <card>${FIELDS.map((f) => field(f, c[f])).join('')}</card>`),
    '</kanban>',
  ].join('\n')
}

function md({ taken, cards }: Kanban): string {
  const lanes = byColumn(cards).map(([column, list]) =>
    [`## ${cell(column)} (${list.length})`, '', '| TRDD | Title | Project | Updated |', '|---|---|---|---|', ...list.map((c) => `| ${cell(c.id)} | ${cell(c.damaged || c.title)} | ${cell(c.project)} | ${cell(c.updated)} |`)].join('\n'))
  return [`# Kanban, ${taken}`, ...lanes].join('\n\n')
}

const STYLE = `
:root { color-scheme: light dark; --line: #8886; --soft: #8882; }
body { margin: 24px; font: 14px/1.4 system-ui, sans-serif; }
main { display: flex; gap: 16px; align-items: flex-start; width: max-content; }
section { width: 260px; }
h1 { font-size: 20px; } h2 { font-size: 15px; border-bottom: 2px solid var(--line); padding-bottom: 6px; }
article { border: 1px solid var(--line); border-radius: 6px; padding: 8px 10px; margin-bottom: 8px; background: var(--soft); overflow-wrap: anywhere; }
code { font-weight: 600; } p { margin: 4px 0; } small { opacity: 0.75; }
`

function html({ taken, projects, unread, cards }: Kanban): string {
  const shown = (c: ExportCard): string =>
    `<article><code>${markup(c.id)}</code> <small>${markup(c.project)}</small><p>${markup(flat(c.title || c.path))}</p>` +
    `${c.damaged ? `<p><strong>${markup(c.damaged)}</strong></p>` : ''}${c['blocked-by'].length ? `<p>blocked by ${markup(flat(c['blocked-by']))}</p>` : ''}` +
    `<small>${markup(c.updated)}</small></article>`
  return [
    '<!doctype html>',
    '<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Kanban</title>',
    `<style>${STYLE}</style></head><body>`,
    `<h1>Kanban</h1><p>TRDDs: ${cards.length}. Design folders: ${projects.length}. Read at ${markup(taken)}.</p>`,
    ...unread.map((u) => `<p><strong>Not read: ${markup(u.path)}, ${markup(u.reason)}</strong></p>`),
    `<main>${byColumn(cards).map(([column, list]) => `<section><h2>${markup(column)} ${list.length}</h2>${list.map(shown).join('')}</section>`).join('\n')}</main>`,
    '</body></html>',
  ].join('\n')
}

const WRITERS: Record<Format, (kanban: Kanban) => string> = {
  text,
  json: (kanban) => JSON.stringify({ schema: 1, ...kanban }, null, 2),
  ndjson: ({ cards }) => cards.map((c) => JSON.stringify(c)).join('\n'),
  xml,
  html,
  md,
  tsv: ({ cards }) => [FIELDS.join('\t'), ...cards.map((c) => FIELDS.map((f) => flat(c[f])).join('\t'))].join('\n'),
}

export const write = (kanban: Kanban, format: Format): string => WRITERS[format](kanban)

/** How many cards each column of each project holds, as a table of three TAB fields, or as JSON. */
export function writeCounts({ taken, cards }: Kanban, json: boolean): string {
  const counts = [...new Set(cards.map((c) => c.project))].flatMap((project) =>
    byColumn(cards.filter((c) => c.project === project)).map(([column, list]) => ({ project, column, cards: list.length })))
  return json ? JSON.stringify({ schema: 1, taken, counts }, null, 2) : counts.map((c) => `${c.cards}\t${c.column}\t${c.project}`).join('\n')
}
