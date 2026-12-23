/**
 * What a TRDD depends on (spec 3p-trdd-fields-v1, 3P-FLD-200 to 208; USER, 2026-12-23).
 *
 * `depends-on` is the true list. `blocked-by` is the part of it that is not completed yet: it is COMPUTED here from the
 * column of each named TRDD and never taken from a hand. A TRDD stands in `blocked` exactly while that part is not empty.
 *
 * A leaf without file access: the caller supplies the column of a named TRDD, so the store, the doctor and `new` judge alike.
 */
import { DEFINITIVE_COLUMNS, SHIPPED, refValues, splitFlowList } from './trdd-vocabulary'

export type Dependency =
  | { kind: 'trdd'; id: string; text: string }
  | { kind: 'other-project'; project: string; id: string; text: string }
  | { kind: 'project'; project: string; text: string }

/** The column of a named TRDD, or null when no TRDD is found. A null is never a completed one. */
export type ColumnOf = (dep: Dependency) => string | null

const TRDD_RE = /^TRDD-([A-Z0-9]{8})$/i
const OTHER_RE = /^([A-Za-z0-9][A-Za-z0-9._-]*):TRDD-([A-Z0-9]{8})$/i
const PROJECT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/

export const DEPENDENCY_FORMS = '`TRDD-<id>`, `<project-id>:TRDD-<id>` or `<project-id>`'

/** One entry of `depends-on`, or null when it has none of the three forms of 3P-FLD-201. */
export function parseDependency(raw: string): Dependency | null {
  const s = raw.trim()
  const own = TRDD_RE.exec(s)
  if (own) return { kind: 'trdd', id: own[1].toUpperCase(), text: `TRDD-${own[1].toUpperCase()}` }
  const other = OTHER_RE.exec(s)
  if (other) return { kind: 'other-project', project: other[1], id: other[2].toUpperCase(), text: `${other[1]}:TRDD-${other[2].toUpperCase()}` }
  // WHY a bare id is refused and not read as a project: `KBT7IQCT` is a TRDD id that lost its prefix. Read as a project it would
  // block for ever, because no field says that a project is completed (3P-FLD-205).
  if (!PROJECT_RE.test(s) || /^TRDD-/i.test(s) || /^[A-Z0-9]{8}$/.test(s)) return null
  return { kind: 'project', project: s, text: s }
}

/** The entries of a `depends-on` value, one per dependency, and the entries that have none of the three forms. */
export function dependencyList(value: unknown): { deps: Dependency[]; bad: string[] } {
  const deps = new Map<string, Dependency>()
  const bad: string[] = []
  for (const raw of typeof value === 'string' ? splitFlowList(value) : refValues(value)) {
    const dep = parseDependency(raw)
    if (dep) deps.set(dep.text, dep)
    else bad.push(raw)
  }
  return { deps: [...deps.values()], bad }
}

/** A TRDD whose header has the field is judged by it. One without it is older than the field and keeps its `blocked-by`. */
export function declaresDependencies(fm: Record<string, unknown> | undefined): boolean {
  return fm !== undefined && 'depends-on' in fm
}

/** 3P-FLD-202 and 3P-FLD-206: the entries that are not completed yet. A whole project has no such state, so it stays (3P-FLD-205). */
export function openDependencies(deps: readonly Dependency[], columnOf: ColumnOf): Dependency[] {
  return deps.filter((dep) => dep.kind === 'project' || !SHIPPED.has(columnOf(dep) ?? ''))
}

export const dependencyValue = (deps: readonly Dependency[]): string => `[${deps.map((d) => d.text).join(', ')}]`

/**
 * A `blocked-by` written before `depends-on` existed, read as dependencies. `stuck` holds the entries that name no TRDD and no
 * project (an issue, a decision of a person, an unknown id): each needs a TRDD first, and only the writer can create it.
 */
export function dependenciesFromBlockedBy(value: unknown, exists: (id: string) => boolean): { deps: Dependency[]; stuck: string[] } {
  const deps = new Map<string, Dependency>()
  const stuck: string[] = []
  for (const raw of typeof value === 'string' ? splitFlowList(value) : refValues(value)) {
    const dep = parseDependency(/^[A-Z0-9]{8}$/i.test(raw) && exists(raw.toUpperCase()) ? `TRDD-${raw}` : raw)
    // WHY a project name is stuck too: nothing in the old field tells one from a word of free text such as `later`.
    if (!dep || dep.kind === 'project' || (dep.kind === 'trdd' && !exists(dep.id))) stuck.push(raw)
    else deps.set(dep.text, dep)
  }
  return { deps: [...deps.values()], stuck }
}

export interface DependencyEdits {
  edits: Array<[string, string | null]>
  /** The column change that the edits make, or null. */
  moved: { from: string; to: string } | null
}

/**
 * The header edits that make `blocked-by`, `column` and `pre-block-column` say what the open dependencies say (3P-FLD-202 to 204).
 *
 * Only an open TRDD in tasks/ changes column. A proposal has no board column yet, and `failed` and the finished columns are
 * outcomes that a dependency does not undo. `restore` is the usable `pre-block-column` value, or '' when there is none.
 */
export function dependencyEdits(card: { column: string; zone: string; restore: string }, open: readonly Dependency[]): DependencyEdits {
  const edits: Array<[string, string | null]> = [['blocked-by', dependencyValue(open)]]
  if (card.zone !== 'tasks') return { edits, moved: null }
  if (open.length > 0) {
    if (card.column === 'blocked' || card.column === 'failed' || DEFINITIVE_COLUMNS.has(card.column)) return { edits, moved: null }
    edits.push(['column', 'blocked'], ['pre-block-column', card.column || 'backburner'])
    return { edits, moved: { from: card.column, to: 'blocked' } }
  }
  if (card.column !== 'blocked') return { edits, moved: null }
  const to = card.restore || 'backburner'
  edits.push(['column', to], ['pre-block-column', null])
  return { edits, moved: { from: 'blocked', to } }
}

/** The one refusal of a `blocked-by` or `depends-on` line that is written past the verb that computes the two together. */
export function blockedByWriteRefusal(run: string): string {
  return `refusing to write \`blocked-by:\` by hand — it is the part of \`depends-on:\` that is not completed yet, and the tool computes it. Name what this TRDD depends on with \`${run} set <id> depends-on "[TRDD-<id>]"\``
}
export function dependsOnEditRefusal(run: string): string {
  return `refusing to edit \`depends-on:\` as text — \`blocked-by:\` and the column follow from it. Use \`${run} set <id> depends-on "[TRDD-<id>]"\``
}

/** A list of TRDD ids as a header value. */
export const idList = (ids: readonly string[]): string => `[${[...new Set(ids)].map((id) => `TRDD-${id}`).join(', ')}]`
