// The order in which a TRDD goes through the columns (issue 50, TRDD-KU91EW63). The table is column-transitions.json; the rules that read it are in
// rules/references/trdd-design-tasks-full.md under "Transitioning a TRDD between columns", and a test holds the two tables equal.
import TABLE from './column-transitions.json'
import { restorableColumn } from './pillar/trdd-candidate'

type Fields = Record<string, unknown>

const text = (value: unknown): string => String(value ?? '').trim()
/** The entry of a table under a name that a card gives: `constructor` and the like are in no table. */
const entry = <T,>(table: Record<string, T>, name: string): T | undefined => (Object.hasOwn(table, name) ? table[name] : undefined)
const plain = (column: string): string => entry<string>(TABLE.aliases, column) ?? column
const EVERY_COLUMN = [...TABLE.order, ...TABLE.after_complete.publish, ...TABLE.after_complete.deploy]

function isOptional(column: string, fields: Fields): boolean {
  const rule = (TABLE.optional as Record<string, true | { field: string; equals?: string; lacks?: string }>)[column]
  if (rule === undefined || rule === true) return rule === true
  const value = fields[rule.field]
  if (rule.equals !== undefined) return text(value) === rule.equals
  return !(Array.isArray(value) ? value : [value]).some((item) => text(item) === rule.lacks)
}

/**
 * What a move from `from` to `to` breaks in the order of the columns, or null when it is legal: `why` completes "cannot move to X: ",
 * `instead` says what to do, and `log` is what the Approval log says when the move is made all the same.
 */
export function orderBreach(from: string, to: string, fields: Fields): { why: string; instead: string; log: string } | null {
  const target = plain(to)
  const goal = EVERY_COLUMN.indexOf(target)
  // The columns that a TRDD may enter from any other, and those of design/proposals/, are not in the order.
  if (goal < 0) return null
  // TRDD-MY723WF9: a refused proposal is proposed again before anything else, its approval included.
  if (from === 'refused') return { why: 'it was refused and is not approved yet', instead: "Propose it again first by a move to 'proposal'", log: 'It was refused, not approved' }
  // A proposal is not on the board before it is approved, and `planned` is the only column that approval gives it.
  if (from === 'proposal') {
    if (target === TABLE.order[0]) return null
    return { why: 'it is a proposal and not approved yet', instead: `Approve it first by a move to '${TABLE.order[0]}'`, log: 'It was a proposal, not approved' }
  }
  const recordField = entry<string>(TABLE.return_to, from)
  const held = plain(recordField ? restorableColumn(fields[recordField]) : from)
  // A TRDD whose place in the order is not known (no record, no column, `superseded`) goes no further than the first column of the board.
  const known = EVERY_COLUMN.includes(held)
  const start = known ? held : TABLE.missing_record
  const at = EVERY_COLUMN.indexOf(start)
  if (goal <= at) return null
  if (recordField || !known) {
    const last = known ? `'${start}' is the last column it held before '${from}'`
      : recordField ? `no column that it held before '${from}' is recorded`
      : `'${from}' has no place in the order of the columns`
    return { why: last, instead: `Move it to '${start}' first, and go on from there`, log: `Went past '${start}': ${last}` }
  }
  const via = text(fields['release-via']) || 'none'
  const path = [...TABLE.order, ...(entry<string[]>(TABLE.after_complete, via) ?? [])]
  if (!path.includes(target)) {
    const off = `'${to}' is not on its way, because release-via is ${via}`
    return { why: off, instead: 'Set release-via first if it is wrong', log: `Left its way: ${off}` }
  }
  const skipped = path.filter((column) => {
    const place = EVERY_COLUMN.indexOf(column)
    return place > at && place < goal && !isOptional(column, fields)
  })
  if (skipped.length === 0) return null
  const names = skipped.join(', ')
  return { why: `it would skip ${names}`, instead: `Move it to '${skipped[0]}' first, and go on from there`, log: `Skipped ${names}` }
}
