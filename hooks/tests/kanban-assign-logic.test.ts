// Tests of the pure logic of the kanban-assign mod (TRDD-8JXC8AJL, step 1): the per-column default table, the
// task-type security override, the reading of a `trddgrep next --porcelain` row, and the check of a USER-edited table.
// Nothing here runs trddgrep or registers a hook.
//
// WHY the 27 columns are written out here and not imported from src/: an import of src/lib/trdd-vocabulary.ts pulls
// src/ into the hooks type-check (scripts/typecheck-hooks.mjs), whose stricter settings and missing node types fail on
// it (measured 2026-11-19: 34 errors, all in src/ files). The check that the list still matches the real VALID_COLUMNS
// runs where src/ can be read: tests/kanban-assign-columns.test.mjs bundles both files and compares them, so a column
// added to src/ and not to DEFAULT_TABLE turns that test red.
//
// Every expected row is written out, never built from a constant of the mod, so a changed default turns these red.
import { describe, expect, test } from 'claude-code/testing'

import { DEFAULT_TABLE, assignmentFor, expertNote, parseNextRow, validateTable } from '../kanban-assign/logic'

// VALID_COLUMNS of src/lib/trdd-vocabulary.ts on 2026-11-19: the 22 DEFAULT_STATUSES of src/types/task.ts, then the 5
// BRACKET_COLUMNS.
const COLUMNS = [
  'backburner', 'approval', 'design', 'design_ai_review', 'design_human_review', 'todo', 'verify_assumptions', 'plan',
  'dispatch', 'dev', 'testing', 'ai_review', 'human_review', 'complete', 'publish', 'published', 'deploy', 'live',
  'live_auditing', 'blocked', 'failed', 'superseded',
  'proposal', 'planned', 'refused', 'completed', 'cancelled',
]

// A row with the shape `trddgrep next --porcelain --limit 0` printed on this repository's corpus on 2026-11-19 (its
// first row: id, column, zone, unblocks and title as printed); only the folder is replaced by a generic one.
const ROW_PATH = '/work/proj/design/tasks/TRDD-20261118_010525+0100-4JWNJQEE-give-prrd-rules-a-metadata-block-and-support-it-in-prrdgrep.md'
const REAL_ROW = [ROW_PATH, '4JWNJQEE', 'human_review', 'tasks', '5', 'Give PRRD rules a metadata block and support it in prrdgrep'].join('\t')

/** The default table as JSON with one column's row replaced (or removed, when row is undefined). */
function tableWith(column: string, row: unknown): string {
  const copy: Record<string, unknown> = { ...DEFAULT_TABLE }
  if (row === undefined) delete copy[column]
  else copy[column] = row
  return JSON.stringify(copy)
}

describe('the default table', () => {
  test('has a row for every kanban column, in VALID_COLUMNS order, and no other row', () => {
    expect(COLUMNS.length).toBe(27)
    expect(Object.keys(DEFAULT_TABLE)).toEqual(COLUMNS)
  })

  test('maps each column as the card Design section says', () => {
    expect(DEFAULT_TABLE).toEqual({
      backburner: { who: 'none' },
      approval: { who: 'none' },
      design: { who: 'main', effort: 'high' },
      design_ai_review: { who: 'main', effort: 'xhigh' },
      design_human_review: { who: 'none' },
      todo: { who: 'main', effort: 'xhigh' },
      verify_assumptions: { who: 'subagent', model: 'haiku', effort: 'medium' },
      plan: { who: 'main', effort: 'high' },
      dispatch: { who: 'main', effort: 'high' },
      dev: { who: 'subagent', model: 'haiku', effort: 'high' },
      testing: { who: 'subagent', model: 'haiku', effort: 'medium' },
      ai_review: { who: 'main', effort: 'xhigh' },
      human_review: { who: 'none' },
      complete: { who: 'none' },
      publish: { who: 'subagent', model: 'haiku', effort: 'medium' },
      published: { who: 'none' },
      deploy: { who: 'subagent', model: 'haiku', effort: 'medium' },
      live: { who: 'none' },
      live_auditing: { who: 'none' },
      blocked: { who: 'none' },
      failed: { who: 'subagent', model: 'opus', effort: 'high' },
      superseded: { who: 'none' },
      proposal: { who: 'none' },
      planned: { who: 'none' },
      refused: { who: 'none' },
      completed: { who: 'none' },
      cancelled: { who: 'none' },
    })
  })

  test('published and live are none: terminal columns with no work left (main session, 2026-11-19)', () => {
    expect(assignmentFor({ column: 'published' }, DEFAULT_TABLE)).toEqual({ who: 'none' })
    expect(assignmentFor({ column: 'live' }, DEFAULT_TABLE)).toEqual({ who: 'none' })
    expect(assignmentFor({ column: 'publish' }, DEFAULT_TABLE)).toEqual({ who: 'subagent', model: 'haiku', effort: 'medium' })
    expect(assignmentFor({ column: 'deploy' }, DEFAULT_TABLE)).toEqual({ who: 'subagent', model: 'haiku', effort: 'medium' })
  })

  test('the default table passes its own check', () => {
    expect(validateTable(JSON.stringify(DEFAULT_TABLE))).toEqual({ table: DEFAULT_TABLE })
  })
})

