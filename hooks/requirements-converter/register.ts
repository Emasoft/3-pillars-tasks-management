// requirements-converter (TRDD-WYTB5TM5): turns a saved requirement draft into golden rules of the project PRRD. Haiku
// ($.model.complete) breaks the draft into candidate rules, `llm-ext classify rule-check` judges each candidate against
// the rules of the PRRD, and this plugin's own bin/prrdgrep reads and writes the rules. Thin wiring only: every decision
// is a function in ./logic.ts.
//
// OFF BY DEFAULT, both functions, and only the person and the main agent switch them (the main agent's order of
// 2026-12-27): a conversion sends the text of drafts to outside models and writes golden rules. A conversion by name
// (/requirements-convert <draft-id> or pending) is started by the person alone, typing it (the order of 2026-12-27).
//
// Observe: session.start (register the command; resume the drafts that wait, after a delay), command.run of
// /requirements-convert, and a save of the drafts mod (draftSaved, called by ../requirements-drafts/register.ts).
// Do: $.store (the switches, a lease per draft), $.fs (the draft, the earlier drafts, the conversion record),
// $.model.complete (Haiku: the breaking up, the merge), $.process.run (llm-ext, bin/prrdgrep), $.clock.after (the run
// outside every hook), $.ui.log and $.ui.toast (the one line a person reads), $.command.register.
import type { EngineInterface, On } from 'claude-code'

import {
  type CheckRun,
  type CheckVerdict,
  type CliCall,
  type ConversionRecord,
  type DraftFile,
  type DraftStatus,
  type ListedRule,
  type LogFacts,
  LAST_DRAFT_KEY,
  contextOf,
  converterLogLine,
  designDirOf,
  DEFAULT_PROFILE,
  draftStatus,
  earlierDraftIds,
  extractionAsk,
  findAdded,
  isDraftId,
  isLaterVersion,
  isNoAnswer,
  isProfileName,
  lineOf,
  mergeAsk,
  mergeEditCall,
  moveCandidate,
  newRecord,
  nextStep,
  overCapVerdict,
  parseDraft,
  parseExtraction,
  parseMerge,
  parseRecord,
  pingCall,
  prrdgrepAddCall,
  prrdgrepListCall,
  prrdgrepShowPathCall,
  readAddRow,
  readRuleCheck,
  readRuleList,
  recheck,
  recordName,
  RECORD_SUFFIX,
  renderRecord,
  ruleByNumber,
  ruleCheckCall,
  ruleForCheck,
  settleVerdict,
  startAttempt,
  statusLine,
  stoppedLine,
  storeCandidates,
  toPerson,
  toastLine,
  type Candidate,
  type ModelAsk,
  type Retry,
} from './logic'
import { debugLogSwitch } from '../debug-log/logic'
import { logEvent, maskedLine, maskedLog, maskedText } from '../debug-log/register'
import { draftsFolder, redact } from '../requirements-drafts/logic'
import { realPathOf } from '../real-path'
import { type SwitchDef, byOf } from '../switches/logic'
import { defineSwitches, isOn, readSigned, setSwitches, writeSigned } from '../switches/register'

const MOD = 'requirements-converter'
const COMMAND = 'requirements-convert'
const AUTO = 'requirements-converter.auto'
const BY_HAND = 'requirements-converter.by-hand'
// The functions /requirements-convert on|off sets together. The debug log is not one of them, as in the drafts mod.
const FUNCTIONS = [AUTO, BY_HAND] as const
// defaultOn false and mainAgentOnly: each function sends drafts out and writes golden rules, so it waits for a person
// to turn it on, and the switches tool refuses a subagent (TRDD-SIADVR8L).
const SWITCHES: readonly SwitchDef[] = [
  { id: AUTO, mod: MOD, label: 'Convert each newly saved draft into golden rules', defaultOn: false, mainAgentOnly: true },
  { id: BY_HAND, mod: MOD, label: '/requirements-convert pending and /requirements-convert <draft-id>', defaultOn: false, mainAgentOnly: true },
  debugLogSwitch(MOD),
]

// llm-ext is found on PATH by name: no key and no model id is written here, llm-ext picks both (the USER's rule
// use-llm-externalizer, "Mods that need a classifier or a decision").
const LLM_EXT = 'llm-ext'
// The time a session start leaves before it resumes the drafts that wait: the start of a session is not held by it.
export const RESUME_DELAY_MS = 10_000
// A lease older than this is taken over: a session that died while it converted leaves one behind.
export const LEASE_MS = 15 * 60_000
// A guard against a loop of the step machine: each step moves one candidate, so a real draft needs far fewer.
const MAX_STEPS = 2000

// The store key of the classifier profile the person named; signed like the switches (writeSigned).
const PROFILE_KEY = `${MOD}.profile`

const onText = (profile: string): string =>
  `The requirements converter is on. Each draft saved from now on is sent, with secret shapes masked, to Haiku; its rules are checked by llm-ext on the classifier profile ${profile}, and the rules found are written as golden rules of the PRRD; a doubt waits for you. /requirements-convert off stops it.`
/** What the status says of the classifier profile: which one, and that only the local one is free. */
const profileText = (profile: string): string =>
  profile === DEFAULT_PROFILE
    ? `Classifier profile: ${profile}, the local decision server (free, nothing leaves the machine; llm-ext never starts it). /requirements-convert profile <name> names another; a remote profile costs money for each check.`
    : `Classifier profile: ${profile}, named by the person. A remote profile costs money for each check; /requirements-convert profile ${DEFAULT_PROFILE} goes back to the local one.`
