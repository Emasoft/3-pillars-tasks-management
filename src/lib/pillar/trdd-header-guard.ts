/**
 * THE CARD HEADER GUARD (TRDD-BIARK6KN): every writer of a TRDD card judges its own output with the parser every reader uses, so a
 * spelling the line gate cannot see (a quoted, escaped, indented or merged key, a bare CR, a swallowing quoted scalar, an early closing
 * fence) cannot change an approval, mandate, restore-point, identity or column field. It only ever ADDS refusals to the existing gates.
 * A leaf: it imports no store, so the store, the edit gate, fix and the heading helpers can all use it without a cycle.
 */
import { isDeepStrictEqual } from 'node:util'
import { parseFrontmatter, yamlFragmentParses } from '../gray-matter-nocache'
import { RECORD_ONLY_FIELDS, WRITE_ONCE_FIELDS } from './trdd-candidate'

/** Raised when a document that opens a `---` header has no usable one, so a caller reports it instead of writing. */
export class NoFrontmatterError extends Error {
  constructor(reason: string) {
    super(`cannot set a frontmatter field: ${reason}`)
    this.name = 'NoFrontmatterError'
  }
}

// A separate list on purpose: RECORD_ONLY_FIELDS also drives the host route (validateTrddFieldEdits), which may pass `approved`.
const GUARDED_KEYS: readonly string[] = [...RECORD_ONLY_FIELDS, ...WRITE_ONCE_FIELDS, 'approved', 'column']

export type HeaderAllow = {
  /** The pairs THIS writer writes on purpose (null = removed). Built by the writer itself, never from caller-chosen keys. */
  writes?: ReadonlyArray<readonly [string, string | null]>
  /** Keys that may go from empty to a value. */
  fill?: readonly string[]
  /** Date keys that may be re-spelled to the same instant (fix only). */
  sameInstant?: readonly string[]
}

const isFence = (line: string | undefined): boolean => line !== undefined && line.trimEnd() === '---'

/**
 * Where the header closes for the READER (gray-matter: the first later line STARTING with three dashes) and for the WRITERS (the first
 * later line that is exactly three dashes). -1 = no such line. When the two differ, a writer lands bytes the reader never sees.
 */
function fences(lines: readonly string[]): { open: boolean; reader: number; writer: number } {
  // WHY the BOM strip: gray-matter strips it, so the header of a BOM card must be found the same way here.
  if (!isFence(lines[0]?.replace(/^\uFEFF/, ''))) return { open: false, reader: -1, writer: -1 }
  return {
    open: true,
    reader: lines.findIndex((l, i) => i > 0 && l.startsWith('---')),
    writer: lines.findIndex((l, i) => i > 0 && isFence(l)),
  }
}

/** The index of the first BODY line, so no heading search can match a line of the header. 0 when there is no header. */
export function headerBodyStart(lines: readonly string[]): number {
  const f = fences(lines)
  if (!f.open) return 0
  if (f.reader < 0 && f.writer < 0) throw new NoFrontmatterError('the opening `---` fence is never closed')
  return 1 + Math.max(f.reader, f.writer)
}

type Row = { text: string; line: number }
type Header = { rows: Row[]; diverged: boolean }

/** The header as the WRITERS delimit it, split on every line break YAML knows (LF, CR LF, bare CR), each row with its file line number. */
function headerOf(document: string): Header {
  const lines = document.split('\n')
  const f = fences(lines)
  const rows: Row[] = []
  if (f.open) {
    for (let i = 1; i < (f.writer < 0 ? lines.length : f.writer); i++) {
      for (const text of lines[i].replace(/\r$/, '').split('\r')) rows.push({ text, line: i + 1 })
    }
  }
  return { rows, diverged: f.open && f.reader !== f.writer }
}

type Typed = Record<string, unknown>
function typed(document: string, filePath: string): Typed | null {
  try {
    return parseFrontmatter(document, filePath).data
  } catch {
    return null
  }
}

const UNREADABLE = Symbol('unreadable')
/** What the reader will see for a `key: value` line a writer writes; a value YAML refuses equals nothing. */
function typedOfLine(key: string, value: string, filePath: string): unknown {
  const data = typed(`---\n${key}: ${value}\n---\n`, filePath)
  return data === null ? UNREADABLE : data[key]
}

