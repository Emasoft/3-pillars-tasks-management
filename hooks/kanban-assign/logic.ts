// Pure decisions of the kanban-assign mod (TRDD-8JXC8AJL, step 1 of its plan). No `$` here and nothing is registered:
// step 2 wires the events, the trddgrep calls and the spawn rewrite to these functions, so each rule is a plain
// function a test can call. The mod reads the ready queue (`trddgrep next --porcelain --limit 0`), looks up the column
// of a card in a per-column table, and says who works it: the main agent, a subagent of a named model and effort, or
// nobody (the card waits for a person, a blocker, or nothing).

export type Refusal = { refuse: string }

export const MODELS = ['haiku', 'sonnet', 'opus'] as const
export type Model = (typeof MODELS)[number]
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
export type Effort = (typeof EFFORTS)[number]

// WHY a main row carries an effort and no model: step 0 of the card left (c) OPEN. A turn.step rewrite with no agentId
// was not shown to set the main agent's model or effort (its transcript rows disagreed and no response showed the
// effort). So the mod never changes the main agent's model or effort. A main row's effort is ADVICE only: step 2 writes
// it into the context line that names the next card, and the main agent's real effort is whatever the session runs.
// A model on a main row would be a promise the mod cannot keep, so validateTable refuses one.
export type Assignment =
  | { who: 'main'; effort: Effort }
  | { who: 'subagent'; model: Model; effort: Effort }
  | { who: 'none' }

export type Table = Readonly<Record<string, Assignment>>

const main = (effort: Effort): Assignment => ({ who: 'main', effort })
const sub = (model: Model, effort: Effort): Assignment => ({ who: 'subagent', model, effort })
const NONE: Assignment = { who: 'none' }

// One row per value of VALID_COLUMNS in src/lib/trdd-vocabulary.ts (the 22 board columns of DEFAULT_STATUSES, then the
// 5 bracket values), in that order. A hooks module cannot import from src/, so the list is written again here. The drift
// guard is tests/kanban-assign-columns.test.mjs: it bundles this file and src/lib/trdd-vocabulary.ts and fails when
// either list has a column the other lacks; the kit test (hooks/tests/kanban-assign-logic.test.ts) holds a literal copy
// of the 27 columns. Mapping: the card's Design
// section (2026-11-19), from the USER's order of that day, with one correction by the main session (2026-11-19):
// published and live are `none`, not subagent haiku medium, because both are terminal (archive-eligible) columns with
// no work left; the work happens in publish and deploy.
export const DEFAULT_TABLE: Table = {
  backburner: NONE,
  approval: NONE,
  design: main('high'),
  design_ai_review: main('xhigh'),
  design_human_review: NONE,
  todo: main('xhigh'),
  verify_assumptions: sub('haiku', 'medium'),
  plan: main('high'),
  dispatch: main('high'),
  dev: sub('haiku', 'high'),
  testing: sub('haiku', 'medium'),
  ai_review: main('xhigh'),
  human_review: NONE,
  complete: NONE,
  publish: sub('haiku', 'medium'),
  published: NONE,
  deploy: sub('haiku', 'medium'),
  live: NONE,
  live_auditing: NONE,
  blocked: NONE,
  failed: sub('opus', 'high'),
  superseded: NONE,
  proposal: NONE,
  planned: NONE,
  refused: NONE,
  completed: NONE,
  cancelled: NONE,
}

// The columns a table must name, taken from DEFAULT_TABLE so the list exists once in this file.
export const KNOWN_COLUMNS: readonly string[] = Object.keys(DEFAULT_TABLE)

// Design: "Any card with task-type security: main agent, max." Applied only where the column's row already gives the
// card to an agent (main or subagent). WHY not on a `none` row: a security card in human_review, blocked or a terminal
// column has no work to hand to anyone; the override changes who works a card and how hard, never whether it is worked.
export const SECURITY_TASK_TYPE = 'security'
export const SECURITY_OVERRIDE: Assignment = main('max')

/** The row of the card's column, with the security override applied; a column the table lacks is refused. */
export function assignmentFor(card: { column: string; taskType?: string }, table: Table): Assignment | Refusal {
  // hasOwn first: a column named like an Object.prototype key ("constructor") must not read an inherited value.
  const row = Object.hasOwn(table, card.column) ? table[card.column] : undefined
  if (row === undefined) return { refuse: `column ${JSON.stringify(card.column)}: the table has no row for it` }
  if (row.who !== 'none' && card.taskType === SECURITY_TASK_TYPE) return SECURITY_OVERRIDE
  return row
}

// TRDD-GI7SA303, step 20 of rules/trdd-design-tasks.md (USER, 2026-12-07): in design and plan an expert agent of the card's
// domain writes the design or the plan, in design_ai_review another expert, never the author, reviews it; the main agent
// spawns that agent and decides, and does the work itself only where no such expert exists. WHY the table keeps main on
// these rows: the main agent is still the one the card is handed to (it spawns, decides, and is the fallback), so the note
// says what the row cannot. Keyed by column and not by row: the rule is the column's, whatever an edited table says.
// Step 2 adds the note to the context line that names a card in one of these columns. A Map, so that a column named like
// an Object.prototype key ("constructor") finds nothing.
const FALLBACK = 'the main agent spawns it, decides, and is the fallback where no such expert exists.'
const EXPERT_NOTES: ReadonlyMap<string, string> = new Map([
  ['design', `An expert agent of the card's domain writes the design; ${FALLBACK}`],
  ['design_ai_review', `Another expert agent of the card's domain, never the author, reviews the design; ${FALLBACK}`],
  ['plan', `An expert agent of the card's domain writes the plan; ${FALLBACK}`],
])