const OFF_TEXT = 'The requirements converter is off: nothing is sent and no rule is written. Saved drafts stay saved.'
const USAGE = 'Usage: /requirements-convert [on|off|status|pending|<draft-id>|profile [<name>]]'
const BY_HAND_OFF = 'The conversion by hand is off. Turn it on with /requirements-convert on, or in /pillars-switches.'
const NOT_BY_PERSON = 'Only the person starts a conversion, by typing /requirements-convert <draft-id> or pending; this run changed nothing.'
const CLASSIFIER_DOWN_TOAST = 'requirements-converter: the classifier gave no answer, so no draft was converted; the transcript says why.'

/**
 * Why a run stopped: one line for the person, never a text of the draft. `noAnswer` marks a classifier that gave no
 * answer in the middle of a draft (isNoAnswer, or a call that did not end): the run stops the drafts queued behind it,
 * which would meet the same classifier. The attempt counts, as for every stop after a good ping (the main agent's ruling of
 * 2026-12-27): a check that always fails would otherwise repeat the Haiku extraction at every session start.
 */
class Stop extends Error {
  readonly why: string
  readonly noAnswer: boolean
  constructor(why: string, noAnswer = false) {
    super(why)
    this.why = why
    this.noAnswer = noAnswer
  }
}

type Place = { pluginRoot: string; draftsDir: string; designDir: string }

/** The place of a drafts folder, or a refusal when it is not `<absolute base>/design/requirements-drafts`. */
function placeIn($: EngineInterface, draftsDir: string): Place | { refuse: string } {
  const designDir = designDirOf(draftsDir)
  return designDir === undefined ? { refuse: 'the drafts folder is not design/requirements-drafts of a project' } : { pluginRoot: $.plugin.root, draftsDir, designDir }
}

/**
 * The drafts folder of this session's project, by the same rule as the drafts mod (draftsFolder), so the converter reads
 * the drafts and writes the PRRD of the tree the drafts mod saves to (the main checkout in a linked worktree).
 */
async function placeOf($: EngineInterface): Promise<Place | { refuse: string }> {
  const home = await $.env.get('HOME')
  if (home === undefined || home === '') return { refuse: 'HOME is not set, so the home folder cannot be told from a project folder' }
  const root = await $.session.root()
  const repo = await $.session.repo()
  const realHome = await realPathOf($, home)
  const realRoot = root === '' ? '' : await realPathOf($, root)
  const folder = draftsFolder(
    repo === null
      ? { root, realRoot, realHome, repoRoot: null, realRepoRoot: null }
      : { root, realRoot, realHome, repoRoot: repo.root, realRepoRoot: await realPathOf($, repo.root) },
  )
  return 'refuse' in folder ? { refuse: 'this session has no project folder' } : placeIn($, folder.dir)
}

/** One line of the debug log: ids, counts, outcomes, exit codes and durations only (converterLogLine). */
function debug($: EngineInterface, facts: LogFacts): void {
  logEvent($, MOD, converterLogLine(facts), { to: 'debug' })
}

/** The one line a person reads about a draft, in the transcript; a doubt or a stop is also a toast. */
function tell($: EngineInterface, line: string, toast: string | undefined): void {
  maskedLog($, line)
  if (toast !== undefined) $.ui.toast(maskedLine(toast))
}

/**
 * A CLI call through $.process.run. A program that cannot start or does not end in time is a stop, never a guess.
 * `noAnswer` is the way out of a classifier that gave no answer: given, the stop is one (Stop.noAnswer).
 */
async function runCli($: EngineInterface, call: CliCall, name: string, noAnswer?: string): Promise<CheckRun & { stderr: string }> {
  try {
    const r = await $.process.run([call.command, ...call.argv], call.stdin === undefined ? { timeoutMs: call.timeoutMs } : { stdin: call.stdin, timeoutMs: call.timeoutMs })
    return { exitCode: r.exitCode, stdout: r.stdout, truncated: r.isStdoutTruncated, stderr: r.stderr }
  } catch {
    // WHY the error is not quoted: it can carry the argument list, and so a rule text.
    throw new Stop(`${name} could not start or did not finish in ${Math.round(call.timeoutMs / 1000)} s${noAnswer ?? ''}`, noAnswer !== undefined)
  }
}

async function ask($: EngineInterface, request: ModelAsk, what: string): Promise<string> {
  const reply = await $.model.complete({ model: request.model, system: request.system, prompt: request.prompt, maxTokens: request.maxTokens, timeoutMs: request.timeoutMs })
  if (!reply.isAnswered) throw new Stop(`Haiku gave no answer to the ${what} (${reply.reason})`)
  return reply.text
}

const recordPath = (place: Place, draft: string): string => `${place.draftsDir}/${recordName(draft) ?? ''}`

async function writeRecord($: EngineInterface, place: Place, record: ConversionRecord): Promise<void> {
  await $.fs.write(recordPath(place, record.draft), renderRecord(record))
}

/** The record of a draft: a new one when there is none, or why the file is not one (it stays for a person). */
async function readRecord($: EngineInterface, place: Place, draft: string): Promise<ConversionRecord | { error: string }> {
  const file = recordPath(place, draft)
  if (!(await $.fs.exists(file))) {
    const fresh = newRecord(draft)
    return 'refuse' in fresh ? { error: fresh.refuse } : fresh
  }
  return parseRecord(await $.fs.read(file), draft)
}

