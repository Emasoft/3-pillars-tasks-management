/**
 * TRDD-4JWNJQEE — the PRRD metadata block, pure line functions (no I/O, no state).
 *
 * A rule's declaration line may end with `{key:value, key:value}`. The SHAPE of the block (the tail
 * pattern, the known keys) lives in `kinds.ts` beside the declaration pattern; this module only applies
 * it to one line. It takes a declaration line, so the caller has already decided that the line declares
 * a rule — a block is never looked for on a continuation line.
 *
 * ONE PARSER: the gate (`edit-guard.ts`), the lint and every later reader of a block go through these
 * functions, so "what is a block" has a single answer.
 */
import {
  PRRD_DECLARATION_RE,
  PRRD_META_BOOLEAN_KEYS,
  PRRD_META_DATE_KEYS,
  PRRD_META_KEY_PAIR_RE,
  PRRD_META_KEY_RE,
  PRRD_META_TAIL_RE,
  PRRD_META_TRAILING_GROUP_RE,
  PRRD_META_VALUE_RE,
  PRRD_RULE_DASH,
} from './kinds'
import { ISO_OFFSET_RE } from './trdd-candidate'

export interface MetaEntry {
  key: string
  value: string
}

/** A declaration line cut into the text before its block and the entries of the block. */
export interface SplitLine {
  /** The line up to, and not including, the whitespace before the block. */
  body: string
  /** Entries in written order; on a duplicate key the first one is kept. */
  entries: MetaEntry[]
}

/**
 * Every entry of a well-formed block's inside, in written order, duplicates kept. Safe to split at a
 * comma and at the FIRST colon: the grammar allows neither in a value, and none in a key.
 */
function rawEntries(inside: string): MetaEntry[] {
  return inside.split(',').map((part) => {
    const entry = part.trimStart()
    const colon = entry.indexOf(':')
    return { key: entry.slice(0, colon), value: entry.slice(colon + 1) }
  })
}

/** The line cut into body and entries, or null when it carries no well-formed block. */
export function splitMeta(line: string): SplitLine | null {
  const m = PRRD_META_TAIL_RE.exec(line)
  if (!m) return null
  const seen = new Set<string>()
  const entries: MetaEntry[] = []
  for (const entry of rawEntries(m[1])) {
    if (seen.has(entry.key)) continue
    seen.add(entry.key)
    entries.push(entry)
  }
  return { body: line.slice(0, m.index), entries }
}

/**
 * The line without its well-formed block and the whitespace around it; the line is unchanged when it has none.
 * A `\r` ending a CRLF line is kept: without it the same rule would compare unequal to itself the moment a
 * block is added or removed, because only the line with the block would lose its `\r`.
 */
export function stripMeta(line: string): string {
  return line.replace(PRRD_META_TAIL_RE, (tail) => (tail.endsWith('\r') ? '\r' : ''))
}

/** True when `YYYY-MM-DD...` names a day that exists (2026-02-30 and month 00 do not). */
function isRealCalendarDate(iso: string): boolean {
  const year = Number(iso.slice(0, 4))
  const month = Number(iso.slice(5, 7))
  const day = Number(iso.slice(8, 10))
  // Date.UTC rolls an impossible day over to the next month, so the round trip is the test.
  const rolled = new Date(Date.UTC(year, month - 1, day))
  return rolled.getUTCFullYear() === year && rolled.getUTCMonth() === month - 1 && rolled.getUTCDate() === day
}

/**
 * The value a clock stamp of `updated` writes on a rule line that reads `prevLine`: `now`, or the line's `created` when that
 * is later than `now`.
 * WHY (TRDD-4V38JD1B): a `created` typed by hand or named with `add --meta` may lie ahead of the clock. `updated` may not be
 * earlier than `created` and `created` is write-once, so the clock stamp made every version raise and every `set` that stamps
 * refused until that time. lint reports such a `created`. WHY the line as it WAS: a `created` that this same write brings in is not
 * covered, so a mistyped future date is still refused.
 */
export function updatedStampFor(prevLine: string, now: string): string {
  const created = splitMeta(prevLine)?.entries.find((e) => e.key === 'created')?.value
  const createdAt = instantOf(created)
  const nowAt = instantOf(now)
  return created !== undefined && createdAt !== undefined && nowAt !== undefined && createdAt > nowAt ? created : now
}

