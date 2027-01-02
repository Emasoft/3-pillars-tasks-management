// Pure decisions of the requirements-converter mod (TRDD-WYTB5TM5: increment 1 of its build order, extended by the later
// increments). No `$` here and nothing is registered: ./register.ts wires the events, the CLI calls and the model calls
// to these functions, so each rule can be tested as a plain function. The mod turns a saved requirement draft into
// golden rules of the project PRRD: Haiku breaks the draft into candidate rules, `llm-ext classify rule-check` judges
// each candidate against the rules of the PRRD, and this plugin's own `bin/prrdgrep` reads and writes the rules.
//
// Every default the USER has not confirmed (questions U1 to U9 of the card) sits behind ONE named constant or ONE
// function of this file, so a different answer changes one place.

import { isAbsolutePath } from '../debug-log/logic'
import { DRAFTS_FOLDER, END_LINE, draftIsComplete, redact } from '../requirements-drafts/logic'

export type Refusal = { refuse: string }

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

/** True when the object has these keys and no other: a record with a key this file does not know is not read as if it had none. */
function hasExactly(object: Record<string, unknown>, keys: readonly string[]): boolean {
  const own = Object.keys(object)
  return own.length === keys.length && keys.every((key) => own.includes(key))
}

const isOneOf = <T extends string>(allowed: readonly T[], value: unknown): value is T => typeof value === 'string' && (allowed as readonly string[]).includes(value)

// ---- Ids

// The shape draftId() of requirements-drafts/logic.ts writes: `<YYYYMMDD_HHMMSS±zzzz>-<hash12>`. WHY a pattern of its
// own and never free text: a draft id becomes a file name (the record), a `--meta` value of prrdgrep (whose grammar takes
// no space, comma or brace) and a word of the debug log, and a person can type one after a command. Anything else, a
// path among it, is refused before it reaches any of the three.
const DRAFT_ID_RE = /^\d{8}_\d{6}[+-]\d{4}-[0-9a-f]{12}$/

export const isDraftId = (id: unknown): id is string => typeof id === 'string' && DRAFT_ID_RE.test(id)

// A PRRD rule id as prrdgrep prints it (`G34.1`, `S7.12`). It restates PRRD_DECLARATION_RE of src/lib/pillar/kinds.ts,
// because a hooks module cannot import from src/. Every such id also fits the id pattern of `llm-ext classify
// rule-check` (`[A-Za-z0-9_.:-]{1,64}`), so an id goes out and comes back unchanged.
const RULE_ID_RE = /^[GS]\d{1,9}\.\d{1,9}$/

export const isRuleId = (id: unknown): id is string => typeof id === 'string' && RULE_ID_RE.test(id)

// ---- What a check of one candidate against the rules of the PRRD found

// Why a check is not decided and waits for a person. `draft-over-cap` comes from no check: the draft is never cut to
// fit, so nothing of it is sent (overCapVerdict). The last three come from the converter, not from the tool: an earlier
// version that is a silver rule (settleVerdict), a rule changed between the check and the write, and a rule whose
// wording holds a value the redactor masks, which a merge would overwrite with the mask.
export const UNCERTAIN_WHYS = ['no-confident-label', 'ambiguous', 'conflict', 'unanswered', 'multi-line-rule', 'draft-over-cap', 'silver-rule', 'rule-changed', 'redacted-rule'] as const
export type UncertainWhy = (typeof UNCERTAIN_WHYS)[number]

/**
 * The USER's three outcomes (directive of 2026-11-04: a duplicate, a previous version, no result) and the fourth that
 * the measurements of `rule-check` made necessary. `rule` is the id of the existing rule. `rules` of an uncertain
 * verdict are the ids a person should look at.
 */
export type CheckVerdict =
  | { kind: 'duplicate'; rule: string }
  | { kind: 'earlier-version'; rule: string }
  | { kind: 'new' }
  | { kind: 'uncertain'; why: UncertainWhy; rules: string[] }

/** Only these two verdicts lead to a write: a duplicate writes nothing, and an uncertain one waits for a person. */
const leadsToWrite = (verdict: CheckVerdict | null): boolean => verdict !== null && (verdict.kind === 'new' || verdict.kind === 'earlier-version')

function verdictOf(value: unknown): CheckVerdict | undefined {
  if (!isObject(value)) return undefined
  const { kind, rule, why, rules } = value
  if (kind === 'new') return hasExactly(value, ['kind']) ? { kind } : undefined
  if (kind === 'duplicate' || kind === 'earlier-version') {
    return hasExactly(value, ['kind', 'rule']) && isRuleId(rule) ? { kind, rule } : undefined
  }
  if (kind !== 'uncertain' || !hasExactly(value, ['kind', 'why', 'rules'])) return undefined
  if (!isOneOf(UNCERTAIN_WHYS, why) || !Array.isArray(rules) || !rules.every(isRuleId)) return undefined
  return { kind, why, rules: [...rules] }
}

// ---- Candidate normalisation, done once before a candidate is stored

export const CANDIDATE_REFUSALS = ['control-character', 'empty', 'ends-with-brace-group'] as const
export type CandidateRefusal = (typeof CANDIDATE_REFUSALS)[number]

// Every control character (tab and line break among them, U+007F to U+009F too) and the two line separators U+2028 and
// U+2029. `prrdgrep add` refuses only U+0000 to U+001F (cli.ts, case 'add'), so the rest is refused here (N1 of the
// contract consult on TRDD-4JWNJQEE).
const CONTROL_OR_LINE_SEPARATOR = /[\p{Cc}\p{Zl}\p{Zp}]/u

/**
 * True when the text ends with a group in braces that holds no other brace (PRRD_META_TRAILING_GROUP_RE of
 * src/lib/pillar/kinds.ts, restated). Plain string steps, so a text with many opening braces is read once.
 */
function endsWithBraceGroup(text: string): boolean {
  if (!text.endsWith('}')) return false
  const open = text.lastIndexOf('{')
  return open >= 0 && !text.slice(open + 1, -1).includes('}')
}

/**
 * The one form of a candidate rule that is stored, checked and written: one space between words, trimmed, secret shapes
 * redacted, or the reason it cannot be a rule. `redacted` counts the values the redactor replaced.
 *
 * WHY the control check comes first: collapsing white space first would join the two lines of a two-line text into one
 * rule, which is a guess about what the model meant. WHY a trailing brace group is refused and not removed: prrdgrep
 * appends the metadata block after the wording, so a group the text ends with would be read as part of that block or
 * become a lint finding, and cutting it would change the wording. WHY redaction is part of this form and not a step at
 * send time: `prrdgrep add` and its double-add guard compare the exact stored string, so the string that is checked must
 * be the string that is written. The redactor runs after the spaces are collapsed, so that it reads the same text on a
 * second pass and the form is stable.
 */
export function normaliseCandidate(raw: string): { text: string; redacted: number } | { refuse: CandidateRefusal } {
  if (CONTROL_OR_LINE_SEPARATOR.test(raw)) return { refuse: 'control-character' }
  const { text, count } = redact(raw.replace(/\p{Zs}+/gu, ' ').trim())
  if (text === '') return { refuse: 'empty' }
  if (endsWithBraceGroup(text)) return { refuse: 'ends-with-brace-group' }
  return { text, redacted: count }
}

/** True when the text is already the stored form: every step after the extraction takes only such a text. */
export function isNormalised(text: string): boolean {
  const normal = normaliseCandidate(text)
  return 'text' in normal && normal.text === text
}

// ---- The Haiku reply (question U1: which model call makes the extraction is behind this one parser)

export const EXTRACTION_FAILURES = ['not-json', 'not-an-array', 'item-not-a-string', ...CANDIDATE_REFUSALS] as const
export type ExtractionFailure = (typeof EXTRACTION_FAILURES)[number]

/**
 * The candidates of one reply, each in its stored form, or why the extraction failed. The reply must be a JSON array of
 * one-line rule texts and nothing else; `[]` is the answer "this draft holds no rule" and adds nothing.
 *
 * WHY nothing is repaired (no code fence removed, no array searched inside prose, no bad item dropped): a reply in any
 * other shape was not understood, and a rule cut out of it would be written as golden, which no agent can remove. One
 * item that cannot be a rule fails the whole reply for the same reason: dropping it would lose a requirement silently.
 */