async function listRules($: EngineInterface, place: Place, draft: string): Promise<ListedRule[]> {
  const call = prrdgrepListCall(place)
  if ('refuse' in call) throw new Stop(call.refuse)
  const run = await runCli($, call, 'prrdgrep')
  const read = readRuleList(run)
  debug($, { event: 'list', draft, outcome: 'failed' in read ? 'failed' : 'ok', ...('failed' in read ? { why: read.failed } : { count: read.rules.length }), exit: run.exitCode })
  if ('failed' in read) throw new Stop(`the rules of the PRRD could not be read (${read.failed}, exit ${run.exitCode})`)
  return read.rules
}

const withCandidate = (record: ConversionRecord, index: number, candidate: Candidate): ConversionRecord => ({
  ...record,
  candidates: (record.candidates ?? []).map((one, at) => (at === index ? candidate : one)),
})

/** The candidate a move gave; a refused move is a fault of this wiring, so the run stops and writes nothing more. */
function moved(result: Candidate | { refuse: string }): Candidate {
  if ('refuse' in result) throw new Stop(`the record refused a step (${result.refuse})`)
  return result
}

/** The drafts the same session marked before this one, read from the folder (contextOf). A file that cannot be read is no context. */
async function contextDrafts($: EngineInterface, place: Place, target: DraftFile): Promise<DraftFile[]> {
  const names = (await $.fs.list(place.draftsDir)).map((entry) => entry.name)
  const earlier: DraftFile[] = []
  for (const id of earlierDraftIds(names, target.id)) {
    try {
      const one = parseDraft(await $.fs.read(`${place.draftsDir}/${id}.md`), id)
      if (!('refuse' in one)) earlier.push(one)
    } catch {
      // A draft that vanished or cannot be read gives no context; the extraction runs on the rest.
    }
  }
  return contextOf(target, earlier)
}

async function extract($: EngineInterface, place: Place, record: ConversionRecord, target: DraftFile): Promise<ConversionRecord> {
  const context = await contextDrafts($, place, target)
  const request = extractionAsk(target.text, context.map((draft) => draft.text))
  const started = await $.clock.now()
  const parsed = parseExtraction(await ask($, request, 'breaking up of the draft'))
  debug($, { event: 'extract', draft: record.draft, outcome: 'failed' in parsed ? 'failed' : 'ok', ...('failed' in parsed ? { why: parsed.failed } : { count: parsed.candidates.length }), redacted: request.redacted, ms: (await $.clock.now()) - started })
  if ('failed' in parsed) throw new Stop(`Haiku's reply was not a list of rules (${parsed.failed})`)
  const stored = storeCandidates(record, parsed.candidates)
  if ('refuse' in stored) throw new Stop(stored.refuse)
  return stored
}

/**
 * The classifier profile the check runs on: the one the person named (/requirements-convert profile <name>), signed by
 * this plugin, else DEFAULT_PROFILE. WHY a value written outside the plugin or not a plain name is not used: a remote
 * profile costs money, and only the person may choose to pay (the main agent's order of 2026-12-27).
 */
async function profileOf($: EngineInterface): Promise<string> {
  const named = await readSigned($, PROFILE_KEY)
  return !named.outside && isProfileName(named.value) ? named.value : DEFAULT_PROFILE
}

/** The way out of a classifier that gave no answer, as the end of a stop line. */
function wayOut(profile: string): string {
  return profile === DEFAULT_PROFILE
    ? `; llm-ext never starts the local decision server: start it, or the person names another classifier profile with /requirements-convert profile <name> (a remote profile costs money)`
    : `; check the profile with llm-ext classify ping --profile ${profile}, or the person goes back to /requirements-convert profile ${DEFAULT_PROFILE}`
}

/**
 * The check of one candidate against the rules of the PRRD as they are now. WHY no context goes with it: a candidate is
 * a rule that stands alone, and the earlier drafts already served the breaking up. WHY an exit of 3 (no key), 5 (no
 * server or a failed request), 124 (its time limit) or 1 with a refused profile is "no answer" (isNoAnswer): rules went
 * unjudged, and an unjudged rule may be the duplicate, so the draft stops and is never read as new; the queued run stops
 * too. Any other exit is a failure of this request. Both stop before anything is written, and both count as an attempt.
 */
async function check($: EngineInterface, place: Place, record: ConversionRecord, index: number): Promise<ConversionRecord> {
  const candidate = (record.candidates ?? [])[index]
  if (candidate === undefined) throw new Stop('the record has no such candidate')
  const rules = await listRules($, place, record.draft)
  let verdict: CheckVerdict = { kind: 'new' }
  if (rules.length > 0) {
    const sent = rules.map(ruleForCheck)
    const profile = await profileOf($)
    const call = ruleCheckCall(LLM_EXT, candidate.text, sent, '', profile)
    if ('refuse' in call) throw new Stop(call.refuse)
    const started = await $.clock.now()
    const run = await runCli($, call, 'llm-ext', wayOut(profile))
    const read = readRuleCheck(run, sent)
    debug($, { event: 'check', draft: record.draft, outcome: 'failed' in read ? 'failed' : read.kind, ...('failed' in read ? { why: read.failed } : 'why' in read ? { why: read.why } : {}), count: sent.length, redacted: call.redacted, exit: run.exitCode, ms: (await $.clock.now()) - started })
    if (run.exitCode !== 0 && isNoAnswer(run.exitCode, run.stderr)) {
      throw new Stop(`the classifier gave no answer (llm-ext ended with exit code ${run.exitCode} on profile ${profile})${wayOut(profile)}`, true)
    }
    if (run.exitCode !== 0) throw new Stop(`llm-ext ended with exit code ${run.exitCode} on profile ${profile}`)
    if ('failed' in read) throw new Stop(`the check gave no answer it could read (${read.failed})`)
    verdict = settleVerdict(read)
  }
  return withCandidate(record, index, moved(candidate.state === 'pending' ? moveCandidate(candidate, 'checked', { verdict }) : recheck(candidate, verdict)))
}