/** The one sentence of the context line for a card in design, design_ai_review or plan; undefined for any other column. */
export function expertNote(column: string): string | undefined {
  return EXPERT_NOTES.get(column)
}

/** One row of `trddgrep next --porcelain` (TRDD-SD945Q0A): six TAB fields, the title last and whole. */
export type NextRow = { path: string; id: string; column: string; zone: string; unblocks: number; title: string }

const ZONES: ReadonlySet<string> = new Set(['proposals', 'tasks', 'archived'])
// A TRDD id is 8 characters of uppercase base36, always written uppercase (TRDD rule, step 2).
const ID_RE = /^[A-Z0-9]{8}$/
const COUNT_RE = /^(0|[1-9]\d*)$/
// An absolute path as path.resolve prints it: POSIX (/...), a Windows drive (C:\... or C:/...), or a UNC share (\\host\...).
// WHY not only "/": the emitter prints path.resolve of the card file, which is a drive or UNC path on Windows.
const ABSOLUTE_RE = /^(\/|[A-Za-z]:[\\/]|\\\\)/

/**
 * Reads one row: path TAB id TAB column TAB zone TAB unblocks TAB title. WHY only the first five tabs split: the title
 * is last so that a tab inside it cannot shift the machine fields (the emitter's own comment in src/scripts/trddgrep.mjs),
 * so everything after the fifth tab is the title, tabs included. `unblocks` is a count of cards the card frees, not a
 * rank; the row order is the rank. A malformed row is refused with a message naming what is wrong.
 */
export function parseNextRow(line: string): NextRow | Refusal {
  if (line === '') return { refuse: 'empty line: a next --porcelain row has 6 TAB-separated fields' }
  const parts = line.split('\t')
  if (parts.length < 6) return { refuse: `${parts.length} field(s), expected 6 (path, id, column, zone, unblocks, title): ${JSON.stringify(line)}` }
  // The length check above makes the first five fields present; the tuple type states that for the compiler.
  const [path, id, column, zone, unblocks] = parts as [string, string, string, string, string, ...string[]]
  const title = parts.slice(5).join('\t')
  if (!ABSOLUTE_RE.test(path)) return { refuse: `path is not absolute: ${JSON.stringify(path)}` }
  if (!ID_RE.test(id)) return { refuse: `id is not 8 uppercase base36 characters: ${JSON.stringify(id)}` }
  if (column === '') return { refuse: 'column is empty' }
  if (!ZONES.has(zone)) return { refuse: `zone is not proposals, tasks or archived: ${JSON.stringify(zone)}` }
  if (!COUNT_RE.test(unblocks)) return { refuse: `unblocks is not a count: ${JSON.stringify(unblocks)}` }
  if (title === '') return { refuse: 'title is empty' }
  return { path, id, column, zone, unblocks: Number(unblocks), title }
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

const FIELDS: Readonly<Record<Assignment['who'], readonly string[]>> = {
  main: ['who', 'effort'],
  subagent: ['who', 'model', 'effort'],
  none: ['who'],
}

function checkRow(column: string, row: unknown): Assignment | Refusal {
  const at = `column ${JSON.stringify(column)}`
  if (!isObject(row)) return { refuse: `${at}: the row is not an object` }
  const who = row.who
  if (who !== 'main' && who !== 'subagent' && who !== 'none') return { refuse: `${at}: who is ${JSON.stringify(who)}, expected main, subagent or none` }
  const allowed = FIELDS[who]
  for (const key of Object.keys(row)) {
    if (!allowed.includes(key)) return { refuse: `${at}: field ${JSON.stringify(key)} is not allowed on a ${who} row (allowed: ${allowed.join(', ')})` }
  }
  for (const key of allowed) {
    if (!Object.hasOwn(row, key)) return { refuse: `${at}: a ${who} row needs ${key}` }
  }
  if (who === 'none') return NONE
  const effort = row.effort
  if (!EFFORTS.includes(effort as Effort)) return { refuse: `${at}: effort ${JSON.stringify(effort)} is not one of ${EFFORTS.join(', ')}` }
  if (who === 'main') return main(effort as Effort)
  const model = row.model
  if (!MODELS.includes(model as Model)) return { refuse: `${at}: model ${JSON.stringify(model)} is not one of ${MODELS.join(', ')}` }
  return sub(model as Model, effort as Effort)
}

/**
 * Checks a table the USER edited (the JSON text of the mod setting, or the value already parsed). Refused, each with
 * a message naming the column: a column the table does not know, a column the table leaves out, a row whose `who` is
 * not main, subagent or none, a missing or extra field, an unknown model, an effort outside low..max. WHY a missing
 * column is refused and not filled from DEFAULT_TABLE: the setting's default is the whole table, so a gap is an edit
 * mistake, and a silent fill would assign a card by a row the USER never saw.
 */
export function validateTable(input: unknown): { table: Table } | Refusal {
  let value = input
  if (typeof input === 'string') {
    try {
      value = JSON.parse(input)
    } catch (error) {
      return { refuse: `the table is not JSON: ${(error as Error).message}` }
    }
  }
  if (!isObject(value)) return { refuse: 'the table is not a JSON object of column to row' }
  for (const column of Object.keys(value)) {
    if (!KNOWN_COLUMNS.includes(column)) return { refuse: `column ${JSON.stringify(column)}: not a kanban column` }
  }
  const table: Record<string, Assignment> = {}
  for (const column of KNOWN_COLUMNS) {
    if (!Object.hasOwn(value, column)) return { refuse: `column ${JSON.stringify(column)}: the table has no row for it` }
    const row = checkRow(column, value[column])
    if ('refuse' in row) return row
    table[column] = row
  }
  return { table }
}