export function parseExtraction(reply: string): { candidates: string[]; redacted: number } | { failed: ExtractionFailure } {
  let parsed: unknown
  try {
    parsed = JSON.parse(reply)
  } catch {
    return { failed: 'not-json' }
  }
  if (!Array.isArray(parsed)) return { failed: 'not-an-array' }
  const candidates: string[] = []
  let redacted = 0
  for (const item of parsed) {
    if (typeof item !== 'string') return { failed: 'item-not-a-string' }
    const normal = normaliseCandidate(item)
    if ('refuse' in normal) return { failed: normal.refuse }
    candidates.push(normal.text)
    redacted += normal.redacted
  }
  return { candidates, redacted }
}

// ---- The conversion record of one draft (question U4: where the record lives is behind recordName)

export const RECORD_SCHEMA = 1
export const RECORD_SUFFIX = '.conversion.json'
// A conversion that failed is tried again at most this many times in all; after that only a person's command retries it.
export const MAX_ATTEMPTS = 3

export const CANDIDATE_STATES = ['pending', 'checked', 'writing', 'written'] as const
export type CandidateState = (typeof CANDIDATE_STATES)[number]

/**
 * One candidate rule of a draft. `text` is its stored form. `verdict` is what the check found, null until it ran.
 * `rule` is the id of the rule the write produced, null until it landed.
 */
export type Candidate = { text: string; state: CandidateState; verdict: CheckVerdict | null; rule: string | null }

/**
 * The state of the conversion of one draft, kept in a file of its own beside the draft, which is never rewritten.
 * `candidates` is null until the extraction has answered, and `[]` when it found no rule. The record holds no error
 * text: it sits in a folder that is committed and pushed.
 */
export type ConversionRecord = { schema: typeof RECORD_SCHEMA; draft: string; attempts: number; candidates: Candidate[] | null }

/** The file name of a draft's record, beside the draft; undefined for anything that is not a draft id. */
export function recordName(draft: string): string | undefined {
  return isDraftId(draft) ? `${draft}${RECORD_SUFFIX}` : undefined
}

export function newRecord(draft: string): ConversionRecord | Refusal {
  if (!isDraftId(draft)) return { refuse: 'not a draft id' }
  return { schema: RECORD_SCHEMA, draft, attempts: 0, candidates: null }
}

/** What each state must hold, so a record never claims a write without a rule id or a write after a duplicate. */
function isCoherent(candidate: Candidate): boolean {
  if (candidate.state === 'pending') return candidate.verdict === null && candidate.rule === null
  if (candidate.state === 'checked') return candidate.verdict !== null && candidate.rule === null
  if (candidate.state === 'writing') return leadsToWrite(candidate.verdict) && candidate.rule === null
  return leadsToWrite(candidate.verdict) && candidate.rule !== null
}

function candidateOf(value: unknown): Candidate | undefined {
  if (!isObject(value) || !hasExactly(value, ['text', 'state', 'verdict', 'rule'])) return undefined
  const { text, state, rule, verdict: found } = value
  if (typeof text !== 'string' || !isNormalised(text) || !isOneOf(CANDIDATE_STATES, state)) return undefined
  const verdict = found === null ? null : verdictOf(found)
  if (verdict === undefined || (rule !== null && !isRuleId(rule))) return undefined
  const candidate: Candidate = { text, state, verdict, rule }
  return isCoherent(candidate) ? candidate : undefined
}

export const RECORD_ERRORS = ['record-not-json', 'not-a-record', 'unknown-schema', 'other-draft', 'bad-attempts', 'bad-candidates'] as const
export type RecordError = (typeof RECORD_ERRORS)[number]

/**
 * The record a file holds, or why it is not one. `draft` is the id the file is named for.
 *
 * WHY every field is checked and nothing is filled in: the record decides whether a golden rule is written again, so a
 * file that was cut, edited by hand, copied from another draft or written by a later version is an error for a person,
 * never a record with guessed parts.
 */
export function parseRecord(text: string, draft: string): ConversionRecord | { error: RecordError } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { error: 'record-not-json' }
  }
  if (!isObject(parsed) || !hasExactly(parsed, ['schema', 'draft', 'attempts', 'candidates'])) return { error: 'not-a-record' }
  const { schema, draft: named, attempts, candidates: listed } = parsed
  if (schema !== RECORD_SCHEMA) return { error: 'unknown-schema' }
  if (!isDraftId(draft) || named !== draft) return { error: 'other-draft' }
  if (typeof attempts !== 'number' || !Number.isInteger(attempts) || attempts < 0 || attempts > MAX_ATTEMPTS) return { error: 'bad-attempts' }
  if (listed === null) return { schema: RECORD_SCHEMA, draft, attempts, candidates: null }
  if (!Array.isArray(listed)) return { error: 'bad-candidates' }
  const candidates: Candidate[] = []
  for (const item of listed) {
    const candidate = candidateOf(item)
    if (candidate === undefined) return { error: 'bad-candidates' }
    candidates.push(candidate)
  }
  return { schema: RECORD_SCHEMA, draft, attempts, candidates }
}

/** The text of the record file: the keys always in one order, so the same record is always the same bytes. */
export function renderRecord(record: ConversionRecord): string {
  const candidates = record.candidates === null ? null : record.candidates.map((c) => ({ text: c.text, state: c.state, verdict: c.verdict, rule: c.rule }))
  return `${JSON.stringify({ schema: record.schema, draft: record.draft, attempts: record.attempts, candidates }, null, 2)}\n`
}

/** One more attempt at the conversion of this draft, refused once MAX_ATTEMPTS were made. */
export function startAttempt(record: ConversionRecord): ConversionRecord | Refusal {
  if (record.attempts >= MAX_ATTEMPTS) return { refuse: `already tried ${MAX_ATTEMPTS} times` }
  return { ...record, attempts: record.attempts + 1 }
}

/**
 * The record with the candidates of the extraction, each pending. WHY it is refused once the record holds candidates: a
 * second extraction can word a rule differently, and that wording would be judged an updated version of the rule the
 * first run already wrote. A retry reads the stored candidates and never asks the model again.
 */
export function storeCandidates(record: ConversionRecord, texts: readonly string[]): ConversionRecord | Refusal {
  if (record.candidates !== null) return { refuse: 'the record already holds the candidates of this draft' }
  if (!texts.every(isNormalised)) return { refuse: 'a candidate is not in its stored form' }
  return { ...record, candidates: texts.map((text) => ({ text, state: 'pending', verdict: null, rule: null })) }
}

// The one state a candidate may move to from each state. Nothing moves back, nothing skips a state and nothing leaves
// `written`.
const NEXT_STATE: Record<CandidateState, CandidateState | null> = { pending: 'checked', checked: 'writing', writing: 'written', written: null }

/**
 * The candidate after one move, or why the move is refused. To `checked` the verdict of the check is given; to
 * `written` the id of the rule the write produced.
 *
 * WHY `writing` is a state of its own, stored before the PRRD is touched: a run that dies between the write and the
 * record finds the candidate in `writing` and looks the rule up before it writes again. WHY only a verdict that leads
 * to a write may enter it: a duplicate writes nothing, and an uncertain check waits for a person.
 */
export function moveCandidate(candidate: Candidate, to: CandidateState, given: { verdict?: CheckVerdict; rule?: string } = {}): Candidate | Refusal {
  if (NEXT_STATE[candidate.state] !== to) return { refuse: `a candidate cannot move from ${candidate.state} to ${to}` }
  if (to === 'checked') {
    const verdict = verdictOf(given.verdict)
    return verdict === undefined ? { refuse: 'a checked candidate needs the verdict of its check' } : { ...candidate, state: to, verdict }
  }
  if (to === 'writing') {
    return leadsToWrite(candidate.verdict) ? { ...candidate, state: to } : { refuse: 'only a new rule or an earlier version leads to a write' }
  }
  return isRuleId(given.rule) ? { ...candidate, state: to, rule: given.rule } : { refuse: 'a written candidate needs the id of its rule' }
}

// ---- The argument lists of every CLI call. Lists, never a shell string: no value is ever read by a shell.

/** One call of `$.process.run`: the program, its arguments, what it reads on stdin, and how long it may take. */
export type CliCall = { command: string; argv: string[]; stdin?: string; timeoutMs: number }