/**
 * The write of a candidate the check found new. WHY `user: true`: the USER ordered on 2026-11-18 that a saved draft
 * becomes golden rules after the process of integration, update and deduplication, so a write that ends that process
 * carries the USER's authority, and only such a write does (the main agent's ruling of 2026-12-27). WHY the record says
 * `writing` before prrdgrep is called: a run that dies during the add finds the candidate there and looks the rule up
 * (findAdded) before it adds again; prrdgrep's own double-add refusal is the guard between two sessions.
 */
async function writeNew($: EngineInterface, place: Place, record: ConversionRecord, index: number, candidate: Candidate): Promise<ConversionRecord> {
  let current = record
  let one = candidate
  if (one.state === 'checked') {
    one = moved(moveCandidate(one, 'writing'))
    current = withCandidate(current, index, one)
    await writeRecord($, place, current)
  }
  const draft = record.draft
  const landed = findAdded(await listRules($, place, draft), draft, one.text)
  if (landed !== undefined) return withCandidate(current, index, moved(moveCandidate(one, 'written', { rule: landed })))
  const call = prrdgrepAddCall(place, { text: one.text, draft, user: true })
  if ('refuse' in call) throw new Stop(call.refuse)
  const run = await runCli($, call, 'prrdgrep')
  const rule = readAddRow(run) ?? findAdded(await listRules($, place, draft), draft, one.text)
  debug($, { event: 'add', draft, outcome: rule === undefined ? 'failed' : 'ok', ...(rule === undefined ? {} : { rule }), exit: run.exitCode })
  if (rule === undefined) throw new Stop(`prrdgrep did not add the rule (exit ${run.exitCode})`)
  return withCandidate(current, index, moved(moveCandidate(one, 'written', { rule })))
}

/**
 * The write of a candidate the check found to be a newer version of a rule: Haiku merges it into the rule, keeping the
 * rule's form (the USER, 2026-11-04), and one prrdgrep edit writes the merge (mergeEditCall).
 *
 * WHY the rule is read again before the merge: it must be the very version the check judged; another version, a rule
 * that spans several lines, or a wording with a masked value goes to a person. WHY a run that finds the candidate in
 * `writing` asks whether the edit already landed: the rule then carries the next version and names this draft.
 */
async function writeMerge($: EngineInterface, place: Place, record: ConversionRecord, index: number, candidate: Candidate, was: string): Promise<ConversionRecord> {
  const draft = record.draft
  const toPersonFor = (why: Parameters<typeof toPerson>[1], rules: string[]): ConversionRecord => withCandidate(record, index, moved(toPerson(candidate, why, rules)))
  const now = ruleByNumber(await listRules($, place, draft), was)
  if (candidate.state === 'writing' && now !== undefined && isLaterVersion(now.id, was) && now.meta[LAST_DRAFT_KEY] === draft) {
    return withCandidate(record, index, moved(moveCandidate(candidate, 'written', { rule: now.id })))
  }
  if (now === undefined || now.id !== was) return toPersonFor('rule-changed', [now?.id ?? was])
  if (now.lines !== 1) return toPersonFor('multi-line-rule', [now.id])
  if (redact(now.text).count > 0) return toPersonFor('redacted-rule', [now.id])
  const merged = parseMerge(await ask($, mergeAsk(now.text, candidate.text), 'merge'))
  debug($, { event: 'merge', draft, outcome: 'failed' in merged ? 'failed' : 'ok', rule: now.id, ...('failed' in merged ? { why: merged.failed } : {}) })
  if ('failed' in merged) throw new Stop(`Haiku's merge was not one rule (${merged.failed})`)
  // The merge adds nothing to the rule: the candidate was already in it, as a duplicate is.
  if (merged.text === now.text) return withCandidate(record, index, moved(recheck(candidate, { kind: 'duplicate', rule: now.id })))
  let current = record
  let one = candidate
  if (one.state === 'checked') {
    one = moved(moveCandidate(one, 'writing'))
    current = withCandidate(current, index, one)
    await writeRecord($, place, current)
  }
  const show = prrdgrepShowPathCall(place, now)
  if ('refuse' in show) return withCandidate(current, index, moved(toPerson(one, 'rule-changed', [now.id])))
  const line = lineOf(await runCli($, show, 'prrdgrep'), now.line)
  debug($, { event: 'show', draft, outcome: line === undefined ? 'failed' : 'ok', rule: now.id })
  if (line === undefined) throw new Stop(`the line of rule ${now.id} could not be read`)
  const edit = mergeEditCall(place, { rule: now, line, merged: merged.text, draft })
  if ('refuse' in edit) return withCandidate(current, index, moved(toPerson(one, 'rule-changed', [now.id])))
  const run = await runCli($, edit, 'prrdgrep')
  const after = ruleByNumber(await listRules($, place, draft), was)
  const landed = after !== undefined && isLaterVersion(after.id, was) && after.meta[LAST_DRAFT_KEY] === draft
  debug($, { event: 'edit', draft, outcome: landed ? 'ok' : 'failed', ...(after === undefined ? {} : { rule: after.id }), exit: run.exitCode })
  if (!landed || after === undefined) throw new Stop(`prrdgrep did not write the update of rule ${now.id} (exit ${run.exitCode})`)
  return withCandidate(current, index, moved(moveCandidate(one, 'written', { rule: after.id })))
}

