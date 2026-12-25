/**
 * THE CARD HEADER GUARD (TRDD-BIARK6KN): every writer of a TRDD card judges its own output with the parser every reader uses, so a
 * spelling the line gate cannot see (a quoted, escaped, indented or merged key, a bare CR, a swallowing quoted scalar, an early closing
 * fence) cannot change an approval, mandate, restore-point, identity or column field. It only ever ADDS refusals to the existing gates.
 * A leaf: it imports no store, so the store, the edit gate, fix and the heading helpers can all use it without a cycle.
 */
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { mendHeader, parseFrontmatter, yamlFragmentParses, type LostLine } from '../gray-matter-nocache'
import { TRDD_ZONES, type TrddZone } from './kinds'
import { AUTHORITY_RANK, TIER_TO_REQUIREMENT } from '../trdd-vocabulary'
import { toolCommand } from './self-name'
import { finishedColumnsIn, finishedRepairable, RECORD_ONLY_FIELDS, WRITE_ONCE_FIELDS } from './trdd-candidate'

/** Raised when a document that opens a `---` header has no usable one, so a caller reports it instead of writing. */
export class NoFrontmatterError extends Error {
  readonly errorClass = 'RULE'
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
  /** The user ordered a lower min-approval-requirement (`set … --approver user --reason`). */
  lowersFloor?: boolean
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
type Header = { rows: Row[]; diverged: boolean; lost: LostLine }

/** The header as the WRITERS delimit it, split on every line break YAML knows (LF, CR LF, bare CR), each row with its file line number. */
function headerOf(document: string, filePath: string): Header {
  const { above, stray, lost, lines } = mendHeader(document.split('\n'), filePath)
  const f = fences(lines)
  const rows: Row[] = []
  if (f.open) {
    for (let i = 1; i < (f.writer < 0 ? lines.length : f.writer); i++) {
      for (const text of lines[i].replace(/\r$/, '').split('\r')) rows.push({ text, line: above + i + 1 })
    }
  }
  return { rows, diverged: above !== 0 || lost === 'opening' || stray > 0 || (f.open && f.reader !== f.writer), lost }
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

/** `keys`: the fields the reader finds in the entry; more than one only for a merge key. */
type Entry = { key: string; keys: string[]; first: Row | null; rest: Row[]; multiLine: boolean; block: boolean; list: boolean }

const PLAIN_KEY = /^[A-Za-z][A-Za-z0-9_-]*:(?:[ \t]|$)/

/**
 * The fields that an entry holds for the reader. A key that is not spelled plainly is read as YAML: an escape in quotes (`"approval\x2djudge"`)
 * and a merge key (`<<: {approved: true}`) name a field that a comparison of the text does not see, and on a damaged header such a record
 * could be taken away (TRDD-URQRFLRO). A stray row behind the entry, or a broken value, must not hide the name either: then the first line is
 * read alone, then the key alone, each also behind another field: an anchor or a tag in front of a name (`&a approved: true`) belongs to the
 * name only there. What still cannot be read keeps the name in its text; see {@link UNREAD_MERGE}.
 */
function keysOf(name: string, spelled: string, first: Row, rest: readonly Row[]): string[] {
  if (PLAIN_KEY.test(first.text)) return [name]
  for (const text of [[first, ...rest].map((r) => r.text).join('\n'), first.text, `${spelled}: 0`]) {
    for (const before of ['', `${FIRST_FIELD}: 0\n`]) {
      const read = Object.keys(typed(`---\n${before}${text}\n---\n`, '') ?? {}).filter((key) => key !== FIRST_FIELD)
      if (read.length) return read
    }
  }
  return [name]
}
const FIRST_FIELD = 'x-header-guard-first'
/** The name {@link keysOf} leaves to a merge key that cannot be read. Nobody knows which fields it holds, so it is frozen like a protected one. */
const UNREAD_MERGE = '<<'

/** The header cut at its top-level key lines. The leading entry (key '') holds whatever stands before the first one. */
function entries(rows: readonly Row[]): Entry[] {
  const cut: Array<{ key: string; spelled: string; value: string; first: Row | null; rest: Row[] }> = [{ key: '', spelled: '', value: '', first: null, rest: [] }]
  for (const row of rows) {
    const m = KEY_LINE.exec(row.text)
    if (m) cut.push({ key: m[1].trim().replace(/^(["'])(.*)\1$/, '$2'), spelled: m[1], value: m[2].trim(), first: row, rest: [] })
    else cut[cut.length - 1].rest.push(row)
  }
  return cut.map(({ key, spelled, value, first, rest }) => {
    const content = rest.map((r) => r.text).filter((t) => t.trim() !== '' && !t.trim().startsWith('#'))
    const block = BLOCK_SCALAR.test(value)
    const list =
      (value === '' || value.startsWith('#')) && content.length > 0 && LIST_ITEM.test(content[0]) &&
      content.every((t) => LIST_ITEM.test(t) || ITEM_MEMBER.test(t))
    // A first line that does not parse alone opens something (a quote, a flow collection) that a later line closes.
    const multiLine = content.length > 0 || (first !== null && !yamlFragmentParses(first.text))
    const keys = first === null ? [] : keysOf(key, spelled, first, rest)
    return { key: keys[0] ?? key, keys, first, rest, multiLine, block, list }
  })
}

/**
 * THE LINE SHAPE RULE of the edit path, judged on every edit, the steps that repair a damaged header included. Two halves, both needed:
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

/**
 * The fields of a header, as the READER sees them, whatever spelling the lines use. For a damaged header (one the reader cannot read, or
 * closes at another line than the writers, so that it sees only a part) each top-level entry is read on its own, as {@link entryValue}
 * does; UNREADABLE stands for one that cannot be.
 * WHY not the line view of candidateFrontmatter: it knows one spelling, so a quoted key, a blank before the colon or a merge key was a
 * field the write gate never saw (TRDD-BIARK6KN).
 */
export function headerFields(text: string, filePath: string): Record<string, unknown> {
  const data = typed(text, filePath)
  const header = headerOf(text, filePath)
  if (data !== null && !header.diverged) return data
  const names = entries(header.rows).flatMap((e) => e.keys)
  return Object.fromEntries(names.map((k) => [k, entryValue(header.rows, k, filePath)]))
}

/**
 * The line of the first key that `next` spells in another way than `name:` and `prev` did not hold, or null (TRDD-753Q4SVF). A quoted key, a
 * blank before the colon and a merge key read the same, but the line writers no longer find the field and write a second one.
 */
export function respelledKeyLine(prevText: string, nextText: string, filePath: string): number | null {
  const had = new Set(headerOf(prevText, filePath).rows.map((r) => r.text))
  const odd = entries(headerOf(nextText, filePath).rows).find((e) => e.first !== null && !had.has(e.first.text) && !PLAIN_KEY.test(e.first.text))
  return odd?.first?.line ?? null
}

/** Does the value of `key` differ between two headers? An absent, null and empty value are one; an unreadable one is compared with nothing. */
export function fieldDiffers(a: Record<string, unknown>, b: Record<string, unknown>, key: string): boolean {
  return a[key] !== UNREADABLE && b[key] !== UNREADABLE && !same(a[key], b[key])
}

// ── the predicate ────────────────────────────────────────────────────────────

const named = (keys: readonly string[]): string => `guarded field(s) ${keys.join(', ')} would change`

/**
 * The rows that can hold the value of a guarded key, joined with "\n": the key line of its FIRST top-level entry (at indent 0 in any spelling
 * entries() accepts, a quoted key or a blank before the colon included), plus each later row of that entry that is indented (a blank or a
 * tab first) or is a list item (`-` then a blank or the line end; `--- x` is not one), the rows after a stray column-0 line included.
 * Blank and comment-only rows are left out, except under a block scalar key (| or >), where they are part of the text: there only the
 * trailing blank rows are dropped. `interior` keeps them for every value: the text the value is READ from, since such a row inside a spread
 * plain or quoted value is part of it. It drops a trailing blank row, or a trailing comment-only row (outside a `key: |` block), only
 * when the value parses, and parses the same, with and without it (a keep block, |+, holds its trailing blank rows). When the key line
 * does not parse alone (an open quote or flow collection), every row of the entry, since any of them can hold the value. undefined = the
 * card has no such entry.
 * WHY not every row of the entry: a stray column-0 line of a damaged card (a broken quote, an early `--- x` fence) is cut into the entry
 * above it but cannot hold its value, so the honest repair of that line must pass, while every row that can hold the value stays frozen.
 * WHY the parse test for a trailing `#` row (review 2026-12-18): it can be text (the last row of a block scalar opened on the next row, or
 * the closing row of a spread quoted value); dropping it unread let it be deleted or changed.
 */
function valueRows(rows: readonly Row[], key: string, interior = false, filePath = ''): string | undefined {
  const found = guardedEntry(rows, key)
  if (found === undefined) return undefined
  const { entry: e, first, followed } = found
  let rest: Row[] = e.rest
  if (yamlFragmentParses(first.text)) {
    const valueRow = (t: string): boolean => /^[ \t]/.test(t) || /^-(?:[ \t]|$)/.test(t)
    const blankOrComment = (t: string): boolean => t.trim() === '' || t.trim().startsWith('#')
    // Not so when an indented row still follows: deleting that `#` row would pull the later row into the value, so it stays frozen.
    const endsBlock = (r: Row, i: number): boolean =>
      e.block && r.text.startsWith('#') && !e.rest.slice(i + 1).some((l) => valueRow(l.text) && l.text.trim() !== '')
    const keepFree = e.block || interior
    rest = keepFree
      // A `#` row at column 0 ends a block scalar (TRDD-G098RZO6): it is never text, so the honest repair that comments a broken line out passes.
      ? e.rest.filter((r, i) => valueRow(r.text) || (blankOrComment(r.text) && !endsBlock(r, i)))
      : e.rest.filter((r) => valueRow(r.text) && !blankOrComment(r.text))
    const read = (list: readonly Row[]): unknown => readEntry([first, ...list].map((r) => r.text).join('\n'), key, filePath, followed)
    // In the read text (interior) a trailing blank row, or a trailing comment-only row outside a `key: |` block, is trimmed only when BOTH
    // reads succeed and agree: a keep block (|+) holds its trailing blank rows, a comment-looking row can be text, and two unreadable
    // results are not "the same value". The frozen text drops trailing blank rows as before; the read text guards them.
    while (keepFree && rest.length > 0) {
      const last = rest[rest.length - 1].text.trim()
      const shorter = rest.slice(0, -1)
      const trailing = last === '' || (!e.block && last.startsWith('#'))
      if (!trailing) break
      if (!interior) {
        if (last !== '') break
        rest = shorter
        continue
      }
      const withIt = read(rest)
      const without = read(shorter)
      if (withIt === UNREADABLE || without === UNREADABLE || !same(withIt, without)) break
      rest = shorter
    }
  }
  return [first, ...rest].map((r) => r.text).join('\n')
}

/** The FIRST top-level entry of a guarded key, and whether another top-level entry follows it. undefined = the card has no such entry. */
function guardedEntry(rows: readonly Row[], key: string): { entry: Entry; first: Row; followed: boolean } | undefined {
  const all = entries(rows)
  const at = all.findIndex((x) => x.first !== null && x.keys.includes(key))
  const entry = all[at]
  if (entry?.first == null) return undefined
  // A stray column-0 row follows the value just as a key line does (TRDD-G098RZO6): the reader then keeps a block value's final line break.
  return { entry, first: entry.first, followed: at < all.length - 1 || entry.rest.some((r) => /^[^ \t-]/.test(r.text)) }
}

/**
 * The rows of one guarded entry parsed on their own. WHY the closing key line when another entry follows: the reader drops the line break
 * before the closing fence, so a keep block (|+) read alone would lose a trailing blank row that it holds in the card, where the next key
 * line ends it (review 2026-12-18: the honest repair of another line was refused).
 */
function readEntry(text: string, key: string, filePath: string, followed: boolean): unknown {
  const data = typed(`---\n${text}\n${followed ? 'x-header-guard-end: 0\n' : ''}---\n`, filePath)
  return data === null || !Object.hasOwn(data, key) ? UNREADABLE : data[key]
}

/**
 * What the reader saw for a guarded key, on a card whose header does not parse: its valueRows in `interior` mode (interior blank and
 * comment-only rows kept, a trailing blank or comment-only row only when it does not change the value), read by readEntry. undefined = the
 * card has no such entry; UNREADABLE = the rows do not parse alone, or do not hold the key. No prefix search: a value that cannot be read
 * whole is never guessed at (damagedRefusal then keeps its rows byte for byte).
 */
function entryValue(rows: readonly Row[], key: string, filePath: string): unknown {
  const text = valueRows(rows, key, true, filePath)
  const found = guardedEntry(rows, key)
  if (text === undefined || found === undefined) return undefined
  return readEntry(text, key, filePath, found.followed)
}

/** Do all top-level entries of `key` hold the same rows? Two equal key lines may stand above different values, so only then is one of them a copy. */
function oneValue(rows: readonly Row[], key: string): boolean {
  const texts = entries(rows)
    .filter((e) => e.first !== null && e.keys.includes(key))
    .map((e) => [e.first, ...e.rest.filter((r) => /^[ \t]+\S|^-(?:[ \t]|$)/.test(r.text))].map((r) => r?.text).join('\n'))
  return new Set(texts).size <= 1
}

/**
 * The rows behind the value of a guarded key that a broken line has cut off from it, with that line: a broken line that looks like a field
 * (`x: a: b`) starts an entry of its own, and the indented rows after it are taken for part of that one. Whose they are cannot be known, and
 * each repair of the line decides it, so neither may change (TRDD-URQRFLRO).
 */
function cutOffRows(rows: readonly Row[], key: string): string[] {
  const all = entries(rows)
  const at = all.findIndex((x) => x.first !== null && x.keys.includes(key))
  const cut: string[] = []
  let behind = 0
  for (let i = at + 1; at >= 0 && i < all.length; i++) {
    const { first, rest } = all[i]
    // Judged whole too: a quoted value that its second line closes is a healthy entry, and what follows it was not cut off. And a line that is
    // healthy alone cuts nothing off: without a closing line the text of the TRDD stands below its last field, and that text may be corrected.
    if (first === null || yamlFragmentParses(first.text) || typed(`---\n${[first, ...rest].map((r) => r.text).join('\n')}\n---\n`, '') !== null) break
    const values = rest.map((r) => r.text).filter((t) => /^[ \t]+\S|^-(?:[ \t]|$)/.test(t))
    cut.push(first.text, ...values)
    behind += values.length
  }
  return behind > 0 ? cut : []
}

/** Do all these lines still stand in the header, in this order? */
function stand(rows: readonly Row[], lines: readonly string[]): boolean {
  let found = 0
  for (const row of rows) if (row.text === lines[found]) found++
  return found === lines.length
}

/**
 * A card that needs repair (header unreadable, or the two closing fences disagree), repaired by `edit` only. Four rules:
 * (1) the guarded LINES may not change (first `column:` wins among duplicates, an identical duplicate may be dropped);
 * (2) THE TEXT FREEZE: the valueRows of every guarded entry the card holds stay byte for byte, in every step, the steps that leave the
 * header unreadable included;
 * (3) THE VALUE FREEZE, every step too: the value read from the entry (entryValue: the valueRows with interior blank and comment-only rows
 * kept) stays the same; when it does not parse, those interior rows stay byte for byte instead. WHY: the text freeze leaves out blank and
 * comment-only rows, yet such a row inside a spread plain or quoted value, or a trailing one that is text, is part of the value;
 * (4) once the result parses, each guarded field holds exactly what the card already held (its typed value, or the entryValue of a card
 * that did not parse).
 * WHY freezes and not a reading of the damaged entry alone: such a reading has to guess where the value ends (the inline value of the
 * first line, the longest parsable prefix), and review 2026-12-18 beat each guess (a block value read as "", a removal accepted, a two-step
 * retype, a row after a broken line inside the entry left unprotected). Comparing the rows needs no guess. Its cost: a broken row that can
 * hold the value of a guarded key (indented, or a `-` item) is repaired by hand, never by `edit`.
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
        : p.every((l) => n.includes(l)) && n.every((l) => (at = p.indexOf(l, at) + 1) > 0) && (n.length === p.length || oneValue(prev.rows, key))
    if (!kept) lines.push(key)
  }
  if (lines.length) return `guarded line(s) ${lines.join(', ')} would change on a header that needs repair`
  if (!prev.diverged && next.diverged) return 'the write would leave a header whose closing line the writers and the reader disagree on'
  // Both freezes (text and value), every step (nextData null included). WHY every step: R judges only the key lines, so without it a first step could
  // retype, empty or rewrite the continuation rows of a guarded entry while the header stays broken, and the step that repairs it would then
  // start from the new rows. The text freeze leaves out blank and comment-only rows, so the value read with them kept must stay too (review
  // 2026-12-18: the interior blank row of a spread plain value, a `#` row inside a spread quoted value); a value that does not parse keeps
  // those rows byte for byte instead.
  const changed = [...GUARDED_KEYS, UNREAD_MERGE].filter((key) => {
    const was = valueRows(prev.rows, key)
    // None may appear either: one planted now, as a merge key say, would count as held in the step that repairs the header.
    if (was === undefined) return valueRows(next.rows, key) !== undefined
    if (valueRows(next.rows, key) !== was || !stand(next.rows, cutOffRows(prev.rows, key))) return true
    const before = entryValue(prev.rows, key, filePath)
    if (before === UNREADABLE) return valueRows(next.rows, key, true, filePath) !== valueRows(prev.rows, key, true, filePath)
    const after = entryValue(next.rows, key, filePath)
    return after === UNREADABLE || !same(after, before)
  })
  if (changed.length) {
    return `a line that can hold the value of guarded field(s) ${changed.join(', ')} would change on a header that needs repair: ` +
      'what it held cannot be known, so a person has to repair it by hand'
  }
  if (nextData === null) return null // the guarded fields are frozen above; the line shape rule still judges this step
  const values: string[] = []
  for (const key of GUARDED_KEYS) {
    const now = nextData[key]
    const before = prevData?.[key]
    const fromLine = entryValue(prev.rows, key, filePath)
    const found = fromLine !== undefined
    const matches = (!empty(before) && same(now, before)) || (found && same(now, fromLine))
    const want = empty(before) ? (found ? fromLine : UNREADABLE) : before
    const lost = want !== UNREADABLE && !empty(want) && !same(now, want) && !(prevData !== null && found && same(now, fromLine))
    // An entry that exists but does not parse alone is frozen: emptying it is refused too, or "unreadable" would act as "empty".
    const frozen = found && fromLine === UNREADABLE && empty(before) && empty(now)
    if ((!empty(now) && !matches) || lost || frozen) values.push(key)
  }
  return values.length ? named(values) : null
}

const FLOOR = 'min-approval-requirement'

/**
 * What a header says about the authority it asks for: the field, or what the retired number meant where the field is not there. Of a field
 * that cannot be read, its lines.
 */
function floorText(data: Record<string, unknown> | null, rows: readonly Row[], filePath: string): string {
  const read = (key: string): unknown => (data === null ? entryValue(rows, key, filePath) : data[key])
  const field = read(FLOOR)
  if (field === UNREADABLE) return (valueRows(rows, FLOOR) ?? '').replace(/^[^:]*:/, '').toLowerCase()
  const text = empty(field) ? TIER_TO_REQUIREMENT[String(read('approval-tier'))] : field
  return typeof text === 'string' ? text.trim().toLowerCase() : ''
}

const isAuthority = (word: string): boolean => Object.hasOwn(AUTHORITY_RANK, word)

/**
 * Why a write may not land that asks for a lower authority than the card did (TRDD-9WAVSETD): any writer could turn "the user has to approve
 * this" into "nobody has to". Filling and raising are free. The way through, `--approver user`, is a claim that nobody checks: this makes a
 * lowering visible, it does not prevent one. Of an old text that is no authority the highest one in it counts (`user more`,
 * where a stray line was folded into the value); one that names none asked for nothing. The new text has to be an authority to count.
 */
function loweringRefusal(was: string, now: string): string | null {
  const before = was.split(/[^a-z-]+/).filter(isAuthority).sort((a, b) => AUTHORITY_RANK[b] - AUTHORITY_RANK[a])[0]
  const after = isAuthority(now) ? now : null
  if (before === undefined || AUTHORITY_RANK[after ?? 'none'] >= AUTHORITY_RANK[before]) return null
  return `${FLOOR} would go from ${before} to ${after ?? 'no authority'}. That takes an order of the user: ` +
    `\`${toolCommand('trddgrep')} set <id> ${FLOOR} <authority> --approver user --reason "<what the user said>"\`. ` +
    'Who types it is not checked; the Approval log keeps the claim, so make it only when it is true'
}

/**
 * Null when the write may land, else why not. `verb` mode is every verb and fix: the card must be healthy and only `allow` may differ.
 * `edit` mode is `trddgrep edit`: it also repairs a damaged card, under its own rules, and judges the shape of the lines it adds.
 */
export function headerWriteRefusal(prevText: string, nextText: string, filePath: string, allow: HeaderAllow, mode: 'verb' | 'edit'): string | null {
  const refuse = (why: string | null): string | null => (why === null ? null : `header guard (TRDD-BIARK6KN): ${why}`)
  const prevData = typed(prevText, filePath)
  const nextData = typed(nextText, filePath)
  const prev = headerOf(prevText, filePath)
  const next = headerOf(nextText, filePath)
  // The lines are compared first: a step elsewhere in a header that stays broken does not touch a field that cannot be read.
  const floorLines = (header: Header): string => JSON.stringify([FLOOR, 'approval-tier'].map((key) => valueRows(header.rows, key)))
  const lowered = allow.lowersFloor || (nextData === null && floorLines(prev) === floorLines(next)) ? null : loweringRefusal(floorText(prevData, prev.rows, filePath), floorText(nextData, next.rows, filePath))
  if (prevData === null || prev.diverged) {
    if (mode === 'verb') {
      // A finished card takes only a narrow repair by edit, so its message promises less than an unfinished card's.
      const zoneDir = path.basename(path.dirname(path.resolve(filePath)))
      const zone = (TRDD_ZONES as readonly string[]).includes(zoneDir) ? (zoneDir as TrddZone) : null
      // `edit` repairs a finished card only while its header does not parse: one that parses under an ambiguous closing line takes no edit.
      let advice = prev.lost ? 'repair the file by hand' : 'repair it with `edit` first'
      if (finishedColumnsIn(prevText, zone).length) {
        advice = prevData === null && finishedRepairable(prevText, zone) ? 'it may be repairable with `edit`, otherwise repair the file by hand' : 'repair the file by hand'
      }
      return refuse(`the header does not parse, or its closing line is ambiguous: ${advice}`)
    }
    const why = damagedRefusal(prevData, nextData, prev, next, filePath)
    // The line shape rule runs on EVERY step, whether or not the header parses (TRDD-IXT7OFHN). Skipped while it did not parse, a folded line
    // rode in with the repair of the broken one; added one step earlier, the repairing step excused it as "already spread".
    return refuse(why ?? lineShapeRefusal(prev, next)) ?? lowered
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
  const shape = mode === 'edit' ? lineShapeRefusal(prev, next) : null
  // A value spread over several lines cannot be edited line by line, but `set` writes the whole of it on one (TRDD-F8LURDB5).
  return refuse(shape && `${shape}. \`${toolCommand('trddgrep')} set <id> <field> <value>\` writes a whole value`) ?? lowered
}