// The lock of a prrdgrep write can be held by another session for a while, so a write gets longer than a listing
// (figures of the contract consult on TRDD-4JWNJQEE, read in json-io.ts, not measured).
export const PRRDGREP_WRITE_TIMEOUT_MS = 45_000
export const PRRDGREP_LIST_TIMEOUT_MS = 15_000
// Not measured: no run of `rule-check` recorded its duration. One call judges every rule of the PRRD.
export const RULE_CHECK_TIMEOUT_MS = 120_000

// The converter writes golden rules only (the USER's decision 3 of TRDD-N1WOZXB3).
export const RULE_TIER = 'golden'
// The metadata keys that name the draft a rule first came from and the draft that last changed it (question U8: the
// names wait for the USER). SOURCE_DRAFT_KEY must stay equal to PRRD_META_SOURCE_KEY of src/lib/pillar/kinds.ts, which
// the double-add guard of `prrdgrep add` keys on; a hooks module cannot import it, so the name is written twice.
export const SOURCE_DRAFT_KEY = 'source-draft'
export const LAST_DRAFT_KEY = 'last-draft'

/** Where prrdgrep runs: the root of this plugin and the drafts folder of the project, as draftsFolder() gives it. */
export type PrrdgrepPlace = { pluginRoot: string; draftsDir: string }

/**
 * The design folder that holds a drafts folder, for `--design-dir`; undefined when the path is not
 * `<absolute base>/design/requirements-drafts`. WHY it is cut from the drafts folder and not built again from the
 * project: the drafts and the PRRD must be of the same tree, and in a linked worktree that is the main checkout, which
 * draftsFolder() already chose (TRDD-4CMN5E0B).
 */
export function designDirOf(draftsDir: string): string | undefined {
  const before = draftsDir.charAt(draftsDir.length - DRAFTS_FOLDER.length - 1)
  if (!isAbsolutePath(draftsDir) || !draftsDir.endsWith(DRAFTS_FOLDER) || (before !== '/' && before !== '\\')) return undefined
  return draftsDir.slice(0, draftsDir.length - DRAFTS_FOLDER.length + DRAFTS_FOLDER.indexOf('/'))
}

/**
 * A call of this plugin's own launcher. WHY by absolute path and with `--design-dir` always: `prrdgrep` on PATH can be
 * the launcher of another project, and without the flag the tool takes the design folder of the folder it runs in.
 * `rest` must keep every option before the `--` end marker.
 */
function prrdgrepCall(place: PrrdgrepPlace, rest: string[], timeoutMs: number): CliCall | Refusal {
  if (!isAbsolutePath(place.pluginRoot)) return { refuse: 'the plugin root is not an absolute path' }
  const designDir = designDirOf(place.draftsDir)
  if (designDir === undefined) return { refuse: 'the drafts folder is not design/requirements-drafts under an absolute path' }
  const root = place.pluginRoot.endsWith('/') || place.pluginRoot.endsWith('\\') ? place.pluginRoot.slice(0, -1) : place.pluginRoot
  return { command: `${root}/bin/prrdgrep`, argv: ['--design-dir', designDir, ...rest], timeoutMs }
}

/** The rules of the PRRD as one JSON document. No `--limit`: a data consumer must never act on a part of the rules. */
export function prrdgrepListCall(place: PrrdgrepPlace): CliCall | Refusal {
  return prrdgrepCall(place, ['list', '--json'], PRRDGREP_LIST_TIMEOUT_MS)
}

/**
 * The call that adds one candidate as a new golden rule. `user` is the claim that a person is at the keyboard
 * (question U2); it has no default, so every caller says where the claim comes from, and without it prrdgrep refuses a
 * golden rule.
 *
 * WHY the text is ONE token after `--`: before the marker a text that starts with a dash would be read as an option,
 * and prrdgrep joins several text tokens with one space, so only one token is stored byte for byte. WHY both draft
 * keys are written at once: a second write would need `--user` again, and a crash between the two would leave a golden
 * rule that names no draft. `--porcelain` makes stdout the one machine row of the new rule.
 */
export function prrdgrepAddCall(place: PrrdgrepPlace, rule: { text: string; draft: string; user: boolean }): CliCall | Refusal {
  if (!isDraftId(rule.draft)) return { refuse: 'not a draft id' }
  if (!isNormalised(rule.text)) return { refuse: 'the rule text is not in its stored form' }
  const options = [...(rule.user ? ['--user'] : []), '--porcelain', '--meta', `${SOURCE_DRAFT_KEY}:${rule.draft}`, '--meta', `${LAST_DRAFT_KEY}:${rule.draft}`]
  return prrdgrepCall(place, ['add', RULE_TIER, ...options, '--', rule.text], PRRDGREP_WRITE_TIMEOUT_MS)
}

// At or above this confidence a label counts, and at or above CONFLICT_AT a contradiction (the defaults of
// `rule-check`, passed explicitly so that the reader below and the tool judge by the same numbers).
export const MIN_CONFIDENCE = 0.6
export const CONFLICT_AT = 0.6

/** A rule of the PRRD as `prrdgrep list --json` gives it: `text` is its first line, `lines` how many lines it spans. */
export type RuleForCheck = { id: string; text: string; lines: number }

// The classifier profile of llm-ext the check runs on unless the person named another (the main agent's order of
// 2026-12-27): the local decision server, which costs nothing and sends nothing off the machine. llm-ext never starts
// that server; with no server the check gives no answer, and the draft waits (it is never read as new).
export const DEFAULT_PROFILE = 'local-decision'
// A plain profile name: letters, digits, `_` and `-`, not starting with `-`. WHY this narrow: the name goes on a command
// line after `--profile`, and the person types it; anything else could be read as an option or hold a path.
const PROFILE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/

export const isProfileName = (name: unknown): name is string => typeof name === 'string' && PROFILE_NAME_RE.test(name)

/**
 * The call that asks llm-ext whether a candidate duplicates a rule, is a newer version of one, or is new (question U3:
 * one check per candidate, behind this one function and readRuleCheck). `command` is the llm-ext program, by name or
 * by path; `profile` the classifier profile it runs on. The request goes on stdin with the context inside it, because
 * stdin cannot carry both the request and a `--context -` file, and no file is written. `redacted` counts the values
 * the redactor replaced in the rule texts and the context.
 *
 * WHY `--json` and no `--strict_exit`: only the JSON form is one parseable document, and every answered run must exit
 * 0 so that the outcome is read from the document. WHY the texts are redacted again here: this is where they leave
 * the machine, and a rule typed by hand into the PRRD was never redacted. The phrase is not: it must already be in
 * its stored form, which is redacted. WHY no rule is no call: `rule-check` needs at least one rule, and against an
 * empty PRRD every candidate is new without asking an outside model. WHY `--profile` always: without it llm-ext takes
 * its active classifier profile, which can be a remote one that costs money.
 */
export function ruleCheckCall(command: string, phrase: string, rules: readonly RuleForCheck[], context: string, profile: string): (CliCall & { redacted: number }) | Refusal {
  if (command === '') return { refuse: 'no llm-ext program is named' }
  if (!isProfileName(profile)) return { refuse: 'the classifier profile is not a plain profile name' }
  if (!isNormalised(phrase)) return { refuse: 'the phrase is not in its stored form' }
  if (rules.length === 0) return { refuse: 'there is no rule to check against' }
  if (!rules.every((rule) => isRuleId(rule.id))) return { refuse: 'a rule id is not a PRRD rule id' }
  if (new Set(rules.map((rule) => rule.id)).size !== rules.length) return { refuse: 'two rules have the same id' }
  let redacted = 0
  const clean = (text: string): string => {
    const redaction = redact(text)
    redacted += redaction.count
    return redaction.text
  }
  const request = { phrase, rules: rules.map((rule) => ({ id: rule.id, text: clean(rule.text) })), ...(context === '' ? {} : { context: clean(context) }) }
  const argv = ['classify', 'rule-check', '--json', '--profile', profile, '--min_confidence', String(MIN_CONFIDENCE), '--conflict', String(CONFLICT_AT)]
  return { command, argv, stdin: JSON.stringify(request), timeoutMs: RULE_CHECK_TIMEOUT_MS, redacted }
}