async function write($: EngineInterface, place: Place, record: ConversionRecord, index: number): Promise<ConversionRecord> {
  const candidate = (record.candidates ?? [])[index]
  const verdict = candidate?.verdict
  if (candidate === undefined || verdict === null || verdict === undefined) throw new Stop('the record has no such candidate')
  if (verdict.kind === 'new') return writeNew($, place, record, index, candidate)
  if (verdict.kind === 'earlier-version') return writeMerge($, place, record, index, candidate, verdict.rule)
  throw new Stop('only a new rule or an earlier version leads to a write')
}

/**
 * A lease of this draft for this session, so two sessions do not convert one draft at once; false when another holds it.
 * WHY the lease is read back after the write: $.store reads and writes in two steps, so two sessions can both find it
 * free; the read-back lets only the one whose write stood go on. THE GAP LEFT: both can still read back their own write
 * when the second session reads before the first one's write lands, since $.store has no compare-and-set. What holds
 * then is prrdgrep's double-add refusal (same draft, same wording) and the record each run writes; two extractions of
 * one draft that word a rule differently would give two rules.
 */
async function takeLease($: EngineInterface, draft: string): Promise<boolean> {
  const key = `${MOD}.lease.${draft}`
  const session = await $.session.id()
  const now = await $.clock.now()
  const held = await $.store.get(key)
  if (typeof held === 'object' && held !== null && !Array.isArray(held)) {
    const { session: by, until } = held as Record<string, unknown>
    if (by !== session && typeof until === 'number' && until > now) return false
  }
  await $.store.set(key, { session, until: now + LEASE_MS })
  return leaseHolder(await $.store.get(key)) === session
}

const leaseHolder = (held: unknown): unknown => (typeof held === 'object' && held !== null && !Array.isArray(held) ? (held as Record<string, unknown>).session : undefined)

/**
 * Drops the lease only while this session holds it. WHY: a run that stopped because another session took the draft
 * over must leave that session's lease in place. The read and the delete are two steps too, so a lease taken in between
 * can still be dropped; it is then taken again at the other run's next step.
 */
async function dropLease($: EngineInterface, draft: string): Promise<void> {
  const key = `${MOD}.lease.${draft}`
  if (leaseHolder(await $.store.get(key)) === (await $.session.id())) await $.store.delete(key)
}

// `toast` is the short notice of a draft that waits for a person or stopped (toastLine); the line itself goes to the
// transcript and to the reply of the command. `noAnswer`: the classifier gave no answer, so the drafts after it wait too.
type Told = { line: string; toast: string | undefined; noAnswer?: true }

const told = (draft: string, status: DraftStatus): Told => ({ line: statusLine(draft, status), toast: status.kind === 'person' ? toastLine(draft, 'person') : undefined })

/**
 * Converts one draft as far as it goes now. `byPerson` is a conversion the person typed for this draft or for
 * `pending`: it starts the count of attempts again. Nothing of the PRRD is written unless the process decided it.
 */
async function convertHeld($: EngineInterface, place: Place, draft: string, byPerson: boolean): Promise<Told> {
  const file = `${place.draftsDir}/${draft}.md`
  if (!(await $.fs.exists(file))) return { line: `requirements-converter: draft ${draft} is not in the drafts folder of this project.`, toast: undefined }
  // U7 default: with no PRRD only the hint. WHY looked for before the attempt is counted or the record written: nothing
  // is sent without a PRRD to compare with, so the draft must not use up its attempts while the project has none.
  if (!(await $.fs.exists(`${place.designDir}/requirements/PRRD.md`))) throw new Stop('this project has no PRRD; run prrdgrep init --scope project to make one')
  const target = parseDraft(await $.fs.read(file), draft)
  if ('refuse' in target) {
    debug($, { event: 'draft', draft, outcome: 'refused', why: target.refuse })
    const line = `requirements-converter: draft ${draft} is not converted: its file cannot be read as a whole draft (${target.refuse}); a person reads it.`
    return { line, toast: line }
  }
  const over = overCapVerdict(target.text)
  if (over !== undefined && over.kind === 'uncertain') return told(draft, { kind: 'person', whys: [over.why], rules: [], added: [], updated: [] })
  const read = await readRecord($, place, draft)
  if ('error' in read) {
    debug($, { event: 'record', draft, outcome: 'failed', why: read.error as LogFacts['why'] })
    const line = `requirements-converter: draft ${draft} is not converted: its record ${recordName(draft) ?? ''} cannot be read (${read.error}); a person checks it.`
    return { line, toast: line }
  }
  const started = startAttempt(byPerson ? { ...read, attempts: 0 } : read)
  if ('refuse' in started) return told(draft, draftStatus(read))
  let record = started
  await writeRecord($, place, record)
  const fresh = new Set<number>()
  for (let steps = 0; steps < MAX_STEPS; steps++) {
    // The lease is renewed at each step, so a long draft is not taken over by another session while it runs.
    if (!(await takeLease($, draft))) throw new Stop('another session took the draft over')
    const step = nextStep(record, fresh)
    if (step.do === 'done') {
      const status = draftStatus(record)
      debug($, { event: 'done', draft, outcome: status.kind, count: (record.candidates ?? []).length })
      return told(draft, status)
    }
    if (step.do === 'extract') record = await extract($, place, record, target)
    else if (step.do === 'check') {
      record = await check($, place, record, step.index)
      fresh.add(step.index)
    } else record = await write($, place, record, step.index)
    await writeRecord($, place, record)
  }
  throw new Stop(`the conversion took more than ${MAX_STEPS} steps`)
}