/** What lint says about a `created` stamp later than the clock (TRDD-4V38JD1B), or null. WHY not part of metaViolations:
 *  the pre-write gate calls that one, and this finding must not refuse a write. */
export function futureCreatedViolation(line: string, nowMs: number = Date.now()): string | null {
  const created = splitMeta(line)?.entries.find((e) => e.key === 'created')?.value
  const createdAt = instantOf(created)
  if (createdAt === undefined || createdAt <= nowMs) return null
  return `metadata key "created" is later than now: it is ${JSON.stringify(created)} — it is write-once, so this finding stays until that time`
}

/**
 * The instant a metadata date names, in ms since the epoch; undefined when the value is not a well-formed, real date.
 * WHY not a string compare: the offset is part of the value (`+0100`), so two strings order differently from the instants they
 * name. WHY +HHMM becomes +HH:MM first: `Date.parse` does not read the colon-less offset the grammar writes (TRDD-7XT3GB1Y).
 */
function instantOf(value: string | undefined): number | undefined {
  if (value === undefined || !ISO_OFFSET_RE.test(value) || !isRealCalendarDate(value)) return undefined
  const ms = Date.parse(value.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'))
  return Number.isNaN(ms) ? undefined : ms
}

/**
 * What is wrong with the metadata block of one declaration line, as messages without a line prefix; empty
 * when the line has no block, or a sound one. Judges the line it is given: the gate passes the NEW line only.
 *
 * A trailing brace group that fails the grammar is a finding only when it holds a `key:` pair — the
 * parser never guesses, and a rule text that merely ends with `{x}` is prose, neither block nor finding.
 * An unknown key is accepted with any value: the key set is open.
 */
export function metaViolations(line: string): string[] {
  const m = PRRD_META_TAIL_RE.exec(line)
  if (!m) {
    const group = PRRD_META_TRAILING_GROUP_RE.exec(line)
    if (group && PRRD_META_KEY_PAIR_RE.test(group[1])) {
      return [
        `malformed metadata block ${JSON.stringify(group[0].trim())} — a block is \`{key:value, key:value}\` after a space, ` +
          `at the end of the line: a lowercase kebab-case key, a colon, then a value with no space, comma or brace`,
      ]
    }
    return []
  }
  const bad: string[] = []
  const seen = new Set<string>()
  const entries = rawEntries(m[1])
  for (const { key, value } of entries) {
    if (seen.has(key)) bad.push(`metadata key ${JSON.stringify(key)} appears more than once`)
    seen.add(key)
    if (PRRD_META_BOOLEAN_KEYS.includes(key) && value !== 'true' && value !== 'false') {
      bad.push(`metadata key ${JSON.stringify(key)} takes true or false, got ${JSON.stringify(value)}`)
    }
    if (PRRD_META_DATE_KEYS.includes(key)) {
      if (!ISO_OFFSET_RE.test(value)) {
        bad.push(`metadata key ${JSON.stringify(key)} takes YYYY-MM-DDTHH:MM:SS+HHMM, got ${JSON.stringify(value)}`)
      } else if (!isRealCalendarDate(value)) {
        bad.push(`metadata key ${JSON.stringify(key)} names a day that does not exist: ${JSON.stringify(value)}`)
      }
    }
  }
  // TRDD-7XT3GB1Y: an `updated` earlier than the `created` of the same block is impossible history. WHY here: lint and the pre-write
  // gate both call this function, so one check makes lint flag a hand-written block and every writer refuse to produce one. The
  // first entry of a key is the one read (a duplicate is already a finding above); a value outside the grammar has no instant.
  // WHY NOT "updated never moves backward" as well: it was tried and dropped. It made an `updated` that is too late unrepairable by any
  // verb, though a repair needs a caller-named `updated`, and it collided with the two clock stamps (`set` of another key, the version-raise
  // stamp of `edit`) whenever the old `updated` lay in the future. Which change moves `updated` stays TRDD-4JWNJQEE D1.
  const createdValue = entries.find((e) => e.key === 'created')?.value
  const updatedValue = entries.find((e) => e.key === 'updated')?.value
  const created = instantOf(createdValue)
  const updated = instantOf(updatedValue)
  if (created !== undefined && updated !== undefined && updated < created) {
    bad.push(`metadata key "updated" is earlier than "created": it is ${JSON.stringify(updatedValue)} and "created" is ${JSON.stringify(createdValue)}`)
  }
  return bad
}

/**
 * The refusal text for a change to a `created` stamp that is already there. ONE text for `set` (setMetaKey) and for the edit gate
 * (stampViolations), so the two writers name the write-once rule in the same words.
 */
export function createdWriteOnceMessage(value: string): string {
  return `metadata key "created" is write-once: it is ${JSON.stringify(value)} and is not changed once present`
}

/**
 * What an edit of ONE rule line does to the stamps of its block, as messages without a line prefix; empty when it keeps them
 * (TRDD-IU6HDHQY). Judges the pair the pre-write gate holds: the line as it was and as it would land.
 *
 * WHY here and in the gate: `set` kept `created` write-once and moved `updated`, but `edit` is a line primitive that rewrote either
 * freely, and lint cannot tell, because from one file it sees only a well-formed stamp. Only a comparison of the two lines can; the
 * gate sees both for every writer, so no verb can go around it. A block that was not well-formed before holds no stamp to protect,
 * so the edit that repairs it is not refused. A block that is no longer well-formed after reads as having lost its stamps, and is
 * refused for that and, by the grammar check, for the malformation.
 */
export function stampViolations(prevLine: string, nextLine: string): string[] {
  const was = splitMeta(prevLine)?.entries ?? []
  const now = splitMeta(nextLine)?.entries ?? []
  const valueIn = (entries: readonly MetaEntry[], key: string) => entries.find((e) => e.key === key)?.value
  const bad: string[] = []
  const created = valueIn(was, 'created')
  if (created !== undefined && valueIn(now, 'created') !== created) bad.push(createdWriteOnceMessage(created))
  const updated = valueIn(was, 'updated')
  if (updated !== undefined && valueIn(now, 'updated') === undefined) {
    bad.push(`metadata key "updated" may not be removed: it is ${JSON.stringify(updated)} — it moves forward with the rule version and is never deleted`)
  }
  return bad
}

/** `setMetaKey` or `parseMetaArg` refused: a key or value outside the grammar, a write-once key, or a line whose block is already malformed. */
export class MetaSetError extends Error {}

/**
 * The declaration line with ONE metadata entry set (TRDD-4JWNJQEE, `prrdgrep set`): the value replaced when the key is
 * already in the block, the entry appended when it is not, the block created when the line has none. Every other entry
 * keeps its place and its text, so an unknown key survives. The block is written in the card's form, entries joined by a
 * comma and one space.
 *
 * WHY the block goes BEFORE the trailing spaces or tabs of a line that has none: those are not rule text, and the
 * version clause compares the text with them cut, so this keeps the bytes the caller did not mean to touch. The
 * carriage return of a CRLF line stays the last character, so the line keeps its ending.
 *
 * WHY the first entry of a duplicated key is the one set and the duplicate is left in place: `set` changes one entry,
 * never repairs; the gate then judges the new line and refuses it for the duplicate, naming it.
 *
 * `created` is write-once (D4): it is never invented and never changed once present. Setting it to the value it
 * already has is allowed, because that changes nothing.
 */
export function setMetaKey(line: string, key: string, value: string): string {
  if (!PRRD_META_KEY_RE.test(key)) {
    throw new MetaSetError(`metadata key ${JSON.stringify(key)} is outside the grammar: lowercase letters, digits and hyphens, starting with a letter`)
  }
  if (!PRRD_META_VALUE_RE.test(value)) {
    throw new MetaSetError(`metadata value ${JSON.stringify(value)} is outside the grammar: one or more characters that are not whitespace, comma or brace`)
  }
  const m = PRRD_META_TAIL_RE.exec(line)
  if (!m) {
    // WHY refuse here: appending a block after a trailing group that already tries to be one would bury the malformed
    // group in the rule text, where lint no longer sees it.
    const bad = metaViolations(line)
    if (bad.length > 0) throw new MetaSetError(`the line cannot take a new entry: ${bad[0]} — fix it with \`edit\` first`)
    const ending = /[ \t]*\r?$/.exec(line)![0]
    return `${line.slice(0, line.length - ending.length)} {${key}:${value}}${ending}`
  }
  const entries = rawEntries(m[1])
  const at = entries.findIndex((entry) => entry.key === key)
  if (at < 0) {
    entries.push({ key, value })
  } else {
    if (key === 'created' && entries[at].value !== value) {
      throw new MetaSetError(createdWriteOnceMessage(entries[at].value))
    }
    entries[at] = { key, value }
  }
  const leading = /^[ \t]+/.exec(m[0])![0]
  const trailing = m[0].slice(m[0].lastIndexOf('}') + 1)
  return `${line.slice(0, m.index)}${leading}${formatMetaBlock(entries)}${trailing}`
}

/** One rule as data (TRDD-4JWNJQEE C2, `--json`): the fields that come from the declaration line alone. */
export interface RuleData {
  tier: 'golden' | 'silver'
  number: number
  version: number
  /** The wording alone: no id prefix, no dash, no block, no whitespace at either end. */
  text: string
  /** The entries of the well-formed block by key, every value a string as written; empty when the line has none. */
  meta: Record<string, string>
}

/**
 * The fields of one rule, read from its declaration line.
 *
 * WHY no parser of its own: the id parts come from the captures of the kind's own declaration pattern, the block from
 * `splitMeta` and the wording from `stripMeta` (the cut the edit gate makes), so the rules-as-data output cannot read a line
 * differently from lint, `show` and the gate. WHY the dash is cut when present and nothing else is guessed: `add` writes
 * `- **<id>** <dash> <text>` (PRRD_RULE_DASH), but the declaration pattern accepts any text after the id, so a hand-written
 * line without a dash keeps everything after the id as its wording. WHY trim: the whitespace around the wording (and the
 * `\r` of a CRLF line) is not wording.
 */
export function ruleData(line: string): RuleData {
  const m = PRRD_DECLARATION_RE.exec(line)
  // Cannot happen for a record the store built from this pattern; a throw is better than a record with invented fields.
  if (!m) throw new Error(`not a PRRD rule declaration line: ${JSON.stringify(line)}`)
  const [number, version] = m[2].split('.').map(Number)
  const afterId = stripMeta(line.slice(m[0].length)).trim()
  const text = afterId.startsWith(PRRD_RULE_DASH) ? afterId.slice(PRRD_RULE_DASH.length).trimStart() : afterId
  const meta: Record<string, string> = {}
  for (const { key, value } of splitMeta(line)?.entries ?? []) meta[key] = value
  return { tier: m[1] === 'G' ? 'golden' : 'silver', number, version, text, meta }
}

/**
 * One `--meta <key:value>` argument of `prrdgrep add`, as an entry (TRDD-4JWNJQEE increment D).
 *
 * WHY split at the FIRST colon: a value may hold colons (an ISO datetime does), a key never does, so the first colon is the one
 * boundary that cannot be ambiguous. WHY the two existing patterns and no message-only check: a key or value accepted here must
 * be one the tail pattern reads back, or the line `add` writes would not be a block (the same reason `setMetaKey` uses them).
 */
export function parseMetaArg(raw: string): MetaEntry {
  const colon = raw.indexOf(':')
  if (colon < 0) throw new MetaSetError(`--meta ${JSON.stringify(raw)} has no colon — it is <key:value>`)
  const key = raw.slice(0, colon)
  const value = raw.slice(colon + 1)
  if (!PRRD_META_KEY_RE.test(key)) {
    throw new MetaSetError(`--meta key ${JSON.stringify(key)} is outside the grammar: lowercase letters, digits and hyphens, starting with a letter`)
  }
  if (!PRRD_META_VALUE_RE.test(value)) {
    throw new MetaSetError(`--meta value ${JSON.stringify(value)} is outside the grammar: one or more characters that are not whitespace, comma or brace`)
  }
  return { key, value }
}

/**
 * The block of a NEW rule holds the typed entries in the order typed, then `created`, then `updated`, both stamped with the ONE time the
 * caller read (D5). A `created` or `updated` the caller typed is kept where it was typed and is not stamped again.
 *
 * WHY the time is a parameter and not read here: `created` and `updated` of a new rule must be EQUAL, and two clock reads can
 * straddle a second. The caller reads the clock once.
 */
export function newRuleMeta(typed: readonly MetaEntry[], now: string): MetaEntry[] {
  const entries = [...typed]
  if (!entries.some((e) => e.key === 'created')) entries.push({ key: 'created', value: now })
  if (!entries.some((e) => e.key === 'updated')) entries.push({ key: 'updated', value: now })
  return entries
}

/** The block as written: `{key:value, key:value}`, entries joined by a comma and one space (the card's GRAMMAR line). */
export function formatMetaBlock(entries: readonly MetaEntry[]): string {
  return `{${entries.map((e) => `${e.key}:${e.value}`).join(', ')}}`
}