// The exits of llm-ext that mean the classifier gave no answer (the main agent's ruling of 2026-12-27): 3 a missing or
// refused key, 5 no decision server or a request that failed, 124 llm-ext's own time limit, and 1 when the profile was
// refused (an unknown profile, or one whose type the action does not take: the two messages llm-ext 14.7.18 prints).
// WHY only these: they say that the classifier could not judge, not that the request was wrong, so the drafts queued
// behind would meet the same; any other exit is a failure of this request. Both count as an attempt after a good ping.
const REFUSED_PROFILE_RE = /does not accept profile|unknown profile/

export function isNoAnswer(exitCode: number, stderr: string): boolean {
  return exitCode === 3 || exitCode === 5 || exitCode === 124 || (exitCode === 1 && REFUSED_PROFILE_RE.test(stderr))
}

// Not measured: how long `classify ping` takes against a decision server that answers slowly.
export const PING_TIMEOUT_MS = 60_000

/**
 * The call that asks whether the classifier answers at all, before a run takes any draft (the main agent's ruling of
 * 2026-12-27): a classifier that stays down then costs one call per session start, not one failed run per draft.
 *
 * WHY the real ping on DEFAULT_PROFILE and `--no-call` on any other: the local decision server answers the ping's
 * question for free, and `--no-call` would ask it nothing; on a remote profile the question is a paid one, so only the
 * free key check runs there (classify.md of llm-ext 14.7.18, `--no_call`).
 */
export function pingCall(command: string, profile: string): CliCall | Refusal {
  if (command === '') return { refuse: 'no llm-ext program is named' }
  if (!isProfileName(profile)) return { refuse: 'the classifier profile is not a plain profile name' }
  return { command, argv: ['classify', 'ping', '--profile', profile, ...(profile === DEFAULT_PROFILE ? [] : ['--no-call'])], timeoutMs: PING_TIMEOUT_MS }
}

// ---- Reading the result of a check

// A draft larger than this is not converted by itself: it is never cut to fit, a person decides. Not measured.
export const MAX_CONVERT_BYTES = 64 * 1024

/** The verdict of a draft that is over the size cap, before anything of it is sent; undefined when it fits. */
export function overCapVerdict(draftText: string): CheckVerdict | undefined {
  return new TextEncoder().encode(draftText).length > MAX_CONVERT_BYTES ? { kind: 'uncertain', why: 'draft-over-cap', rules: [] } : undefined
}

/** How one `rule-check` call ended, as `$.process.run` reports it. */
export type CheckRun = { exitCode: number; stdout: string; truncated: boolean }

export const CHECK_FAILURES = ['cut-output', 'exit', 'check-not-json', 'stopped', 'no-decision', 'bad-decision', 'unknown-rule', 'counts-do-not-add-up', 'outcome-mismatch'] as const
export type CheckFailure = (typeof CHECK_FAILURES)[number]

const OUTCOMES = ['duplicate', 'updated_version', 'new', 'uncertain'] as const
const RELATIONS = ['duplicate', 'updated_version', 'new'] as const
type Relation = (typeof RELATIONS)[number]
type Judged = { id: string; label: Relation | null; confidence: number | null }

function judgedOf(value: unknown): Judged | undefined {
  if (!isObject(value)) return undefined
  const { id, label, confidence } = value
  if (typeof id !== 'string' || (label !== null && !isOneOf(RELATIONS, label))) return undefined
  if (confidence !== null && !(typeof confidence === 'number' && confidence >= 0 && confidence <= 1)) return undefined
  return { id, label, confidence }
}

/**
 * What one `rule-check --json` run found for a candidate against the rules that were sent, or why the run gives no
 * answer. A failure is never one of the four verdicts and a failed check writes nothing.
 *
 * WHY the outcome of the tool is never taken alone: on the USER's own example the earlier version of the rule came
 * back as a candidate labelled `new` below the confidence limit (the run of 2026-11-18 on the card), so "new" holds
 * only when NO rule is left as a candidate. The reader counts again from the candidates with MIN_CONFIDENCE: it
 * requires that every id is one that was sent, that the candidates and the confident news add up to the rules sent,
 * and that its own count gives the outcome the tool printed; any difference is a failure, not a choice between the
 * two. A conflict, an ambiguity or a rule with no answer goes to a person whatever the outcome says.
 *
 * WHY a decisive verdict about a rule that spans several lines is uncertain: the check saw only its first line
 * (`lines` of `prrdgrep list --json`), so the verdict rests on a cut wording, and a merge would leave the old
 * continuation lines under a rewritten first line (open design point 4 of the card).
 */
export function readRuleCheck(run: CheckRun, rules: readonly RuleForCheck[]): CheckVerdict | { failed: CheckFailure } {
  // A cut document can still parse, as a shorter one; and any exit but 0 means the run did not finish as asked.
  if (run.truncated) return { failed: 'cut-output' }
  if (run.exitCode !== 0) return { failed: 'exit' }
  let parsed: unknown
  try {
    parsed = JSON.parse(run.stdout)
  } catch {
    return { failed: 'check-not-json' }
  }
  if (!isObject(parsed)) return { failed: 'check-not-json' }
  // A run stopped by a budget or a timeout did not send every rule. By the reference such a run never exits 0; the
  // field is read anyway, because a stopped run must never be read as "nothing else matched".
  const { stopped, decision } = parsed
  if (stopped !== undefined && stopped !== null && stopped !== false && stopped !== '') return { failed: 'stopped' }
  if (!isObject(decision)) return { failed: 'no-decision' }
  const { outcome, rule_id: ruleId, ambiguous, conflict, unanswered, candidates, confident_new_count: confidentNew } = decision
  if (!isOneOf(OUTCOMES, outcome) || (ruleId !== null && typeof ruleId !== 'string')) return { failed: 'bad-decision' }
  if (typeof ambiguous !== 'boolean' || typeof conflict !== 'boolean') return { failed: 'bad-decision' }
  if (!Array.isArray(unanswered) || !unanswered.every((id): id is string => typeof id === 'string')) return { failed: 'bad-decision' }
  if (!Array.isArray(candidates) || typeof confidentNew !== 'number' || !Number.isInteger(confidentNew) || confidentNew < 0) return { failed: 'bad-decision' }
  const judged: Judged[] = []
  for (const candidate of candidates) {
    const one = judgedOf(candidate)
    if (one === undefined) return { failed: 'bad-decision' }
    judged.push(one)
  }
  const sent = new Map(rules.map((rule) => [rule.id, rule]))
  const ids = judged.map((one) => one.id)
  if ([...ids, ...unanswered, ...(ruleId === null ? [] : [ruleId])].some((id) => !sent.has(id))) return { failed: 'unknown-rule' }
  if (new Set(ids).size !== ids.length) return { failed: 'unknown-rule' }
  // `candidates` holds every rule that is not a confident new, so with the count of those it is all the rules sent.
  if (judged.length + confidentNew !== rules.length) return { failed: 'counts-do-not-add-up' }

  const confident = (label: Relation): string[] =>
    judged.filter((one) => one.label === label && one.confidence !== null && one.confidence >= MIN_CONFIDENCE).map((one) => one.id)
  const duplicates = confident('duplicate')
  const earlier = confident('updated_version')
  // The outcome rules of the reference, in its order: a rule with no answer, a confident duplicate, a confident
  // updated version, every rule a confident new, else uncertain.
  const counted = unanswered.length > 0 ? 'uncertain' : duplicates.length > 0 ? 'duplicate' : earlier.length > 0 ? 'updated_version' : judged.length === 0 ? 'new' : 'uncertain'
  // The ONE shape the reference leaves open: every rule that stayed a candidate is a confident `new` the phrase
  // contradicts. By rule 3 every rule is then a confident new, yet those rules are listed as candidates, so the tool
  // may print `new` or `uncertain`. WHY only this shape: any other difference between the outcome and the recount
  // (a duplicate printed beside a rule with no answer, a `new` beside a weak label) is a contradiction of the tool
  // and must stay a failure, not be shown to a person as a doubt.
  const onlyContradictedNew = conflict && unanswered.length === 0 && judged.length > 0 && confident('new').length === judged.length
  if (counted !== outcome && !(onlyContradictedNew && outcome === 'new')) return { failed: 'outcome-mismatch' }
  const matched = counted === 'duplicate' ? duplicates : counted === 'updated_version' ? earlier : undefined
  if (matched === undefined ? ruleId !== null : ruleId === null || !matched.includes(ruleId)) return { failed: 'outcome-mismatch' }

  const uncertain = (why: UncertainWhy, about: string[]): CheckVerdict => ({ kind: 'uncertain', why, rules: about })
  if (unanswered.length > 0) return uncertain('unanswered', [...new Set([...ids, ...unanswered])])
  if (conflict) return uncertain('conflict', ids)
  if (ruleId === null) return counted === 'new' ? { kind: 'new' } : uncertain('no-confident-label', ids)
  if (counted === 'updated_version' && (ambiguous || earlier.length > 1)) return uncertain('ambiguous', earlier)
  if ((sent.get(ruleId)?.lines ?? 1) !== 1) return uncertain('multi-line-rule', [ruleId])
  return { kind: counted === 'duplicate' ? 'duplicate' : 'earlier-version', rule: ruleId }
}