// The sessions told already that the classifier gave no answer: the toast, and the line of a failed ping, come once per
// session; the line of each stopped draft still goes to the transcript or the reply.
const toldNoAnswer = new Set<string>()
// What the ping of the classifier answered, per session, since its last start: asked once per session start before the
// queued run takes a draft (the main agent's ruling of 2026-12-27). The person's command asks again each time.
const pinged = new Map<string, boolean>()

/** True the first time in this session: the notice of a classifier with no answer is shown once per session. */
async function firstNotice($: EngineInterface): Promise<boolean> {
  const session = await $.session.id()
  const first = !toldNoAnswer.has(session)
  toldNoAnswer.add(session)
  return first
}

/**
 * Whether the classifier answers, asked before any draft is taken; undefined when it does, else the line that says it
 * did not. WHY before a draft: a classifier that stays down then costs one call per session start, and takes no draft and
 * counts no attempt (the main agent's ruling of 2026-12-27). `again` asks even when this session asked already: the
 * person's command, after the person may have started the server.
 */
async function classifierDown($: EngineInterface, again: boolean): Promise<string | undefined> {
  const session = await $.session.id()
  const known = pinged.get(session)
  const profile = await profileOf($)
  const line = (why: string): string => `requirements-converter: the classifier on profile ${profile} gave no answer (${why}), so no draft was taken${wayOut(profile)}. The drafts stay saved and wait.`
  if (known !== undefined && !again) return known ? undefined : line('it did not answer the ping of this session')
  const call = pingCall(LLM_EXT, profile)
  if ('refuse' in call) return line(call.refuse)
  let why: string | undefined
  try {
    const run = await runCli($, call, 'llm-ext')
    why = run.exitCode === 0 ? undefined : `llm-ext classify ping ended with exit code ${run.exitCode}`
  } catch (error) {
    why = error instanceof Stop ? error.why : 'llm-ext could not start'
  }
  pinged.set(session, why === undefined)
  debug($, { event: 'ping', draft: '', outcome: why === undefined ? 'ok' : 'failed' })
  return why === undefined ? undefined : line(why)
}

// The drafts this module is converting now, by session, drafts folder and draft id. WHY: the lease lets its own session
// through, so without this the queued run and the person's /requirements-convert of the same draft would both run it:
// two Haiku extractions word the rules differently, prrdgrep's double-add refusal (exact wording) lets both through,
// and the first run to end would drop the lease under the other. Checked and set with no await in between.
const converting = new Set<string>()

/** How the stopped draft can be tried again (stoppedLine), read when it stopped; unknown is said as neither. */
async function retryOf($: EngineInterface, place: Place, draft: string): Promise<Retry> {
  try {
    const file = recordPath(place, draft)
    const record = (await $.fs.exists(file)) ? parseRecord(await $.fs.read(file), draft) : undefined
    const waits = record !== undefined && !('error' in record) && draftStatus(record).kind === 'waiting'
    return { atStart: waits && (await isOn($, AUTO)), byHand: await isOn($, BY_HAND) }
  } catch (error) {
    logEvent($, MOD, `requirements-converter: how draft ${draft} is tried again could not be read: ${error instanceof Error ? error.message : String(error)}`, { to: 'debug' })
    return { atStart: false, byHand: false }
  }
}

/** One draft, end to end, under its lease; every failure is one line, and the draft stays saved. */
async function convert($: EngineInterface, place: Place, draft: string, byPerson: boolean): Promise<Told> {
  if (!isDraftId(draft)) return { line: USAGE, toast: undefined }
  const mine = `${await $.session.id()}\n${place.draftsDir}\n${draft}`
  if (converting.has(mine)) return { line: `requirements-converter: draft ${draft} is being converted in this session already; this run changed nothing.`, toast: undefined }
  converting.add(mine)
  try {
    if (!(await takeLease($, draft))) return { line: `requirements-converter: draft ${draft} is being converted in another session.`, toast: undefined }
    try {
      return await convertHeld($, place, draft, byPerson)
    } catch (error) {
      debug($, { event: 'done', draft, outcome: 'failed' })
      const retry = await retryOf($, place, draft)
      if (error instanceof Stop && error.noAnswer) {
        return { line: stoppedLine(draft, error.why, retry), toast: (await firstNotice($)) ? toastLine(draft, 'stopped') : undefined, noAnswer: true }
      }
      // A Stop says why in words of this file; any other error is a fault, shown masked so the person can report it.
      return { line: stoppedLine(draft, error instanceof Stop ? error.why : `an unexpected error (${error instanceof Error ? error.message : String(error)})`, retry), toast: toastLine(draft, 'stopped') }
    } finally {
      try {
        await dropLease($, draft)
      } catch (error) {
        logEvent($, MOD, `requirements-converter: the lease of draft ${draft} could not be dropped; it lapses by itself: ${error instanceof Error ? error.message : String(error)}`, { to: 'debug' })
      }
    }
  } finally {
    converting.delete(mine)
  }
}