describe('assignmentFor', () => {
  test('a dev card goes to a haiku subagent at high effort', () => {
    expect(assignmentFor({ column: 'dev', taskType: 'feature' }, DEFAULT_TABLE)).toEqual({ who: 'subagent', model: 'haiku', effort: 'high' })
  })

  test('task-type security turns a subagent row and a main row into main at max', () => {
    expect(assignmentFor({ column: 'dev', taskType: 'security' }, DEFAULT_TABLE)).toEqual({ who: 'main', effort: 'max' })
    expect(assignmentFor({ column: 'todo', taskType: 'security' }, DEFAULT_TABLE)).toEqual({ who: 'main', effort: 'max' })
    expect(assignmentFor({ column: 'failed', taskType: 'security' }, DEFAULT_TABLE)).toEqual({ who: 'main', effort: 'max' })
  })

  test('task-type security leaves a none row none: a waiting card gets no agent', () => {
    expect(assignmentFor({ column: 'human_review', taskType: 'security' }, DEFAULT_TABLE)).toEqual({ who: 'none' })
    expect(assignmentFor({ column: 'blocked', taskType: 'security' }, DEFAULT_TABLE)).toEqual({ who: 'none' })
  })

  test('a column the table lacks is refused, naming the column', () => {
    expect(assignmentFor({ column: 'doing' }, DEFAULT_TABLE)).toEqual({ refuse: 'column "doing": the table has no row for it' })
  })
})

describe('parseNextRow', () => {
  test('reads a real 6-field row', () => {
    expect(parseNextRow(REAL_ROW)).toEqual({
      path: ROW_PATH,
      id: '4JWNJQEE',
      column: 'human_review',
      zone: 'tasks',
      unblocks: 5,
      title: 'Give PRRD rules a metadata block and support it in prrdgrep',
    })
  })

  test('keeps a tab inside the title as part of the title', () => {
    const row = [ROW_PATH, '4JWNJQEE', 'dev', 'tasks', '0', 'first half\tsecond half'].join('\t')
    expect(parseNextRow(row)).toEqual({ path: ROW_PATH, id: '4JWNJQEE', column: 'dev', zone: 'tasks', unblocks: 0, title: 'first half\tsecond half' })
  })

  test('reads a Windows drive path and a UNC path as absolute', () => {
    for (const path of ['C:\\work\\proj\\design\\tasks\\x.md', 'C:/work/proj/design/tasks/x.md', '\\\\host\\share\\x.md']) {
      const row = parseNextRow([path, '4JWNJQEE', 'dev', 'tasks', '0', 't'].join('\t'))
      expect('path' in row && row.path).toBe(path)
    }
    expect(parseNextRow(['C:x.md', '4JWNJQEE', 'dev', 'tasks', '0', 't'].join('\t'))).toEqual({ refuse: 'path is not absolute: "C:x.md"' })
  })

  test('refuses a 5-field row (the plain porcelainRow shape, no unblocks)', () => {
    const row = [ROW_PATH, '4JWNJQEE', 'human_review', 'tasks', 'Give PRRD rules a metadata block'].join('\t')
    expect(parseNextRow(row)).toEqual({ refuse: `5 field(s), expected 6 (path, id, column, zone, unblocks, title): ${JSON.stringify(row)}` })
  })

  test('refuses an empty line', () => {
    expect(parseNextRow('')).toEqual({ refuse: 'empty line: a next --porcelain row has 6 TAB-separated fields' })
  })

  test('refuses a relative path, a bad id, an unknown zone, a non-count unblocks and an empty title', () => {
    const at = (fields: string[]) => parseNextRow(fields.join('\t'))
    expect(at(['design/tasks/x.md', '4JWNJQEE', 'dev', 'tasks', '0', 't'])).toEqual({ refuse: 'path is not absolute: "design/tasks/x.md"' })
    expect(at([ROW_PATH, '4jwnjqee', 'dev', 'tasks', '0', 't'])).toEqual({ refuse: 'id is not 8 uppercase base36 characters: "4jwnjqee"' })
    expect(at([ROW_PATH, '4JWNJQEE', '', 'tasks', '0', 't'])).toEqual({ refuse: 'column is empty' })
    expect(at([ROW_PATH, '4JWNJQEE', 'dev', 'board', '0', 't'])).toEqual({ refuse: 'zone is not proposals, tasks or archived: "board"' })
    expect(at([ROW_PATH, '4JWNJQEE', 'dev', 'tasks', '-1', 't'])).toEqual({ refuse: 'unblocks is not a count: "-1"' })
    expect(at([ROW_PATH, '4JWNJQEE', 'dev', 'tasks', '0', ''])).toEqual({ refuse: 'title is empty' })
  })
})