const empty = (v: unknown): boolean => v === undefined || v === null || v === ''
const same = (a: unknown, b: unknown): boolean => (empty(a) && empty(b)) || isDeepStrictEqual(a, b)
// Whole seconds: fix re-spells a millisecond stamp in the mandated format, which has no sub-second slot. NaN never equals NaN.
const second = (v: unknown): number => Math.floor((v instanceof Date ? v.getTime() : typeof v === 'string' ? Date.parse(v) : NaN) / 1000)

type Loose = { norm: string; strict: boolean; value: string }
/** Every header row that LOOKS like `key:` in any spelling (indented, quoted, blank before the colon). */
function looseLines(rows: readonly Row[], key: string): Loose[] {
  const re = new RegExp(`^([ \\t]*)(["']?${key}["']?[ \\t]*):(.*)$`)
  const out: Loose[] = []
  for (const row of rows) {
    const m = re.exec(row.text)
    // The indentation is part of the line's identity: re-indenting a record line hides it or makes it real.
    if (m) out.push({ norm: JSON.stringify([m[1], m[2], m[3].trim()]), strict: m[1] === '' && m[2] === key, value: m[3].trim() })
  }
  return out
}

// ── the shape of the lines (edit only) ───────────────────────────────────────

/** A top-level `key: value` line: column 0, not a comment and not a list item. */
const KEY_LINE = /^(?![ \t#]|-(?:[ \t]|$))(.*?):(?:[ \t]+|$)(.*)$/
const BLOCK_SCALAR = /^[|>][+-]?[0-9]?[+-]?[ \t]*(?:#.*)?$/
const LIST_ITEM = /^[ \t]*-(?:[ \t]|$)/
const ITEM_MEMBER = /^[ \t]+[^ \t#:"'-][^:]*:(?:[ \t]|$)/

type Entry = { key: string; first: Row | null; rest: Row[]; multiLine: boolean; block: boolean; list: boolean }
/** The header cut at its top-level key lines. The leading entry (key '') holds whatever stands before the first one. */
function entries(rows: readonly Row[]): Entry[] {
  const cut: Array<{ key: string; value: string; first: Row | null; rest: Row[] }> = [{ key: '', value: '', first: null, rest: [] }]
  for (const row of rows) {
    const m = KEY_LINE.exec(row.text)
    if (m) cut.push({ key: m[1].trim().replace(/^(["'])(.*)\1$/, '$2'), value: m[2].trim(), first: row, rest: [] })
    else cut[cut.length - 1].rest.push(row)
  }
  return cut.map(({ key, value, first, rest }) => {
    const content = rest.map((r) => r.text).filter((t) => t.trim() !== '' && !t.trim().startsWith('#'))
    const block = BLOCK_SCALAR.test(value)
    const list =
      (value === '' || value.startsWith('#')) && content.length > 0 && LIST_ITEM.test(content[0]) &&
      content.every((t) => LIST_ITEM.test(t) || ITEM_MEMBER.test(t))
    // A first line that does not parse alone opens something (a quote, a flow collection) that a later line closes.
    const multiLine = content.length > 0 || (first !== null && !yamlFragmentParses(first.text))
    return { key, first, rest, multiLine, block, list }
  })
}

/**
 * THE LINE SHAPE RULE of the edit path, judged when the header parses before and after. Two halves, both needed:
 * (1) every header line that is new in the result parses on its own as YAML, except the body lines of a block scalar (free text);
 * (2) no value that fitted on one line becomes spread over several, unless it is written as a block scalar (| or >) or a list. Half (1)
 * alone misses an indented plain continuation line, which parses alone and still folds into the value above it.
 * A refusal names the line, never its text.
 */
function lineShapeRefusal(prev: Header, next: Header): string | null {
  const nextEntries = entries(next.rows)
  const blockText = new Set(nextEntries.filter((e) => e.block).flatMap((e) => e.rest.filter((r) => /^(?:[ \t]|$)/.test(r.text))))
  const old = new Map<string, number>()
  for (const r of prev.rows) old.set(r.text, (old.get(r.text) ?? 0) + 1)
  for (const row of next.rows) {
    const seen = old.get(row.text) ?? 0
    if (seen > 0) old.set(row.text, seen - 1)
    else if (!blockText.has(row) && !yamlFragmentParses(row.text)) return `new header line ${row.line} does not parse on its own as YAML`
  }
  // Excused: only a key that was ALREADY spread in an irregular way. A list or block scalar is not such a key, so a plain line folded into a
  // list item, or a block turned into folded text, is still refused.
  const spread = new Set(entries(prev.rows).filter((e) => e.multiLine && !e.block && !e.list).map((e) => e.key))
  const bad = nextEntries.find((e) => e.multiLine && !e.block && !e.list && !spread.has(e.key))
  if (!bad) return null
  const at = (bad.first ?? bad.rest[0]).line
  return `the value at header line ${at} would be spread over several lines; only a block scalar (| or >) or a list may span lines`
}

// ── the predicate ────────────────────────────────────────────────────────────

const named = (keys: readonly string[]): string => `guarded field(s) ${keys.join(', ')} would change`

/**
 * What the reader saw for a guarded key before the write, on a card whose header does not parse: the key's FIRST top-level entry (its key
 * line at indent 0 in any spelling entries() accepts, a quoted key or a blank before the colon included, plus the continuation rows entries()
 * gives it), parsed on its own; when the whole entry does not parse, its longest prefix that does. undefined = the card has no such entry;
 * UNREADABLE = no prefix parses, or the only readable prefix is empty while content rows follow it (a value that cannot be read is never
 * taken for an empty one).
 * WHY the whole entry, not the inline value of the first plain line (review 2026-12-18, finding 1): a block value (`key:` then an indented
 * value) read as "" and a spaced or quoted key read as nothing, so the honest repair was refused and a removal of the value was accepted.
 * WHY the longest prefix: the broken row of a damaged card can be cut into a guarded entry (a column-0 line with no key, an indented row);
 * the rows before it still hold the value, inline or block, so the honest repair keeps it and a removal of it is refused.
 */
function entryBaseline(rows: readonly Row[], key: string, filePath: string): unknown {
  const entry = entries(rows).find((e) => e.key === key && e.first !== null)
  if (entry?.first == null) return undefined
  const all = [entry.first, ...entry.rest]
  const content = (r: Row): boolean => r.text.trim() !== '' && !r.text.trim().startsWith('#')
  for (let n = all.length; n >= 1; n--) {
    const data = typed(`---\n${all.slice(0, n).map((r) => r.text).join('\n')}\n---\n`, filePath)
    if (data === null || !Object.hasOwn(data, key)) continue
    return empty(data[key]) && all.slice(n).some(content) ? UNREADABLE : data[key]
  }
  return UNREADABLE
}

/**
 * A card that needs repair (header unreadable, or the two closing fences disagree), repaired by `edit` only. The guarded LINES may not
 * change (first `column:` wins among duplicates, an identical duplicate may be dropped), and once the result parses, each guarded field
 * holds exactly what the card already held (its typed value, or the entryBaseline of a card that did not parse).
 */
function damagedRefusal(prevData: Typed | null, nextData: Typed | null, prev: Header, next: Header, filePath: string): string | null {
  const lines: string[] = []
  for (const key of GUARDED_KEYS) {
    const p = looseLines(prev.rows, key).map((l) => l.norm)
    const n = looseLines(next.rows, key).map((l) => l.norm)
    let at = 0
    const kept =
      key === 'column' && p.length >= 2
        ? n.length === 1 && n[0] === p[0]
        : p.every((l) => n.includes(l)) && n.every((l) => (at = p.indexOf(l, at) + 1) > 0)
    if (!kept) lines.push(key)
  }
  if (lines.length) return `guarded line(s) ${lines.join(', ')} would change on a header that needs repair`
  if (!prev.diverged && next.diverged) return 'the write would leave a header whose closing line the writers and the reader disagree on'
  // Every step, the ones that leave the header unreadable included: a guarded entry whose value can be read keeps that value, and one whose
  // value cannot be read keeps its rows byte for byte. WHY: R judges only the key lines, so without this a first step could retype, empty or
  // rewrite the continuation rows of a block value while the header stays broken, and the step that repairs it would then take the new rows
  // as the baseline (review 2026-12-18: two-step retype, and two-step unlock of an unreadable entry).
  const entryText = (rows: readonly Row[], key: string): string | undefined => {
    const e = entries(rows).find((x) => x.key === key && x.first !== null)
    return e?.first == null ? undefined : [e.first, ...e.rest].map((r) => r.text).join('\n')
  }
  const moved = GUARDED_KEYS.filter((key) => {
    const was = entryBaseline(prev.rows, key, filePath)
    if (was === undefined) return false
    if (was === UNREADABLE) return entryText(next.rows, key) !== entryText(prev.rows, key)
    return !same(entryBaseline(next.rows, key, filePath), was)
  })
  if (moved.length) return named(moved)
  if (nextData === null) return null // one step of a longer repair
  const values: string[] = []
  for (const key of GUARDED_KEYS) {
    const now = nextData[key]
    const before = prevData?.[key]
    const fromLine = entryBaseline(prev.rows, key, filePath)
    const found = fromLine !== undefined
    const matches = (!empty(before) && same(now, before)) || (found && same(now, fromLine))
    const want = empty(before) ? (found ? fromLine : UNREADABLE) : before
    const lost = want !== UNREADABLE && !empty(want) && !same(now, want) && !(prevData !== null && found && same(now, fromLine))
    // An entry that exists but whose value no prefix can read is frozen: emptying it is refused too, or "unreadable" would act as "empty".
    const frozen = found && fromLine === UNREADABLE && empty(before) && empty(now)
    if ((!empty(now) && !matches) || lost || frozen) values.push(key)
  }
  return values.length ? named(values) : null
}

/**
 * Null when the write may land, else why not. `verb` mode is every verb and fix: the card must be healthy and only `allow` may differ.
 * `edit` mode is `trddgrep edit`: it also repairs a damaged card, under its own rules, and judges the shape of the lines it adds.
 */
export function headerWriteRefusal(prevText: string, nextText: string, filePath: string, allow: HeaderAllow, mode: 'verb' | 'edit'): string | null {
  const refuse = (why: string | null): string | null => (why === null ? null : `header guard (TRDD-BIARK6KN): ${why}`)
  const prevData = typed(prevText, filePath)
  const nextData = typed(nextText, filePath)
  const prev = headerOf(prevText)
  const next = headerOf(nextText)
  if (prevData === null || prev.diverged) {
    if (mode === 'verb') return refuse('the header does not parse, or its closing line is ambiguous: repair it with `edit` first')
    const why = damagedRefusal(prevData, nextData, prev, next, filePath)
    return refuse(why ?? (prevData !== null && nextData !== null ? lineShapeRefusal(prev, next) : null))
  }
  if (nextData === null) return refuse('the write would leave the header unreadable')
  if (next.diverged) return refuse('the write would leave a header whose closing line the writers and the reader disagree on')
  const writes = new Map(allow.writes ?? [])
  const bad: string[] = []
  for (const key of GUARDED_KEYS) {
    const was = prevData[key]
    const now = nextData[key]
    const filled = allow.fill?.includes(key) === true && empty(was)
    if (writes.has(key)) {
      // No "unchanged is fine" shortcut: a verb that lists a value must have landed it, or it reports a success that never happened.
      const value = writes.get(key) ?? null
      if (value === null ? !empty(now) : !same(now, typedOfLine(key, value, filePath))) bad.push(key)
    } else if (!same(now, was) && !filled && !(allow.sameInstant?.includes(key) === true && second(now) === second(was))) {
      bad.push(key)
    } else if (!filled && looseLines(next.rows, key).length > looseLines(prev.rows, key).length) {
      // A plant: a line that looks like a guarded key but is inert today (inside a quoted or nested value) and a later writer would expose.
      bad.push(key)
    }
  }
  if (bad.length) return refuse(named(bad))
  return mode === 'edit' ? refuse(lineShapeRefusal(prev, next)) : null
}