/** The drafts of the folder whose record says they wait (`waiting`), or, for the person's `pending`, also the ones out of attempts. */
async function draftsToRun($: EngineInterface, place: Place, outOfAttempts: boolean): Promise<string[]> {
  if (!(await $.fs.exists(place.draftsDir))) return []
  const drafts: string[] = []
  for (const entry of await $.fs.list(place.draftsDir)) {
    if (!entry.name.endsWith(RECORD_SUFFIX)) continue
    const draft = entry.name.slice(0, -RECORD_SUFFIX.length)
    if (!isDraftId(draft)) continue
    const record = parseRecord(await $.fs.read(`${place.draftsDir}/${entry.name}`), draft)
    if ('error' in record) continue
    const status = draftStatus(record)
    if (status.kind === 'waiting' || (outOfAttempts && status.kind === 'person' && status.whys.includes('attempts'))) drafts.push(draft)
  }
  return drafts.sort()
}

// The drafts queued in each session, by drafts folder and id, and the run that drains them: one draft at a time, one
// run per session (a second call joins the first). Module variables: a reload drops them, and the records on disk
// bring the waiting drafts back at the next session start.
type Job = { place: Place; draft: string }
const queues = new Map<string, Map<string, Job>>()
const draining = new Map<string, Promise<void>>()

async function enqueue($: EngineInterface, place: Place, draft: string): Promise<void> {
  const session = await $.session.id()
  const queue = queues.get(session) ?? new Map<string, Job>()
  queue.set(`${place.draftsDir}\n${draft}`, { place, draft })
  queues.set(session, queue)
}