// ---- Two more moves of a candidate (increment 4): a check run again, and a candidate handed to a person

/**
 * The candidate, `checked`, with the verdict of a check run again. WHY a checked candidate may be checked again, though
 * nothing else moves back: no write has happened while it is `checked`, and a verdict stored by an earlier run was given
 * against the rules of that moment; a write must rest on a check of the rules as they are now (nextStep). From `writing`
 * only when the caller has seen that no write landed: a merge that adds nothing to its rule is then a duplicate.
 */
export function recheck(candidate: Candidate, verdict: CheckVerdict): Candidate | Refusal {
  if (candidate.state !== 'checked' && candidate.state !== 'writing') return { refuse: `a ${candidate.state} candidate cannot be checked again` }
  const checked = verdictOf(verdict)
  return checked === undefined ? { refuse: 'a checked candidate needs the verdict of its check' } : { ...candidate, state: 'checked', verdict: checked }
}

/**
 * The candidate held for a person: `checked`, with an uncertain verdict that names why and the rules to look at. From
 * `writing` only when the caller has seen that no write landed (the rule is not the one the write would have made).
 * WHY this one move back from `writing`: a candidate left there would be written again at every run against a rule that
 * someone else changed in the meantime.
 */
export function toPerson(candidate: Candidate, why: UncertainWhy, rules: readonly string[]): Candidate | Refusal {
  if (candidate.state !== 'checked' && candidate.state !== 'writing') return { refuse: `a ${candidate.state} candidate cannot be handed to a person` }
  const verdict = verdictOf({ kind: 'uncertain', why, rules: [...rules] })
  return verdict === undefined ? { refuse: 'not a reason of this file or not rule ids' } : { ...candidate, state: 'checked', verdict }
}

/**
 * The verdict the converter acts on. WHY an earlier version of a silver rule waits for a person: the merge would put a
 * requirement of the USER into a rule an agent derived, and only the USER makes a rule golden. A duplicate of a silver
 * rule writes nothing, like any duplicate.
 */
export function settleVerdict(verdict: CheckVerdict): CheckVerdict {
  return verdict.kind === 'earlier-version' && verdict.rule.startsWith('S') ? { kind: 'uncertain', why: 'silver-rule', rules: [verdict.rule] } : verdict
}

// ---- What to do next for a draft, and what its record says

export type Step = { do: 'extract' } | { do: 'check'; index: number } | { do: 'write'; index: number } | { do: 'done' }

/**
 * The next thing to do for a record, in candidate order. `fresh` holds the indexes of the candidates checked in this run.
 *
 * WHY one candidate is checked and written before the next is checked: the next check then reads the rule the one
 * before added, so two candidates of one draft that say the same thing give one rule (the consult: "each candidate is
 * also checked against the rules written earlier in the same run"). WHY a verdict stored by an earlier run is checked
 * again before a write: the PRRD may have changed since. A duplicate, a written candidate and one that waits for a
 * person need nothing more.
 */
export function nextStep(record: ConversionRecord, fresh: ReadonlySet<number>): Step {
  if (record.candidates === null) return { do: 'extract' }
  for (const [index, candidate] of record.candidates.entries()) {
    if (candidate.state === 'pending') return { do: 'check', index }
    if (candidate.state === 'writing') return { do: 'write', index }
    if (candidate.state === 'checked' && leadsToWrite(candidate.verdict)) return fresh.has(index) ? { do: 'write', index } : { do: 'check', index }
  }
  return { do: 'done' }
}

/** Why a draft waits for a person: the reason of a check, or `attempts` when MAX_ATTEMPTS runs did not finish it. */
export type PersonWhy = UncertainWhy | 'attempts'

/**
 * What the record of one draft says (the main agent's four states: waiting, converted with its rule numbers, no rule,
 * waits for a person). `added` and `updated` are the ids the writes produced, `duplicates` the rules a candidate was
 * already in, `rules` the ids a person should look at.
 */
export type DraftStatus =
  | { kind: 'waiting' }
  | { kind: 'no-rule' }
  | { kind: 'converted'; added: string[]; updated: string[]; duplicates: string[] }
  | { kind: 'person'; whys: PersonWhy[]; rules: string[]; added: string[]; updated: string[] }

export function draftStatus(record: ConversionRecord): DraftStatus {
  const candidates = record.candidates ?? []
  const added = candidates.filter((c) => c.state === 'written' && c.verdict?.kind === 'new').map((c) => c.rule ?? '')
  const updated = candidates.filter((c) => c.state === 'written' && c.verdict?.kind === 'earlier-version').map((c) => c.rule ?? '')
  if (nextStep(record, new Set()).do !== 'done') {
    return record.attempts >= MAX_ATTEMPTS ? { kind: 'person', whys: ['attempts'], rules: [], added, updated } : { kind: 'waiting' }
  }
  const held = candidates.flatMap((c) => (c.verdict?.kind === 'uncertain' ? [c.verdict] : []))
  if (held.length > 0) {
    return { kind: 'person', whys: [...new Set(held.map((v) => v.why))], rules: [...new Set(held.flatMap((v) => v.rules))], added, updated }
  }
  if (candidates.length === 0) return { kind: 'no-rule' }
  const duplicates = candidates.flatMap((c) => (c.verdict?.kind === 'duplicate' ? [c.verdict.rule] : []))
  return { kind: 'converted', added, updated, duplicates: [...new Set(duplicates)] }
}

const PERSON_WORDS: Readonly<Record<PersonWhy, string>> = {
  'no-confident-label': 'the check gave no confident answer',
  ambiguous: 'more than one rule looks like its earlier version',
  conflict: 'it contradicts a rule',
  unanswered: 'the check did not answer for every rule',
  'multi-line-rule': 'the rule spans several lines',
  'draft-over-cap': `the draft is larger than ${MAX_CONVERT_BYTES / 1024} KiB`,
  'silver-rule': 'its earlier version is a silver rule',
  'rule-changed': 'the rule changed before the write',
  'redacted-rule': 'the rule holds a value the redactor masks',
  attempts: `${MAX_ATTEMPTS} runs did not finish it`,
}

/** The one line a person reads about a draft: which rules were written, or what waits for them and why. */
export function statusLine(draft: string, status: DraftStatus): string {
  const head = `requirements-converter: draft ${isDraftId(draft) ? draft : NOT_LOGGED}`
  const written = (added: string[], updated: string[]): string[] => [
    ...(added.length > 0 ? [`added ${added.join(', ')}`] : []),
    ...(updated.length > 0 ? [`updated ${updated.join(', ')}`] : []),
  ]
  if (status.kind === 'waiting') return `${head} waits to be converted.`
  if (status.kind === 'no-rule') return `${head} holds no rule; nothing was written.`
  if (status.kind === 'converted') {
    const parts = [...written(status.added, status.updated), ...(status.duplicates.length > 0 ? [`already in the PRRD: ${status.duplicates.join(', ')}`] : [])]
    return `${head} converted: ${parts.join('; ')}.`
  }
  const look = status.rules.length > 0 ? `; look at ${status.rules.join(', ')}` : ''
  const done = written(status.added, status.updated)
  const retry = status.whys.includes('attempts') ? `; /requirements-convert ${isDraftId(draft) ? draft : '<draft-id>'} tries again` : ''
  return `${head} waits for a person: ${status.whys.map((why) => PERSON_WORDS[why]).join('; ')}${look}${retry}.${done.length > 0 ? ` Written: ${done.join('; ')}.` : ''}`
}

