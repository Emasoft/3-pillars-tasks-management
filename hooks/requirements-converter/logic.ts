// Pure decisions of the requirements-converter mod (TRDD-WYTB5TM5, increment 1 of its build order). No `$` here and
// nothing is registered: a later increment wires the events, the CLI calls and the model call to these functions, so
// each rule can be tested as a plain function. The mod turns a saved requirement draft into golden rules of the project
// PRRD: Haiku breaks the draft into candidate rules, `llm-ext classify rule-check` judges each candidate against the
// rules of the PRRD, and this plugin's own `bin/prrdgrep` reads and writes the rules.
//
// Every default the USER has not confirmed (questions U1 to U9 of the card) sits behind ONE named constant or ONE
// function of this file, so a different answer changes one place.

import { isAbsolutePath } from '../debug-log/logic'
import { DRAFTS_FOLDER, redact } from '../requirements-drafts/logic'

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

// Why a check is not decided and waits for a person. `draft-over-cap` is the one reason that comes from no check: the
// draft is never cut to fit, so nothing of it is sent (overCapVerdict).
export const UNCERTAIN_WHYS = ['no-confident-label', 'ambiguous', 'conflict', 'unanswered', 'multi-line-rule', 'draft-over-cap'] as const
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

/**
 * The call that asks llm-ext whether a candidate duplicates a rule, is a newer version of one, or is new (question U3:
 * one check per candidate, behind this one function and readRuleCheck). `command` is the llm-ext program, by name or
 * by path. The request goes on stdin with the context inside it, because stdin cannot carry both the request and a
 * `--context -` file, and no file is written. `redacted` counts the values the redactor replaced in the rule texts
 * and the context.
 *
 * WHY `--json` and no `--strict_exit`: only the JSON form is one parseable document, and every answered run must exit
 * 0 so that the outcome is read from the document. WHY the texts are redacted again here: this is where they leave
 * the machine, and a rule typed by hand into the PRRD was never redacted. The phrase is not: it must already be in
 * its stored form, which is redacted. WHY no rule is no call: `rule-check` needs at least one rule, and against an
 * empty PRRD every candidate is new without asking an outside model.
 */
export function ruleCheckCall(command: string, phrase: string, rules: readonly RuleForCheck[], context: string): (CliCall & { redacted: number }) | Refusal {
  if (command === '') return { refuse: 'no llm-ext program is named' }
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
  const argv = ['classify', 'rule-check', '--json', '--min_confidence', String(MIN_CONFIDENCE), '--conflict', String(CONFLICT_AT)]
  return { command, argv, stdin: JSON.stringify(request), timeoutMs: RULE_CHECK_TIMEOUT_MS, redacted }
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

// ---- The debug-log line

export const LOG_EVENTS = ['extract', 'list', 'check', 'add', 'record'] as const
export type LogEvent = (typeof LOG_EVENTS)[number]
export const LOG_OUTCOMES = ['ok', 'failed', 'refused', 'duplicate', 'earlier-version', 'new', 'uncertain'] as const
export type LogOutcome = (typeof LOG_OUTCOMES)[number]
export const LOG_WHYS = [...UNCERTAIN_WHYS, ...EXTRACTION_FAILURES, ...RECORD_ERRORS, ...CHECK_FAILURES] as const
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