async function drain($: EngineInterface): Promise<void> {
  const session = await $.session.id()
  const running = draining.get(session)
  if (running !== undefined) return running
  // Nothing queued, no run: a run that ended before draining.set below would stay in the map as finished, and every
  // later drain of this session would return at once (resume drains at each session start, also with nothing waiting).
  if ((queues.get(session)?.size ?? 0) === 0) return
  const run = (async () => {
    // WHY an await before anything else: the finally below must run after draining.set, never before it.
    await Promise.resolve()
    try {
      for (;;) {
        const queue = queues.get(session)
        const next = queue?.entries().next().value
        if (queue === undefined || next === undefined) return
        // Read at each draft: an auto function switched off in any session stops the run before the next draft.
        if (!(await isOn($, AUTO))) {
          queue.clear()
          return
        }
        // The classifier is asked before the first draft of this session is taken (classifierDown): with no answer
        // nothing is taken and nothing counted; the drafts keep their records on disk and wait for the next start.
        const down = await classifierDown($, false)
        if (down !== undefined) {
          if (await firstNotice($)) tell($, down, CLASSIFIER_DOWN_TOAST)
          queue.clear()
          return
        }
        queue.delete(next[0])
        const result = await convert($, next[1].place, next[1].draft, false)
        tell($, result.line, result.toast)
        if (result.noAnswer === true) {
          // The drafts queued behind it would meet the same classifier: they stay pending on disk for the next run.
          queue.clear()
          return
        }
      }
    } catch (error) {
      logEvent($, MOD, `requirements-converter: the run of the queued drafts stopped: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      draining.delete(session)
    }
  })()
  draining.set(session, run)
  return run
}

/**
 * Called by the drafts mod after a draft was written (../requirements-drafts/register.ts saveDraft). With the auto
 * function on, the draft gets its record at once, so a restart finds it waiting, and the run starts on a timer outside
 * the press or the command that saved it. It throws nothing: the save is done whatever happens here.
 */
export async function draftSaved($: EngineInterface, draftsDir: string, draft: string, text: string): Promise<void> {
  try {
    if (!(await isOn($, AUTO))) return
    const place = placeIn($, draftsDir)
    if ('refuse' in place) return
    // A draft over the size cap is never cut and never sent: it gets no record, and the person is told once.
    const over = overCapVerdict(text)
    if (over !== undefined && over.kind === 'uncertain') {
      tell($, statusLine(draft, { kind: 'person', whys: [over.why], rules: [], added: [], updated: [] }), toastLine(draft, 'person'))
      return
    }
    if (await $.fs.exists(recordPath(place, draft))) return
    const fresh = newRecord(draft)
    if ('refuse' in fresh) return
    await writeRecord($, place, fresh)
    await enqueue($, place, draft)
    $.clock.after(0, () => void drain($))
  } catch (error) {
    logEvent($, MOD, `requirements-converter: draft ${draft} could not be queued; /requirements-convert ${draft} converts it: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** The drafts of this project that wait, queued again after a session start (the restart half of "converted once"). */
async function resume($: EngineInterface): Promise<void> {
  try {
    if (!(await isOn($, AUTO))) return
    const place = await placeOf($)
    if ('refuse' in place) return
    for (const draft of await draftsToRun($, place, false)) await enqueue($, place, draft)
    await drain($)
  } catch (error) {
    logEvent($, MOD, `requirements-converter: the drafts that wait could not be resumed: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** The status of the converter in this project: its two switches, then one line per draft that has a record. */
async function statusText($: EngineInterface): Promise<string> {
  const lines = [`requirements-converter: auto ${(await isOn($, AUTO)) ? 'on' : 'off'}, by hand ${(await isOn($, BY_HAND)) ? 'on' : 'off'}. ${profileText(await profileOf($))}`]
  const place = await placeOf($)
  if ('refuse' in place) return [...lines, `No drafts folder: ${place.refuse}.`].join('\n')
  const names = (await $.fs.exists(place.draftsDir)) ? (await $.fs.list(place.draftsDir)).map((entry) => entry.name) : []
  for (const name of names.filter((one) => one.endsWith(RECORD_SUFFIX)).sort()) {
    const draft = name.slice(0, -RECORD_SUFFIX.length)
    if (!isDraftId(draft)) continue
    const record = parseRecord(await $.fs.read(`${place.draftsDir}/${name}`), draft)
    lines.push('error' in record ? `requirements-converter: draft ${draft}: its record cannot be read (${record.error}).` : statusLine(draft, draftStatus(record)))
  }
  if (lines.length === 1) lines.push('No draft of this project has a conversion record.')
  return lines.join('\n')
}

/** Called once per session.start by hooks/index.ts: the command, then the resume of the waiting drafts on a timer. */
export async function startRequirementsConverter($: EngineInterface): Promise<void> {
  try {
    await $.command.register({ name: COMMAND, description: 'Convert saved requirement drafts into golden PRRD rules', argumentHint: '[on|off|status|pending|<draft-id>|profile [<name>]]' })
  } catch (error) {
    logEvent($, MOD, `requirements-converter: command registration failed: ${String(error)}`)
  }
  // A new session start asks the classifier again before its first draft (classifierDown). WHY every session's answer
  // is forgotten and not this one's alone: the start asks no session id (the start of every session would pay for that
  // call, and the design-guard tests count those calls), and another session served here pays at most one more ping.
  pinged.clear()
  if (await isOn($, AUTO)) $.clock.after(RESUME_DELAY_MS, () => void resume($))
}

export function registerRequirementsConverter(on: On): void {
  defineSwitches(SWITCHES)

  on('command.run', { command: COMMAND }, async ($, e) => {
    const args = e.args.trim()
    if (args === 'on' || args === 'off') {
      // The person turns it on or off here; the main agent uses the switches tool, which refuses a subagent.
      if (byOf(e.origin.kind) !== 'person') return { text: 'Only the person turns the converter on or off with this command; the main agent uses the pillars-switches tool.' }
      const outcome = await setSwitches($, FUNCTIONS, args === 'on', 'person')
      return { text: 'refuse' in outcome ? outcome.refuse : args === 'on' ? onText(await profileOf($)) : OFF_TEXT }
    }
    if (args === 'profile' || args.startsWith('profile ')) {
      const name = args.slice('profile'.length).trim()
      if (name === '') return { text: profileText(await profileOf($)) }
      // WHY the person alone: another profile can be remote and cost money for each check (the main agent's order of
      // 2026-12-27); the model and a subagent never choose to pay. WHY the name is checked first: it goes on a command line.
      if (byOf(e.origin.kind) !== 'person') return { text: 'Only the person names the classifier profile, by typing this command.' }
      if (!isProfileName(name)) return { text: 'Not a plain profile name (letters, digits, _ and -, not starting with -): nothing was changed.' }
      await writeSigned($, PROFILE_KEY, name)
      return { text: profileText(name) }
    }
    if (args === '' || args === 'status') return { text: args === '' ? `${USAGE}\n${await statusText($)}` : await statusText($) }
    if (args !== 'pending' && !isDraftId(args)) return { text: USAGE }
    // In a session only a person starts a conversion by command. A main agent can start one in a nested claude session;
    // a subagent's is refused by the write guard when its text names the converter. WHY: command.run carries no agentId,
    // and a subagent can queue a slash command through a plugin's tool (it arrives as origin 'plugin'), so any other origin
    // could be a subagent starting writes of golden rules, against the USER's order that only the main agent writes in
    // design/. Refused before anything is read, pinged or sent.
    if (byOf(e.origin.kind) !== 'person') return { text: NOT_BY_PERSON }
    if (!(await isOn($, BY_HAND))) return { text: BY_HAND_OFF }
    const place = await placeOf($)
    if ('refuse' in place) return { text: `requirements-converter: nothing to convert: ${place.refuse}.` }
    const drafts = args === 'pending' ? await draftsToRun($, place, true) : [args]
    if (drafts.length > 0) {
      const down = await classifierDown($, true)
      if (down !== undefined) return { text: maskedText(down) }
    }
    if (drafts.length === 0) return { text: 'requirements-converter: no draft of this project waits.' }
    const lines: string[] = []
    for (const draft of drafts) {
      // Read at each draft, as the queued run does: an off in the middle stops before the next draft.
      if (!(await isOn($, BY_HAND))) {
        lines.push(BY_HAND_OFF)
        break
      }
      const result = await convert($, place, draft, true)
      lines.push(maskedText(result.line))
      if (result.toast !== undefined) $.ui.toast(maskedLine(result.toast))
      // A classifier with no answer would leave every draft after this one without an answer too.
      if (result.noAnswer === true) break
    }
    return { text: lines.join('\n') }
  }).catch(async ($, e, next) => {
    // A failure of the command is one masked line, never an engine error: the draft stays saved and nothing more is
    // written, since every write is recorded before it is made.
    logEvent($, MOD, `requirements-converter: /requirements-convert failed: ${next.error.message || next.error.kind}`)
    return { text: maskedText(`requirements-converter: /requirements-convert failed: ${next.error.message || next.error.kind}. The drafts stay saved.`) }
  })
}