/**
 * How a stopped draft can be tried again, as it stands when it stopped: `atStart` when its record says it waits and the
 * auto function is on (the resume at the next session start takes it), `byHand` when the conversion by hand is on.
 */
export type Retry = { atStart: boolean; byHand: boolean }

/**
 * The line of a run that stopped before the draft was finished: nothing more is written, why, and how it is tried
 * again. WHY the way out is given by `retry` and never as a fixed text: with the auto function off, the attempts used
 * up or no record, the next session start takes nothing, and the line must not say it does.
 */
export function stoppedLine(draft: string, why: string, retry: Retry): string {
  const id = isDraftId(draft) ? draft : '<draft-id>'
  const again = retry.atStart
    ? retry.byHand
      ? `it is tried again at the next session start or with /requirements-convert ${id}`
      : 'it is tried again at the next session start'
    : retry.byHand
      ? `/requirements-convert ${id} tries it again`
      : `it is tried again only when a person turns the conversion by hand on (/requirements-convert on) and runs /requirements-convert ${id}`
  return `requirements-converter: the conversion of draft ${isDraftId(draft) ? draft : NOT_LOGGED} stopped: ${why}. The draft stays saved and nothing more was written; ${again}.`
}

/**
 * The toast of a draft that waits for a person or whose run stopped. WHY short and not the line itself: a toast is cut
 * to a few hundred characters (maskedLine), and a cut list of rule ids would name the wrong ones; the whole line is in
 * the transcript and in /requirements-convert status.
 */
export function toastLine(draft: string, kind: 'person' | 'stopped'): string {
  const id = isDraftId(draft) ? draft : NOT_LOGGED
  return kind === 'person' ? `requirements-converter: draft ${id} waits for you; the transcript and /requirements-convert status say why.` : `requirements-converter: the conversion of draft ${id} stopped; the transcript says why.`
}

// ---- The draft as the converter reads it

/** What the converter reads of a saved draft: its id, its session and the message as the draft stores it. */
export type DraftFile = { id: string; session: string; text: string }

export const DRAFT_REFUSALS = ['no-frontmatter', 'bad-field', 'other-id', 'incomplete', 'empty'] as const
export type DraftRefusal = (typeof DRAFT_REFUSALS)[number]

/**
 * The draft a file holds (renderDraft of ../requirements-drafts/logic.ts), or why the converter may not send it. `id` is
 * the id the file is named for.
 *
 * WHY a file that was not written to its end is refused: its message may be cut, and a cut requirement would be written
 * as a whole golden rule. WHY every frontmatter value must read as a JSON string: renderDraft writes them so, and a file
 * edited by hand into another shape is for a person to read, not for the converter to send. WHY the last end line
 * closes the message: a message may quote the end line itself.
 */
export function parseDraft(file: string, id: string): DraftFile | { refuse: DraftRefusal } {
  if (!file.startsWith('---\n')) return { refuse: 'no-frontmatter' }
  const close = file.indexOf('\n---\n', 3)
  if (close < 0) return { refuse: 'no-frontmatter' }
  const fields = new Map<string, string>()
  for (const line of file.slice(4, close).split('\n')) {
    const colon = line.indexOf(': ')
    if (colon <= 0) return { refuse: 'bad-field' }
    let value: unknown
    try {
      value = JSON.parse(line.slice(colon + 2))
    } catch {
      return { refuse: 'bad-field' }
    }
    if (typeof value !== 'string') return { refuse: 'bad-field' }
    fields.set(line.slice(0, colon), value)
  }
  if (!isDraftId(id) || fields.get('id') !== id) return { refuse: 'other-id' }
  if (!draftIsComplete(file)) return { refuse: 'incomplete' }
  const body = file.slice(close + '\n---\n'.length)
  const text = body.slice(0, body.lastIndexOf(END_LINE)).replace(/^\n/, '').trimEnd()
  if (text.trim() === '') return { refuse: 'empty' }
  return { id, session: fields.get('session') ?? '', text }
}

// ---- The context: the drafts the same session marked before

// The USER (2026-11-03): "the previous 2 or 3 prompts that the user marked as to be saved as requirements". Three, the
// larger number, so a rule told in three parts reaches the model whole.
export const CONTEXT_DRAFTS = 3
// How many earlier drafts of the folder are read at most to find them: a folder of a long project holds hundreds, and
// a draft of the same session is among the latest ones.
export const CONTEXT_SCAN = 30

/** The moment a draft id names, in milliseconds since the epoch: its local stamp less its offset. */
export function draftStampMs(id: string): number | undefined {
  const m = /^(\d{4})(\d{2})(\d{2})_(\d{2})(\d{2})(\d{2})([+-])(\d{2})(\d{2})-[0-9a-f]{12}$/.exec(id)
  if (m === null) return undefined
  const n = m.slice(1).map(Number)
  const [y = 0, mo = 0, d = 0, h = 0, mi = 0, s = 0] = n
  const offset = ((n[7] ?? 0) * 60 + (n[8] ?? 0)) * (m[7] === '+' ? 1 : -1)
  return Date.UTC(y, mo - 1, d, h, mi, s) - offset * 60_000
}

/**
 * The ids of the drafts of a folder listing that were saved before `target`, latest first, at most CONTEXT_SCAN: the
 * files the converter reads to find the context. A name that is not `<draft-id>.md` is no draft.
 */
export function earlierDraftIds(names: readonly string[], target: string): string[] {
  const at = draftStampMs(target)
  if (at === undefined) return []
  return names
    .filter((name) => name.endsWith('.md') && isDraftId(name.slice(0, -'.md'.length)))
    .map((name) => name.slice(0, -'.md'.length))
    .map((id) => ({ id, ms: draftStampMs(id) ?? Number.POSITIVE_INFINITY }))
    .filter((draft) => draft.ms < at)
    .sort((a, b) => b.ms - a.ms || (a.id < b.id ? 1 : -1))
    .slice(0, CONTEXT_SCAN)
    .map((draft) => draft.id)
}

/**
 * The context of `target`: up to CONTEXT_DRAFTS drafts of the same session saved before it, oldest first.
 *
 * WHY the order they were saved in and not the order the messages were sent, which the USER asked for: a draft does not
 * store the place of its message in the conversation (increment 8 of the card), so the time of the save is the only
 * order the files hold. WHY the same session only: a draft of another conversation is not what the person was saying.
 * A draft with no session gets no context.
 */
export function contextOf(target: DraftFile, others: readonly DraftFile[]): DraftFile[] {
  const at = draftStampMs(target.id)
  if (at === undefined || target.session === '') return []
  return others
    .filter((other) => other.id !== target.id && other.session === target.session && (draftStampMs(other.id) ?? at) < at)
    .sort((a, b) => (draftStampMs(a.id) ?? 0) - (draftStampMs(b.id) ?? 0))
    .slice(-CONTEXT_DRAFTS)
}

// ---- The two model calls (question U1: a $.model.complete call with no tools stands for the Haiku subagent)

export const EXTRACT_MODEL = 'haiku'
// A reply is a JSON array of one-line rules; a long design can give dozens of them.
export const EXTRACT_MAX_TOKENS = 4096
export const MERGE_MAX_TOKENS = 1024
// Not measured: the time of one Haiku call on a long draft. The call is made outside every hook budget.
export const MODEL_TIMEOUT_MS = 120_000

/** One $.model.complete request. `system` is one block marked for the prompt cache: it is the same on every call. */
export type ModelAsk = { model: string; system: Array<{ text: string; cache: true }>; prompt: Array<{ text: string }>; maxTokens: number; timeoutMs: number }