describe('validateTable', () => {
  test('refuses an unknown column, naming it', () => {
    expect(validateTable(tableWith('doing', { who: 'none' }))).toEqual({ refuse: 'column "doing": not a kanban column' })
  })

  test('refuses a table that leaves a column out, naming it', () => {
    expect(validateTable(tableWith('dev', undefined))).toEqual({ refuse: 'column "dev": the table has no row for it' })
  })

  test('refuses an unknown model, naming the column', () => {
    expect(validateTable(tableWith('dev', { who: 'subagent', model: 'gpt', effort: 'high' }))).toEqual({
      refuse: 'column "dev": model "gpt" is not one of haiku, sonnet, opus',
    })
  })

  test('refuses an effort outside low to max, naming the column', () => {
    expect(validateTable(tableWith('todo', { who: 'main', effort: 'extreme' }))).toEqual({
      refuse: 'column "todo": effort "extreme" is not one of low, medium, high, xhigh, max',
    })
  })

  test('refuses a subagent row without a model and a main row without an effort, naming the column', () => {
    expect(validateTable(tableWith('dev', { who: 'subagent', effort: 'high' }))).toEqual({ refuse: 'column "dev": a subagent row needs model' })
    expect(validateTable(tableWith('testing', { who: 'subagent', model: 'haiku' }))).toEqual({ refuse: 'column "testing": a subagent row needs effort' })
    expect(validateTable(tableWith('plan', { who: 'main' }))).toEqual({ refuse: 'column "plan": a main row needs effort' })
  })

  test('refuses a model on a main row and a field on a none row, naming the column', () => {
    expect(validateTable(tableWith('todo', { who: 'main', model: 'opus', effort: 'xhigh' }))).toEqual({
      refuse: 'column "todo": field "model" is not allowed on a main row (allowed: who, effort)',
    })
    expect(validateTable(tableWith('blocked', { who: 'none', effort: 'low' }))).toEqual({
      refuse: 'column "blocked": field "effort" is not allowed on a none row (allowed: who)',
    })
  })

  test('refuses an unknown who and a row that is not an object, naming the column', () => {
    expect(validateTable(tableWith('dev', { who: 'robot' }))).toEqual({ refuse: 'column "dev": who is "robot", expected main, subagent or none' })
    expect(validateTable(tableWith('dev', 'haiku'))).toEqual({ refuse: 'column "dev": the row is not an object' })
  })

  test('refuses text that is not JSON and JSON that is not an object', () => {
    const notJson = validateTable('{not json')
    expect('refuse' in notJson && notJson.refuse.startsWith('the table is not JSON: ')).toBe(true)
    expect(validateTable('[]')).toEqual({ refuse: 'the table is not a JSON object of column to row' })
  })

  test('accepts an edited table and returns its rows', () => {
    const edited = validateTable(tableWith('dev', { who: 'subagent', model: 'sonnet', effort: 'low' }))
    expect('table' in edited && edited.table.dev).toEqual({ who: 'subagent', model: 'sonnet', effort: 'low' })
  })
})

// TRDD-GI7SA303, step 20 of rules/trdd-design-tasks.md (USER, 2026-12-07): in design and plan an expert agent of the card's
// domain writes, in design_ai_review another expert reviews, and the main agent spawns it, decides and is the fallback.
describe('expertNote', () => {
  const EXPERT_COLUMNS = ['design', 'design_ai_review', 'plan']

  test('design, design_ai_review and plan each get one sentence naming the expert agent and the main agent as fallback', () => {
    expect(expertNote('design')).toBe("An expert agent of the card's domain writes the design; the main agent spawns it, decides, and is the fallback where no such expert exists.")
    expect(expertNote('design_ai_review')).toBe(
      "Another expert agent of the card's domain, never the author, reviews the design; the main agent spawns it, decides, and is the fallback where no such expert exists.",
    )
    expect(expertNote('plan')).toBe("An expert agent of the card's domain writes the plan; the main agent spawns it, decides, and is the fallback where no such expert exists.")
  })

  test('the table still gives those three columns to the main agent', () => {
    for (const column of EXPERT_COLUMNS) expect(assignmentFor({ column }, DEFAULT_TABLE)).toEqual(column === 'design_ai_review' ? { who: 'main', effort: 'xhigh' } : { who: 'main', effort: 'high' })
  })

  test('every other column, and a name of an Object.prototype key, gets no note', () => {
    for (const column of COLUMNS.filter((each) => !EXPERT_COLUMNS.includes(each))) expect(expertNote(column)).toBe(undefined)
    expect(expertNote('constructor')).toBe(undefined)
  })
})