// The USER's orders for the breaking up of a draft (2026-11-03 and 2026-11-19, quoted on TRDD-N1WOZXB3), as rules for
// the model. WHY each line is a rule of its own: a later change of one order changes one line.
export const EXTRACTION_SYSTEM = [
  "You turn a message that a person marked as a requirement draft into requirement rules for the project's rules document.",
  'The input is JSON. "message" is the marked message. "earlier" holds up to three messages the same person marked before it, oldest first, as context.',
  'Rules for your reply:',
  '1. Take rules only from "message". Use "earlier" only to understand it, for example when "message" completes or changes a rule an earlier message began. Never repeat a rule that only an earlier message states.',
  '2. A message can hold no rule: small talk, a question, an instruction about the current conversation or work (such as "write a TRDD", "rebuild it", "open the site"), an opinion, code or a log. Then reply [].',
  '3. Find each requirement wherever it stands, also inside long unrelated text, code or instructions.',
  '4. Each separate requirement becomes its own rule, also when the message joins several with "and ... and also ...". Keep together the steps of one operation on one subject.',
  '5. Each rule is atomic, specific and testable: an agent must be able to check its own work against it. Write it as a requirement ("The X must ...") or as a definition of properties, attributes or measures ("The X is ...", "The X has ...").',
  '6. Correct typos and grammar and improve the wording, but never add a requirement, a value or a detail the person did not state. Keep the numbers, names, paths, file references, examples and limits the person gave. A design given only as boundaries or use cases becomes rules about those boundaries and use cases.',
  '7. One line per rule: no line break, no list mark, no number, and no text in braces at its end. Short enough to be compared with one other rule, at most about 300 characters, and never cut to a fragment.',
  '8. Text shown as [REDACTED:...] stays exactly as written.',
  'Reply with a JSON array of strings, one string per rule, and nothing else: no prose and no code fence. Reply [] when the message holds no rule.',
].join('\n')

// The USER's order for an earlier version (2026-11-04): "Note that the form of the preexisting rule is always the one
// preserved when possible."
export const MERGE_SYSTEM = [
  'You update one existing requirement rule with a newer version of it.',
  'The input is JSON. "rule" is the existing rule. "newer" is a newer version of the same rule: it changes, extends or replaces part of it.',
  'Write the updated rule: keep the wording, the order and the form of "rule" wherever "newer" does not change them, and add or change only what "newer" adds or changes.',
  'Never drop a part of "rule" that "newer" does not replace, and never add anything that neither of them states.',
  'One line: no line break, no list mark, no number, and no text in braces at its end. Text shown as [REDACTED:...] stays exactly as written.',
  'Reply with the updated rule as one JSON string, and nothing else.',
].join('\n')

/**
 * The request that breaks a draft into candidate rules. WHY the texts are redacted again here: this is where they leave
 * the machine, and a draft edited by hand after the save was never redacted. WHY one JSON document: a message can hold
 * anything, a closing mark of a hand-made wrapper among it, and JSON escapes it all. `redacted` counts what the
 * redactor replaced.
 */
export function extractionAsk(draft: string, context: readonly string[]): ModelAsk & { redacted: number } {
  let redacted = 0
  const clean = (text: string): string => {
    const redaction = redact(text)
    redacted += redaction.count
    return redaction.text
  }
  const input = { earlier: context.map(clean), message: clean(draft) }
  return { model: EXTRACT_MODEL, system: [{ text: EXTRACTION_SYSTEM, cache: true }], prompt: [{ text: JSON.stringify(input) }], maxTokens: EXTRACT_MAX_TOKENS, timeoutMs: MODEL_TIMEOUT_MS, redacted }
}

/** The request that merges a candidate into the earlier version of its rule. Both texts are already redacted. */
export function mergeAsk(rule: string, newer: string): ModelAsk {
  return { model: EXTRACT_MODEL, system: [{ text: MERGE_SYSTEM, cache: true }], prompt: [{ text: JSON.stringify({ rule, newer }) }], maxTokens: MERGE_MAX_TOKENS, timeoutMs: MODEL_TIMEOUT_MS }
}

export const MERGE_FAILURES = ['merge-not-json', 'merge-not-a-string', ...CANDIDATE_REFUSALS] as const
export type MergeFailure = (typeof MERGE_FAILURES)[number]

/**
 * The merged rule of one reply, in the stored form of a candidate, or why the merge failed. WHY nothing is repaired:
 * the text replaces a golden rule, so a reply in any other shape was not understood (as for parseExtraction).
 */
export function parseMerge(reply: string): { text: string } | { failed: MergeFailure } {
  let parsed: unknown
  try {
    parsed = JSON.parse(reply)
  } catch {
    return { failed: 'merge-not-json' }
  }
  if (typeof parsed !== 'string') return { failed: 'merge-not-a-string' }
  const normal = normaliseCandidate(parsed)
  return 'refuse' in normal ? { failed: normal.refuse } : { text: normal.text }
}

// ---- The rules of the PRRD as `prrdgrep list --json` gives them

/** One rule as the converter reads it: `text` is its first line, `line` where it is declared in `path`. */
export type ListedRule = { id: string; text: string; lines: number; line: number; path: string; meta: Readonly<Record<string, string>> }

export const LIST_FAILURES = ['list-cut-output', 'list-exit', 'list-not-json', 'bad-list'] as const
export type ListFailure = (typeof LIST_FAILURES)[number]

const isCount = (value: unknown, least: number): value is number => typeof value === 'number' && Number.isInteger(value) && value >= least

function listedRuleOf(value: unknown): ListedRule | undefined {
  if (!isObject(value)) return undefined
  const { id, text, lines, line, path: where, meta } = value
  if (!isRuleId(id) || typeof text !== 'string' || !isCount(lines, 1) || !isCount(line, 1) || typeof where !== 'string' || !isObject(meta)) return undefined
  if (!Object.values(meta).every((entry) => typeof entry === 'string')) return undefined
  return { id, text, lines, line, path: where, meta: meta as Record<string, string> }
}

/**
 * Every rule of the PRRD, or why the listing gives none. WHY exit 0 only: exit 3 is a partial answer (a refused file),
 * and a check against part of the rules could call a duplicate new. WHY a repeated id fails the listing: rule-check
 * refuses it, and a PRRD in that state is for a person.
 */
export function readRuleList(run: CheckRun): { rules: ListedRule[] } | { failed: ListFailure } {
  if (run.truncated) return { failed: 'list-cut-output' }
  if (run.exitCode !== 0) return { failed: 'list-exit' }
  let parsed: unknown
  try {
    parsed = JSON.parse(run.stdout)
  } catch {
    return { failed: 'list-not-json' }
  }
  if (!isObject(parsed) || parsed.schema !== 1 || !Array.isArray(parsed.records)) return { failed: 'bad-list' }
  const rules: ListedRule[] = []
  for (const record of parsed.records) {
    const rule = listedRuleOf(record)
    if (rule === undefined) return { failed: 'bad-list' }
    rules.push(rule)
  }
  if (new Set(rules.map((rule) => rule.id)).size !== rules.length) return { failed: 'bad-list' }
  return { rules }
}

export const ruleForCheck = (rule: ListedRule): RuleForCheck => ({ id: rule.id, text: rule.text, lines: rule.lines })

/** The number and the version of a rule id, and its tier letter. */
function partsOf(id: string): { tier: string; number: number; version: number } | undefined {
  if (!isRuleId(id)) return undefined
  const [number = '', version = ''] = id.slice(1).split('.')
  return { tier: id.charAt(0), number: Number(number), version: Number(version) }
}

/** The rule that carries the number of `id` now, whatever its version: numbers are unique across both tiers. */
export function ruleByNumber(rules: readonly ListedRule[], id: string): ListedRule | undefined {
  const wanted = partsOf(id)
  return wanted === undefined ? undefined : rules.find((rule) => partsOf(rule.id)?.number === wanted.number)
}

/** The id of the next version of a rule: G2.1 gives G2.2. */
export function bumpedId(id: string): string | undefined {
  const parts = partsOf(id)
  return parts === undefined ? undefined : `${parts.tier}${parts.number}.${parts.version + 1}`
}

/** True when `now` is a later version of the rule `was` names, as an edit of the converter makes it. */
export const isLaterVersion = (now: string, was: string): boolean => {
  const a = partsOf(now)
  const b = partsOf(was)
  return a !== undefined && b !== undefined && a.number === b.number && a.version > b.version
}

/**
 * The golden rule an add of this candidate made, by the key of the double-add guard of prrdgrep add: the source draft
 * and the wording. A run that died during the add, or an add whose answer was not one row, finds its rule here.
 */
export function findAdded(rules: readonly ListedRule[], draft: string, text: string): string | undefined {
  return rules.find((rule) => rule.id.startsWith('G') && rule.meta[SOURCE_DRAFT_KEY] === draft && rule.text === text)?.id
}

/**
 * The id of the rule `add --porcelain` reports, or undefined when the answer is anything but exit 0 with one row of a
 * new golden rule (path, id, line, zone, TAB-separated). WHY every other answer is unknown and not a failure: the add
 * may have landed, so the caller looks the rule up (findAdded) before it decides.
 */
export function readAddRow(run: CheckRun): string | undefined {
  if (run.truncated || run.exitCode !== 0) return undefined
  const rows = run.stdout.split('\n').filter((row) => row !== '')
  if (rows.length !== 1) return undefined
  const fields = (rows[0] ?? '').split('\t')
  const id = fields[1]
  return fields.length === 4 && isRuleId(id) && id.startsWith('G') && id.endsWith('.1') ? id : undefined
}

// ---- The merge of an earlier version: one locked edit of prrdgrep

/** The call that prints the numbered lines of a PRRD document ("N<TAB>text" each), to read a rule's line as written. */
export function prrdgrepShowPathCall(place: PrrdgrepPlace, rule: ListedRule): CliCall | Refusal {
  const designDir = designDirOf(place.draftsDir)
  if (designDir === undefined) return { refuse: 'the drafts folder is not design/requirements-drafts under an absolute path' }
  // WHY no `..` and no absolute path: the file must be one of the PRRD corpus of this design folder.
  if (rule.path === '' || rule.path.startsWith('/') || rule.path.split(/[\\/]/).includes('..')) return { refuse: 'the rule is not in a document of this PRRD' }
  return prrdgrepCall(place, ['show', '--path', `${designDir}/requirements/${rule.path}`], PRRDGREP_LIST_TIMEOUT_MS)
}

/** The text of line `line` in the output of prrdgrepShowPathCall, or undefined when the run or the line is not there. */
export function lineOf(run: CheckRun, line: number): string | undefined {
  if (run.truncated || run.exitCode !== 0) return undefined
  const prefix = `${line}\t`
  const rows = run.stdout.split('\n').filter((row) => row.startsWith(prefix))
  return rows.length === 1 ? (rows[0] ?? '').slice(prefix.length).replace(/\r$/, '') : undefined
}

// The metadata block at the end of a rule line (PRRD_META_TAIL_RE of src/lib/pillar/kinds.ts, restated: a hooks module
// cannot import from src/): at least one blank, then `{key:value, key:value}`, then nothing but white space.
const META_ENTRY = '[a-z][a-z0-9-]*:[^\\s,{}]+'
const META_TAIL_RE = new RegExp(`^([ \\t]+)\\{(${META_ENTRY}(?:, *${META_ENTRY})*)\\}\\s*$`)

/**
 * The edit that writes the merged wording of an earlier version in ONE locked write of prrdgrep: the version raised by
 * one, the wording replaced, `last-draft` set in the metadata block (prrdgrep stamps `updated` itself when the version
 * rises). `line` is the rule's declaration line as the file holds it.
 *
 * WHY one edit and not an edit and a `set`: a run that died between two writes would leave a merged golden rule that
 * names no draft. WHY the expected text runs from the id to the end of the line: prrdgrep refuses two edits of one
 * line, and the text between the id and the wording (the dash) is read from the file, never assumed. WHY any line that
 * is not exactly id, separator, wording and an optional block is refused: the edit would then rewrite text this
 * function did not read, so the candidate goes to a person.
 */
export function mergeEditCall(place: PrrdgrepPlace, edit: { rule: ListedRule; line: string; merged: string; draft: string }): CliCall | Refusal {
  const { rule, line, merged, draft } = edit
  const next = bumpedId(rule.id)
  if (next === undefined || !isDraftId(draft)) return { refuse: 'not a rule id or not a draft id' }
  if (!isNormalised(merged)) return { refuse: 'the merged text is not in its stored form' }
  const marker = `**${rule.id}**`
  const start = line.indexOf(marker)
  if (start < 0 || !/^\s*-\s+$/.test(line.slice(0, start))) return { refuse: 'the line does not declare this rule' }
  const after = start + marker.length
  const at = line.indexOf(rule.text, after)
  const separator = at < 0 ? '' : line.slice(after, at)
  if (at < 0 || rule.text === '' || !/^[\s\-—–:]+$/.test(separator)) return { refuse: 'the line does not hold the wording right after the id' }
  const tail = line.slice(at + rule.text.length)
  let block = ` {${LAST_DRAFT_KEY}:${draft}}`
  if (tail.trim() !== '') {
    const meta = META_TAIL_RE.exec(tail)
    if (meta === null) return { refuse: 'the line holds more than the wording and a metadata block' }
    const entries = (meta[2] ?? '').split(/, */)
    const at2 = entries.findIndex((entry) => entry.startsWith(`${LAST_DRAFT_KEY}:`))
    const entry = `${LAST_DRAFT_KEY}:${draft}`
    if (at2 >= 0) entries[at2] = entry
    else {
      const created = entries.findIndex((one) => one.startsWith('created:'))
      entries.splice(created >= 0 ? created : entries.length, 0, entry)
    }
    block = `${meta[1] ?? ' '}{${entries.join(', ')}}`
  }
  const expect = line.slice(start).trimEnd()
  const replace = `**${next}**${separator}${merged}${block}`
  return prrdgrepCall(place, ['edit', rule.id, '--user', '--expect', expect, '--replace', replace], PRRDGREP_WRITE_TIMEOUT_MS)
}

// ---- The debug-log line

export const LOG_EVENTS = ['extract', 'list', 'check', 'add', 'record', 'draft', 'merge', 'show', 'edit', 'lease', 'done', 'ping'] as const
export type LogEvent = (typeof LOG_EVENTS)[number]
export const LOG_OUTCOMES = ['ok', 'failed', 'refused', 'duplicate', 'earlier-version', 'new', 'uncertain', 'converted', 'no-rule', 'person', 'waiting'] as const
export type LogOutcome = (typeof LOG_OUTCOMES)[number]
export const LOG_WHYS = [...UNCERTAIN_WHYS, 'attempts', ...EXTRACTION_FAILURES, ...RECORD_ERRORS, ...CHECK_FAILURES, ...DRAFT_REFUSALS, ...LIST_FAILURES, ...MERGE_FAILURES] as const
export type LogWhy = (typeof LOG_WHYS)[number]

/** What one debug-log line may say: ids, counts, outcomes, exit codes and durations. It has no field for a text. */
export type LogFacts = {
  event: LogEvent
  draft: string
  outcome: LogOutcome
  why?: LogWhy
  rule?: string
  /** How many candidates or rules the event dealt with. */
  count?: number
  /** How many values the redactor replaced. */
  redacted?: number
  exit?: number
  ms?: number
}

// What stands in a line for a value that is not what its field allows.
export const NOT_LOGGED = '?'

/**
 * The text of one debug-log line of the converter. WHY every value is checked again here, although the type already
 * names what each field may hold: the log must never carry a draft, a candidate or a rule text, and a type does not
 * exist at run time. A word passes only if it is in its closed list, an id only if it has the shape of an id, a number
 * only if it is a whole number of 0 or more; anything else is written as NOT_LOGGED. The stderr of prrdgrep and
 * llm-ext has no field, because it carries absolute paths and can quote rule text.
 */
export function converterLogLine(facts: LogFacts): string {
  const word = (allowed: readonly string[], value: unknown): string => (typeof value === 'string' && allowed.includes(value) ? value : NOT_LOGGED)
  const count = (value: unknown): string => (typeof value === 'number' && Number.isInteger(value) && value >= 0 ? String(value) : NOT_LOGGED)
  const parts = [`event=${word(LOG_EVENTS, facts.event)}`, `draft=${isDraftId(facts.draft) ? facts.draft : NOT_LOGGED}`, `outcome=${word(LOG_OUTCOMES, facts.outcome)}`]
  if (facts.why !== undefined) parts.push(`why=${word(LOG_WHYS, facts.why)}`)
  if (facts.rule !== undefined) parts.push(`rule=${isRuleId(facts.rule) ? facts.rule : NOT_LOGGED}`)
  if (facts.count !== undefined) parts.push(`count=${count(facts.count)}`)
  if (facts.redacted !== undefined) parts.push(`redacted=${count(facts.redacted)}`)
  if (facts.exit !== undefined) parts.push(`exit=${count(facts.exit)}`)
  if (facts.ms !== undefined) parts.push(`ms=${count(facts.ms)}`)
  return parts.join(' ')
}
