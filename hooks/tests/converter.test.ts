// Wiring tests of the requirements-converter mod through the kit (hooks/requirements-converter/register.ts,
// TRDD-WYTB5TM5): each test starts a session with every mod of the plugin loaded, saves or seeds a draft, and reads
// what the mod asked Haiku, what it sent to llm-ext, what it asked bin/prrdgrep to write and what it told the person.
//
// Nothing real runs: the files are a Map in this file (the kit refuses a test file that imports node:fs), Haiku's
// replies and llm-ext's decisions are written out below, and prrdgrep is played by a small PRRD kept as a list of rules
// in this file, which answers list --json, add, show --path and edit as the help of prrdgrep describes them. So what
// these tests show is what the mod does with each answer, never what the real model, llm-ext or prrdgrep answer: the
// live trials of the card do that. The rule-check decisions follow the section "llm-ext classify rule-check" of
// classify.md of llm-externalizer 14.7.18; "measured" marks a shape seen in a real run (recorded on the card).
//
// Every expected text is written out, never built from a constant of the mod, so a changed default turns these red.
// The secret is fake but has the real shape; it is joined at run time so no scanner reads a whole one here.
import { describe, expect, mock, test, type MockClock } from 'claude-code/testing'

import { renderDraft } from '../requirements-drafts/logic'
import { engineAnswers } from './engine-answers'
import { seedMasters } from './masters'
import { SLOW } from './slow'
import { HOME, PLUGIN, signedOn } from './switch-world'

const ROOT = '/work/app'
const DESIGN = `${ROOT}/design`
const DRAFTS = `${DESIGN}/requirements-drafts`
const PRRD = `${DESIGN}/requirements/PRRD.md`
const AUTO = 'requirements-converter.auto'
const BY_HAND = 'requirements-converter.by-hand'
const DEBUG = 'requirements-converter.debug-log'
const TOOL = `mcp__${PLUGIN}__pillars-switches`
// The kit runs the plugin from a folder of its own, so its data folder is <name>@inline with the @ replaced.
const LOG = `${HOME}/.claude/plugins/data/${PLUGIN}-inline/debug/requirements-converter.log`
const AT = Date.UTC(2026, 11, 27, 9, 0, 0)
const SESSION = 'sess-converter'
const RESUME_MS = 10_000

const D1 = '20261103_211552+0100-9c6f86ede687'
// The USER's example of 2026-11-04 (quoted on the card): the phrase, the duplicate, the previous version, the merge.
const PHRASE = 'the loading screen background should be blue'
const DUPLICATE = 'make the background color of the loading dialog of a shade of blue'
const PREVIOUS = 'the background of the load panel must not be transparent.'
const MERGED = 'the background of the load panel must not be transparent and it should be of color blue'
const U1 = 'every API response must include a request id header'
const U2 = 'the settings page must be reachable from the main menu'
const MESSAGE = `the colors are horrible. let's improve it a little. ${PHRASE}. change it and rebuild. then open the web site in chrome for me to see.`
const SECRET = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')

const ON_TEXT =
  'The requirements converter is on. Each draft saved from now on is sent, with secret shapes masked, to Haiku; its rules are checked by llm-ext on the classifier profile local-decision, and the rules found are written as golden rules of the PRRD; a doubt waits for you. /requirements-convert off stops it.'
const BY_HAND_OFF = 'The conversion by hand is off. Turn it on with /requirements-convert on, or in /pillars-switches.'

type Rule = { id: string; text: string; meta: Record<string, string>; lines?: number }
type Run = { exitCode: number; stdout: string; stderr: string; isStdoutTruncated: boolean; isStderrTruncated: boolean }
const ran = (exitCode: number, stdout: string, stderr = ''): { value: Run } => ({ value: { exitCode, stdout, stderr, isStdoutTruncated: false, isStderrTruncated: false } })
const USAGE = { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 }

/** One entry of `candidates` in the shape the reference gives. */
const candidate = (id: string, label: string | null, confidence: number | null, contradiction = 0.05) => ({
  id,
  label,
  confidence,
  probabilities: { duplicate: 0, updated_version: 0, new: 0 },
  contradicts: { yes: contradiction >= 0.6, probability: contradiction },
  unanswered: false,
  invalid: false,
})
const decisionOf = (part: Record<string, unknown>) => ({ outcome: 'new', rule_id: null, ambiguous: false, conflict: false, reason: 'a line', unanswered: [], candidates: [], confident_new_count: 0, ...part })
/** Every rule a confident new: no candidate left, every rule counted. */
const allNew = (rules: unknown[]) => decisionOf({ outcome: 'new', confident_new_count: rules.length })

type Ask = { kind: 'extract' | 'merge'; input: any; prompt: string; model: unknown; maxTokens: unknown; timeoutMs: unknown }
type World = {
  clock: MockClock
  store: Map<string, unknown>
  files: Map<string, string>
  /** The PRRD that prrdgrep plays, in file order. */
  rules: Rule[]
  toasts: string[]
  logs: string[]
  asks: Ask[]
  /** Each request llm-ext received on stdin, with its arguments. */
  checks: Array<{ argv: string[]; request: any }>
  /** Each prrdgrep call, the arguments after `--design-dir <design>`. */
  prrdgrep: string[][]
  /** Haiku's reply to an extraction, by the message and its context; an object is a call with no answer. */
  extract: (message: string, earlier: string[]) => string | { reason: string }
  merge: (rule: string, newer: string) => string
  /** llm-ext's decision for one phrase against the rules it was sent. */
  judge: (phrase: string, rules: Array<{ id: string; text: string }>) => unknown
  /** `missing`: llm-ext cannot start or does not end in time; an exit: llm-ext ends with it, printing the decision of every rule unanswered when `print`. */
  llmExt: 'ok' | 'missing' | { exit: number; print?: boolean; stderr?: string }
  /** The exit code of `llm-ext classify ping`, or `missing` when it cannot start. */
  ping: number | 'missing'
  /** Each ping, its arguments after llm-ext. */
  pings: string[][]
  listExit: number
  /** How long, on the mock clock, Haiku takes to answer an extraction; 0 answers at once. */
  extractDelayMs: number
  /** Called after each store write: a test plays another session that writes at that moment. */
  afterStoreSet: (key: string) => void
  session: string
}

const lineAt = (index: number): number => 20 + index
const ruleLine = (rule: Rule): string => {
  const block = Object.entries(rule.meta).map(([key, value]) => `${key}:${value}`).join(', ')
  return `- **${rule.id}** — ${rule.text}${block === '' ? '' : ` {${block}}`}`
}
const numberOf = (id: string): number => Number(id.slice(1).split('.')[0])
const versionOf = (id: string): number => Number(id.split('.')[1])

/** prrdgrep as its help describes the four verbs the mod uses, on the PRRD of the world. */
function prrdgrep(w: World, args: string[]): { value: Run } {
  w.prrdgrep.push(args)
  const verb = args[0]
  if (verb === 'list' && args[1] === '--json') {
    if (w.listExit !== 0) return ran(w.listExit, '')
    const records = w.rules.map((rule, index) => ({ id: rule.id, tier: rule.id.startsWith('G') ? 'golden' : 'silver', number: numberOf(rule.id), version: versionOf(rule.id), text: rule.text, meta: rule.meta, line: lineAt(index), lines: rule.lines ?? 1, path: 'PRRD.md' }))
    return ran(0, JSON.stringify({ schema: 1, records }))
  }
  if (verb === 'add' && args[1] === 'golden') {
    if (!args.includes('--user')) return ran(2, '', 'add golden needs --user')
    const end = args.indexOf('--')
    const text = args[end + 1] ?? ''
    const meta: Record<string, string> = {}
    args.forEach((arg, at) => {
      const value = args[at + 1] ?? ''
      if (arg === '--meta' && at < end) meta[value.slice(0, value.indexOf(':'))] = value.slice(value.indexOf(':') + 1)
    })
    // The double-add guard: a rule of either tier with the same source draft and wording.
    if (w.rules.some((rule) => rule.meta['source-draft'] === meta['source-draft'] && rule.text === text)) return ran(2, '', 'already added')
    const id = `G${Math.max(0, ...w.rules.map((rule) => numberOf(rule.id))) + 1}.1`
    w.rules.push({ id, text, meta: { ...meta, created: '2026-12-27T10:00:00+0100', updated: '2026-12-27T10:00:00+0100' } })
    return ran(0, `${PRRD}\t${id}\t${lineAt(w.rules.length - 1)}\t\n`)
  }
  if (verb === 'show' && args[1] === '--path' && args[2] === PRRD) return ran(0, w.rules.map((rule, index) => `${lineAt(index)}\t${ruleLine(rule)}\n`).join(''))
  if (verb === 'edit') {
    const [, id, user, expectFlag, expected, replaceFlag, replace] = args
    const at = w.rules.findIndex((rule) => rule.id === id)
    const rule = w.rules[at]
    if (user !== '--user' || expectFlag !== '--expect' || replaceFlag !== '--replace' || rule === undefined || replace === undefined) return ran(2, '', 'usage')
    const line = ruleLine(rule)
    if (line.slice(line.indexOf('**')) !== expected) return ran(2, '', 'BLOCKED')
    const parsed = /^\*\*([GS]\d+\.\d+)\*\* — (.*?)(?: \{([^{}]*)\})?$/.exec(replace)
    if (parsed === null) return ran(2, '', 'not a rule line')
    const meta: Record<string, string> = {}
    for (const entry of (parsed[3] ?? '').split(', ').filter((one) => one !== '')) meta[entry.slice(0, entry.indexOf(':'))] = entry.slice(entry.indexOf(':') + 1)
    // prrdgrep stamps `updated` when the version rose and the caller left it as it was.
    if (versionOf(parsed[1] ?? '') > versionOf(rule.id) && meta.updated !== undefined && meta.updated === rule.meta.updated) meta.updated = '2026-12-27T11:00:00+0100'
    w.rules[at] = { id: parsed[1] ?? '', text: parsed[2] ?? '', meta }
    return ran(0, '')
  }
  return ran(2, '', `unknown: ${verb}`)
}

let worlds = 0

function world(on: any, store: Record<string, unknown> = {}): World {
  const w: World = {
    clock: mock.clock(on, { now: AT }),
    store: new Map(Object.entries(store)),
    files: new Map([[PRRD, '# PRRD\n']]),
    rules: [],
    toasts: [],
    logs: [],
    asks: [],
    checks: [],
    prrdgrep: [],
    extract: () => '[]',
    merge: () => JSON.stringify(MERGED),
    judge: (phrase, rules) => allNew(rules),
    llmExt: 'ok',
    ping: 0,
    pings: [],
    listExit: 0,
    extractDelayMs: 0,
    afterStoreSet: () => undefined,
    session: `${SESSION}-${(worlds += 1)}`,
  }
  seedMasters(on, { read: (key) => (w.store.has(key) ? { value: w.store.get(key) } : undefined) })
  on('store.get', ($: any, e: any) => ({ value: w.store.get(e.key) }))
  on('store.set', ($: any, e: any) => {
    w.store.set(e.key, e.value)
    w.afterStoreSet(e.key)
    return { value: undefined }
  })
  on('store.delete', ($: any, e: any) => {
    w.store.delete(e.key)
    return { value: undefined }
  })
  on('tool.register', ($: any, e: any) => ({ value: { tool: `mcp__${PLUGIN}__${e.name}` } }))
  on('command.register', ($: any, e: any) => ({ value: { command: e.name } }))
  on('env.get', ($: any, e: any) => ({ value: e.name === 'HOME' ? HOME : undefined }))
  on('session.id', () => ({ value: w.session }))
  on('session.root', () => ({ value: ROOT }))
  on('session.repo', () => ({ value: { root: ROOT, remote: null, internal: false, name: null } }))
  const under = (folder: string): string[] => [...w.files.keys()].filter((file) => file.startsWith(`${folder}/`))
  on('fs.exists', ($: any, e: any) => ({ value: w.files.has(e.path) || under(e.path).length > 0 }))
  on('fs.stat', ($: any, e: any) => ({ value: { kind: 'dir', size: 0, mtimeMs: 0, isLink: false, ...(e.resolve ? { realPath: e.path } : {}) } }))
  on('fs.list', ($: any, e: any) => {
    const names = new Set(under(e.path).map((file) => file.slice(e.path.length + 1).split('/')[0]!))
    return { value: [...names].map((name) => ({ name, kind: w.files.has(`${e.path}/${name}`) ? 'file' : 'dir', size: 0, mtimeMs: 1, isLink: false })) }
  })
  on('fs.read', ($: any, e: any) => {
    const text = w.files.get(e.path)
    return text === undefined ? { deny: `ENOENT: no such file or directory, open '${e.path}'` } : { value: text }
  })
  on('fs.write', ($: any, e: any) => {
    w.files.set(e.path, e.text)
    return { value: undefined }
  })
  on('process.run', ($: any, e: any) => {
    const argv: string[] = [...e.argv]
    if (argv[0] === 'llm-ext' && argv[1] === 'classify' && argv[2] === 'ping') {
      w.pings.push(argv.slice(1))
      if (w.ping === 'missing') return { deny: 'spawn llm-ext ENOENT' } // ubs:ignore -- a state of the fake llm-ext in the test world, no secret
      return ran(w.ping, w.ping === 0 ? 'key check: skipped\ndecision call: ok\n' : '', w.ping === 0 ? '' : 'llm-ext: classify ping failed: the local decider could not answer')
    }
    if (argv[0] === 'llm-ext') {
      const request = JSON.parse(e.init?.stdin ?? 'null')
      w.checks.push({ argv: argv.slice(1), request })
      if (w.llmExt === 'missing') return { deny: 'spawn llm-ext ENOENT' } // ubs:ignore -- a state of the fake llm-ext in the test world, no secret
      // An exit with the decision printed: a failed request leaves its rules unanswered (classify.md, exit code 5).
      if (typeof w.llmExt === 'object') {
        const unanswered = request.rules.map((rule: any) => rule.id)
        const printed = { schema: 1, decision: decisionOf({ outcome: 'uncertain', unanswered, candidates: unanswered.map((id: string) => ({ ...candidate(id, null, null), unanswered: true })) }), warnings: [], degraded: [], stopped: null }
        return ran(w.llmExt.exit, w.llmExt.print === true ? JSON.stringify(printed) : '', w.llmExt.stderr ?? '')
      }
      return ran(0, JSON.stringify({ schema: 1, decision: w.judge(request.phrase, request.rules), snapshots: [], usage: {}, cost: { usd: 0.00005 }, warnings: [], degraded: [], stopped: null }))
    }
    if (String(argv[0]).endsWith('/bin/prrdgrep') && argv[1] === '--design-dir' && argv[2] === DESIGN) return prrdgrep(w, argv.slice(3))
    // Any other program is another mod's (the probes of plugin-setup): not this mod's, and it finds nothing.
    return ran(1, '')
  })
  on('model.complete', async ($: any, e: any) => {
    const input = JSON.parse(String(e.prompt))
    const system = String(e.system ?? (e.systemBlocks ?? []).map((block: any) => block.text).join(''))
    const kind = system.startsWith('You turn a message') ? 'extract' : 'merge'
    w.asks.push({ kind, input, prompt: String(e.prompt), model: e.model, maxTokens: e.maxTokens, timeoutMs: e.timeoutMs })
    // A slow extraction answers only once the test has moved the clock that far (MockClock.sleep).
    if (kind === 'extract' && w.extractDelayMs > 0) await w.clock.sleep(w.extractDelayMs)
    const reply = kind === 'extract' ? w.extract(input.message, input.earlier) : w.merge(input.rule, input.newer)
    if (typeof reply !== 'string') return { value: { isAnswered: false, reason: reply.reason, status: 529, error: 'overloaded', usage: USAGE } }
    return { value: { isAnswered: true, text: reply, usage: USAGE } }
  })
  on('ui.toast', ($: any, e: any) => {
    w.toasts.push(e.text)
    return { value: undefined }
  })
  on('ui.log', ($: any, e: any) => {
    w.logs.push(e.text)
    return { value: undefined }
  })
  on('ui.panes', () => ({ value: [] }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('ui.close', () => ({ value: undefined }))
  engineAnswers(on)
  return w
}

const start = ($: any) => $.session.start({ surface: 'terminal', isInteractive: true, cwd: ROOT })
const convert = ($: any, args: string, kind = 'composer') =>
  $.command.run({ command: 'requirements-convert', args, origin: { kind }, presentation: { isFullscreen: false, columns: 80 } })
const command = ($: any, name: string, args = '') => $.command.run({ command: name, args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

/** A draft file as the drafts mod writes it, in the drafts folder of the world. */
function seedDraft(w: World, id: string, text: string, session = 'sess-marked'): void {
  w.files.set(`${DRAFTS}/${id}.md`, renderDraft({ id, created: '2026-11-03T21:15:52+0100', projectRoot: '', repo: '', session, messageId: '', via: 'row', surface: 'terminal', text }))
}
const recordOf = (w: World, id: string): any => JSON.parse(w.files.get(`${DRAFTS}/${id}.conversion.json`) ?? 'null')
const rulesNow = (w: World): string[] => w.rules.map(ruleLine)
const adds = (w: World): string[][] => w.prrdgrep.filter((args) => args[0] === 'add' || args[0] === 'edit')
const on2 = async () => signedOn([AUTO, BY_HAND])

/** Settles the clock until the condition holds: the queued run makes calls a test cannot await (as handoffs.test.ts does). */
async function until(w: World, what: string, holds: () => boolean): Promise<void> {
  for (let look = 0; look < 4000; look++) {
    await w.clock.advance(0)
    if (holds()) return
  }
  throw new Error(`timed out waiting until ${what}`)
}

const CASE_1_RULES: Rule[] = [
  { id: 'G1.1', text: DUPLICATE, meta: {} },
  { id: 'G2.1', text: PREVIOUS, meta: { created: '2026-11-01T10:00:00+0100', updated: '2026-11-01T10:00:00+0100' } },
  { id: 'G3.1', text: U1, meta: {} },
  { id: 'G4.1', text: U2, meta: {} },
]

describe('requirements-converter: off by default, switched by the person', () => {
  test('off by default: a saved draft is not queued, nothing is sent, the conversion by hand refuses', SLOW, async ($, on) => {
    const w = world(on)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    await $.prompt.submit({ text: MESSAGE, wait: false, origin: { kind: 'composer' } })
    await command($, 'requirements-drafts-save')
    await w.clock.advance(RESUME_MS)
    const saved = [...w.files.keys()].filter((file) => file.startsWith(`${DRAFTS}/`))
    expect(saved).toHaveLength(1)
    expect(saved[0]).toMatch(/\.md$/)
    expect(w.asks).toEqual([])
    expect(w.checks).toEqual([])
    expect(w.prrdgrep).toEqual([])
    seedDraft(w, D1, MESSAGE)
    expect((await convert($, D1)).text).toBe(BY_HAND_OFF)
    expect((await convert($, 'pending')).text).toBe(BY_HAND_OFF)
    expect((await convert($, 'status')).text).toBe(
      'requirements-converter: auto off, by hand off. Classifier profile: local-decision, the local decision server (free, nothing leaves the machine; llm-ext never starts it). /requirements-convert profile <name> names another; a remote profile costs money for each check.\nNo draft of this project has a conversion record.',
    )
    expect(w.asks).toEqual([])
  })

  test('a conversion by name from any origin but the person is refused before anything is read, pinged or sent', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 0, candidates: null }, null, 2)}\n`)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    const refused = 'Only the person starts a conversion, by typing /requirements-convert <draft-id> or pending; this run changed nothing.'
    // A plugin's tool that runs a slash command (a subagent can call one) arrives as origin plugin.
    for (const args of [D1, 'pending']) expect((await convert($, args, 'plugin')).text).toBe(refused)
    expect((await convert($, D1, 'task-notification')).text).toBe(refused)
    expect(w.pings).toEqual([])
    expect(w.asks).toEqual([])
    expect(w.checks).toEqual([])
    expect(adds(w)).toEqual([])
    expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 0, candidates: null })
    // The status stays open to every origin.
    expect((await convert($, 'status', 'plugin')).text).toContain(`requirements-converter: draft ${D1} waits to be converted.`)
  })

  test('only the person turns it on with the command; a subagent cannot switch it with the tool', SLOW, async ($, on) => {
    const w = world(on)
    await start($)
    expect((await convert($, 'on', 'task-notification')).text).toBe('Only the person turns the converter on or off with this command; the main agent uses the pillars-switches tool.')
    expect(w.store.has(`switch.${AUTO}`)).toBe(false)
    const denied = await $.tool.call({ tool: TOOL, switch: AUTO, on: true, agentId: 'sub-1' } as any)
    expect(JSON.stringify(denied)).toContain('Only the person and the main agent may switch requirements-converter.auto')
    expect(w.store.has(`switch.${AUTO}`)).toBe(false)
    expect((await convert($, 'on')).text).toBe(ON_TEXT)
    expect((await convert($, 'status')).text).toContain('requirements-converter: auto on, by hand on.')
    expect((await convert($, 'off')).text).toBe('The requirements converter is off: nothing is sent and no rule is written. Saved drafts stay saved.')
    expect((await convert($, 'now please')).text).toBe('Usage: /requirements-convert [on|off|status|pending|<draft-id>|profile [<name>]]')
  })
})

describe("requirements-converter: the USER's three cases and the shapes of a prompt", () => {
  test("case 1, a duplicate: nothing is written and the line names the rule it is already in", SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES)
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    // Measured (the run of 2026-11-18 on the released 14.7.0): r1 a duplicate at 0.67, r2 a weak new at 0.3.
    w.judge = () => decisionOf({ outcome: 'duplicate', rule_id: 'G1.1', candidates: [candidate('G1.1', 'duplicate', 0.67), candidate('G2.1', 'new', 0.3)], confident_new_count: 2 })
    await start($)
    const before = rulesNow(w)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: already in the PRRD: G1.1.`)
    expect(rulesNow(w)).toEqual(before)
    expect(adds(w)).toEqual([])
    expect(recordOf(w, D1).candidates).toEqual([{ text: PHRASE, state: 'checked', verdict: { kind: 'duplicate', rule: 'G1.1' }, rule: null }])
  })

  test('case 2, a previous version found with confidence: Haiku merges it in the form of the rule and one edit writes G2.2', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(1))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    // Constructed: what the USER's case 2 needs, the previous version found at 0.7.
    w.judge = () => decisionOf({ outcome: 'updated_version', rule_id: 'G2.1', candidates: [candidate('G2.1', 'updated_version', 0.7)], confident_new_count: 2 })
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: updated G2.2.`)
    expect(w.asks.map((one) => one.kind)).toEqual(['extract', 'merge'])
    expect(w.asks[1]?.input).toEqual({ rule: PREVIOUS, newer: PHRASE })
    expect(rulesNow(w)).toEqual([
      `- **G2.2** — ${MERGED} {last-draft:${D1}, created:2026-11-01T10:00:00+0100, updated:2026-12-27T11:00:00+0100}`,
      `- **G3.1** — ${U1}`,
      `- **G4.1** — ${U2}`,
    ])
    expect(adds(w).map((args) => args[0])).toEqual(['edit'])
    expect(recordOf(w, D1).candidates[0]).toEqual({ text: PHRASE, state: 'written', verdict: { kind: 'earlier-version', rule: 'G2.1' }, rule: 'G2.2' })
  })

  test('case 2 as it was measured, a weak "new" for the previous version: it waits for a person and the PRRD is unchanged', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(1))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    w.judge = () => decisionOf({ outcome: 'uncertain', candidates: [candidate('G2.1', 'new', 0.31)], confident_new_count: 2 })
    await start($)
    const before = rulesNow(w)
    const line = `requirements-converter: draft ${D1} waits for a person: the check gave no confident answer; look at G2.1.`
    expect((await convert($, D1)).text).toBe(line)
    expect(w.toasts).toContain(`requirements-converter: draft ${D1} waits for you; the transcript and /requirements-convert status say why.`)
    expect(rulesNow(w)).toEqual(before)
    expect(adds(w)).toEqual([])
    expect(w.asks.map((one) => one.kind)).toEqual(['extract'])
  })

  test('case 3, no result: the candidate is added as a new golden rule naming its draft', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: added G5.1.`)
    expect(rulesNow(w).at(-1)).toBe(`- **G5.1** — ${PHRASE} {source-draft:${D1}, last-draft:${D1}, created:2026-12-27T10:00:00+0100, updated:2026-12-27T10:00:00+0100}`)
    expect(adds(w)).toEqual([['add', 'golden', '--user', '--porcelain', '--meta', `source-draft:${D1}`, '--meta', `last-draft:${D1}`, '--', PHRASE]])
    // The extraction got the message as the draft stores it, with no context: no other draft of its session.
    expect(w.asks[0]?.input).toEqual({ earlier: [], message: MESSAGE })
    expect(w.asks[0]?.model).toBe('haiku')
  })

  test('a prompt with no rule adds nothing and asks no classifier', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES)
    seedDraft(w, D1, 'be sure to write a TRDDs about this, and all the derived TRDDs too.')
    w.extract = () => '[]'
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} holds no rule; nothing was written.`)
    expect(w.checks).toEqual([])
    expect(adds(w)).toEqual([])
    expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 1, candidates: [] })
  })

  test('a prompt with several rules adds each as its own rule, and each check sees the rules added before it', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, `${PHRASE} and the button must be green and also the title must be bold`)
    const SAME = 'the background of the loading screen must be blue'
    w.extract = () => JSON.stringify([PHRASE, SAME, 'the title must be bold'])
    // The second candidate says what the first said: it is a duplicate of the rule the first one added.
    w.judge = (phrase, rules) => {
      const first = rules.find((rule) => rule.text === PHRASE)
      return phrase === SAME && first !== undefined
        ? decisionOf({ outcome: 'duplicate', rule_id: first.id, candidates: [candidate(first.id, 'duplicate', 0.8)], confident_new_count: rules.length - 1 })
        : allNew(rules)
    }
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: added G5.1, G6.1; already in the PRRD: G5.1.`)
    expect(w.rules.map((rule) => `${rule.id} ${rule.text}`)).toEqual([`G3.1 ${U1}`, `G4.1 ${U2}`, `G5.1 ${PHRASE}`, `G6.1 the title must be bold`])
    // One rule-check call per candidate (question U3): the one candidate and every rule of that moment, in one request.
    expect(w.checks.map((one) => one.request.phrase)).toEqual([PHRASE, SAME, 'the title must be bold'])
    expect(w.checks.map((one) => one.request.rules.map((rule: any) => rule.id))).toEqual([['G3.1', 'G4.1'], ['G3.1', 'G4.1', 'G5.1'], ['G3.1', 'G4.1', 'G5.1']])
    expect(w.checks[0]?.argv).toEqual(['classify', 'rule-check', '--json', '--profile', 'local-decision', '--min_confidence', '0.6', '--conflict', '0.6'])
  })
})

// The five messages the USER marked on 2026-11-03 (directives 4, 1, 3, 2 and 5 of the mods-expert-developer card
// IG2K6DUY, in the order they were marked), with the rules its worked example expects (the designer's proposal of that
// card, the target of the real-model eval of its card B1FEQVMM). Haiku's replies below ARE those rules: this test shows
// what the mod does with them (context, numbers, the merge of Mark 4), not that a real model finds them.
const MARKS = [
  {
    id: '20261103_211540+0100-a00000000001',
    text: 'note that you do not have to just turn the prompt submitted into a rule.. you must also find the rule among many other informations, smalltalk, code snippets, and  instructions that could be unrelated to the rule. sometimes a 4000 chars prompt will only contain the rule to add to the requirements as a phrase towards the end, or mentioned in the middle of the text. also it should understand when multiple requirements are mentioned, either separate phrases or in the same as a sequence of "and.. and.. and also.. ". each of those must be recognized by the model as separate requirements or not, and each separate requirement should be files as a separate numbered rule in the prrd.md',
    rules: [
      'The requirements-drafts mod finds a requirement wherever it appears in a marked message, even among small talk, code snippets or unrelated instructions.',
      'The requirements-drafts mod treats each requirement in a message as a separate candidate, whether the requirements are separate sentences or one sentence joined by and.',
      'The requirements-drafts mod files each separate requirement as its own numbered rule in the PRRD.',
    ],
  },
  {
    id: '20261103_211552+0100-a00000000002',
    text: 'yes, but i have greater plans for the requirements-draft mod. Not only it should save the draft, but it should correct typos and grammar ertors, improve the wording and make the phrasing sound like a true requirement rule or attributes/properties definition. and they should directly be added to the design/requirements/prrd.md file. and of course, sanitized from secrets first.',
    rules: [
      'The requirements-drafts mod keeps saving every marked message as a requirement draft.',
      'Before adding a requirement, the requirements-drafts mod corrects its typos and grammar errors, improves its wording, and phrases it as a requirement rule or a properties or attributes definition.',
      'The requirements-drafts mod adds each refined requirement directly to design/requirements/PRRD.md.',
      'The requirements-drafts mod redacts secrets from a marked message before any other processing.',
    ],
  },
  { id: '20261103_211602+0100-a00000000003', text: 'be sure to write a TRDDs about this, and all the derived TRDDs too.', rules: [] as string[] },
  {
    id: '20261103_211603+0100-a00000000004',
    text: 'you can take example from the /jr-polish mod to see how it polishes the prompt, but you must not forget that it should make it into a rule or a properties/attributes/measures definition before adding it to the prrd.md',
    rules: ['Before adding a requirement, the requirements-drafts mod phrases it as a rule or as a properties, attributes or measures definition.'],
  },
  {
    id: '20261103_211945+0100-a00000000005',
    text: 'but there is more: sometimes the rule is mentioned in parts, split into different prompts. so you must provide the agent with the context, including in the prompt the previous 2 or 3 prompts that the user marked as to be saved as requirements (but not in the order of when they were marked but in the converssation original order).',
    rules: ['When extracting requirements from a marked message, the requirements-drafts mod also gives the model the two or three previously marked messages, ordered as they were sent, not as they were marked.'],
  },
] as const
const G19 = MARKS[1].rules[1]
const G19_2 = 'Before adding a requirement, the requirements-drafts mod corrects its typos and grammar errors, improves its wording, and phrases it as a requirement rule or a properties, attributes or measures definition.'

describe('requirements-converter: the five-message set', () => {
  test('five marked messages: 3, 4, 0, 1 and 1 candidates, Mark 4 merged into G19, the context of each mark from its session', SLOW, async ($, on) => {
    const w = world(on, await on2())
    // The 14-rule PRRD of the worked example; its wording is not in this repository, so each rule is a stand-in.
    w.rules = Array.from({ length: 14 }, (_, n) => ({ id: `G${n + 1}.1`, text: `fixture rule ${n + 1} of the fourteen`, meta: {} }))
    for (const mark of MARKS) seedDraft(w, mark.id, mark.text)
    w.extract = (message) => JSON.stringify(MARKS.find((mark) => mark.text === message)?.rules ?? ['not one of the five'])
    w.judge = (phrase, rules) => {
      const earlier = rules.find((rule) => rule.text === G19)
      return phrase === MARKS[3].rules[0] && earlier !== undefined
        ? decisionOf({ outcome: 'updated_version', rule_id: earlier.id, candidates: [candidate(earlier.id, 'updated_version', 0.72)], confident_new_count: rules.length - 1 })
        : allNew(rules)
    }
    w.merge = (rule, newer) => JSON.stringify(rule === G19 && newer === MARKS[3].rules[0] ? G19_2 : 'unexpected merge')
    await start($)
    const lines: string[] = []
    for (const mark of MARKS) lines.push((await convert($, mark.id)).text)
    expect(lines).toEqual([
      `requirements-converter: draft ${MARKS[0].id} converted: added G15.1, G16.1, G17.1.`,
      `requirements-converter: draft ${MARKS[1].id} converted: added G18.1, G19.1, G20.1, G21.1.`,
      `requirements-converter: draft ${MARKS[2].id} holds no rule; nothing was written.`,
      `requirements-converter: draft ${MARKS[3].id} converted: updated G19.2.`,
      `requirements-converter: draft ${MARKS[4].id} converted: added G22.1.`,
    ])
    expect(w.rules.slice(14).map((rule) => `${rule.id} ${rule.text}`)).toEqual([
      `G15.1 ${MARKS[0].rules[0]}`,
      `G16.1 ${MARKS[0].rules[1]}`,
      `G17.1 ${MARKS[0].rules[2]}`,
      `G18.1 ${MARKS[1].rules[0]}`,
      `G19.2 ${G19_2}`,
      `G20.1 ${MARKS[1].rules[2]}`,
      `G21.1 ${MARKS[1].rules[3]}`,
      `G22.1 ${MARKS[4].rules[0]}`,
    ])
    expect(w.rules[18]?.meta['source-draft']).toBe(MARKS[1].id)
    expect(w.rules[18]?.meta['last-draft']).toBe(MARKS[3].id)
    // The context of each mark: up to three drafts of its session saved before it, in the order they were saved
    // (the USER asked for the order they were sent; a draft does not store it, increment 8 of the card).
    const extractions = w.asks.filter((one) => one.kind === 'extract').map((one) => one.input.earlier)
    expect(extractions).toEqual([[], [MARKS[0].text], [MARKS[0].text, MARKS[1].text], [MARKS[0].text, MARKS[1].text, MARKS[2].text], [MARKS[1].text, MARKS[2].text, MARKS[3].text]])
  })
})

describe('requirements-converter: every stop leaves the draft saved and writes nothing', () => {
  // A classifier that answered the ping and gives no answer in the middle of a draft (the main agent's rulings of
  // 2026-12-27): the draft stops before anything is written, the line says the way out, the attempt COUNTS, the queued
  // run stops, and the toast comes once per session. It is never read as a new rule.
  const WAY_OUT = '; llm-ext never starts the local decision server: start it, or the person names another classifier profile with /requirements-convert profile <name> (a remote profile costs money)'
  const TAIL = ` The draft stays saved and nothing more was written; it is tried again at the next session start or with /requirements-convert ${D1}.`
  const noAnswerCases: Array<{ name: string; set: (w: World) => void; why: string }> = [
    { name: 'no decision server (exit 5, the decision printed with every rule unanswered)', set: (w) => (w.llmExt = { exit: 5, print: true }), why: 'the classifier gave no answer (llm-ext ended with exit code 5 on profile local-decision)' },
    { name: 'a refused profile (exit 1 with the message of a refused profile)', set: (w) => (w.llmExt = { exit: 1, stderr: "llm-ext: classify rule-check does not accept profile 'free' (type 'free'); accepted profile types: classifier." }), why: 'the classifier gave no answer (llm-ext ended with exit code 1 on profile local-decision)' },
    { name: 'no key (exit 3)', set: (w) => (w.llmExt = { exit: 3 }), why: 'the classifier gave no answer (llm-ext ended with exit code 3 on profile local-decision)' },
    { name: "llm-ext's own time limit (exit 124)", set: (w) => (w.llmExt = { exit: 124, print: true }), why: 'the classifier gave no answer (llm-ext ended with exit code 124 on profile local-decision)' },
    { name: 'a call that does not end in time', set: (w) => (w.llmExt = 'missing'), why: 'llm-ext could not start or did not finish in 120 s' },
  ]
  for (const one of noAnswerCases) {
    test(`the classifier gives no answer, ${one.name}: nothing is written, the attempt counts, the draft waits`, SLOW, async ($, on) => {
      const w = world(on, await on2())
      w.rules = structuredClone(CASE_1_RULES)
      seedDraft(w, D1, MESSAGE)
      w.extract = () => JSON.stringify([PHRASE])
      one.set(w)
      await start($)
      const before = rulesNow(w)
      const line = `requirements-converter: the conversion of draft ${D1} stopped: ${one.why}${WAY_OUT}.${TAIL}`
      expect((await convert($, D1)).text).toBe(line)
      expect(rulesNow(w)).toEqual(before)
      expect(adds(w)).toEqual([])
      // The attempt counts; the candidate is kept, so a next run asks Haiku no second time.
      expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 1, candidates: [{ text: PHRASE, state: 'pending', verdict: null, rule: null }] })
      expect((await convert($, 'status')).text).toContain(`requirements-converter: draft ${D1} waits to be converted.`)
      // A second run in the same session says it again in the line, but not in a toast.
      expect((await convert($, D1)).text).toBe(line)
      expect(w.toasts.filter((toast) => toast.includes('stopped'))).toEqual([`requirements-converter: the conversion of draft ${D1} stopped; the transcript says why.`])
      expect(w.asks.map((ask) => ask.kind)).toEqual(['extract'])
      expect(w.checks.every((check) => check.argv.join(' ').includes('--profile local-decision'))).toBe(true)
    })
  }

  test('any other exit of llm-ext is a failure of its own: nothing is written, the attempt counts, the line names the exit', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES)
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    for (const [exit, stderr] of [[6, ''], [1, 'llm-ext: the plan needs 25 requests, over the limit of 8']] as const) {
      w.llmExt = { exit, stderr }
      expect((await convert($, D1)).text).toBe(`requirements-converter: the conversion of draft ${D1} stopped: llm-ext ended with exit code ${exit} on profile local-decision.${TAIL}`)
    }
    expect(adds(w)).toEqual([])
    expect(recordOf(w, D1).attempts).toBe(1)
    expect(w.toasts.filter((toast) => toast.includes('stopped'))).toHaveLength(2)
  })

  test('the classifier with no answer in a draft stops the queued run: the drafts after it are not taken', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES)
    const D2 = '20261103_211600+0100-0123456789ab'
    for (const id of [D1, D2]) {
      seedDraft(w, id, MESSAGE)
      w.files.set(`${DRAFTS}/${id}.conversion.json`, `${JSON.stringify({ schema: 1, draft: id, attempts: 0, candidates: null }, null, 2)}\n`)
    }
    w.extract = () => JSON.stringify([PHRASE])
    w.llmExt = { exit: 5 }
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the first draft stopped', () => w.logs.some((log) => log.includes(`the conversion of draft ${D1} stopped`)))
    await w.clock.advance(0)
    expect(w.asks).toHaveLength(1)
    expect(recordOf(w, D2)).toEqual({ schema: 1, draft: D2, attempts: 0, candidates: null })
    expect(recordOf(w, D1).attempts).toBe(1)
  })

  test('Haiku gives no answer: nothing is stored or written, and the line says why', SLOW, async ($, on) => {
    const w = world(on, await on2())
    seedDraft(w, D1, MESSAGE)
    w.extract = () => ({ reason: 'api-error' })
    await start($)
    expect((await convert($, D1)).text).toContain(`the conversion of draft ${D1} stopped: Haiku gave no answer to the breaking up of the draft (api-error).`)
    expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 1, candidates: null })
    expect(w.checks).toEqual([])
    expect(adds(w)).toEqual([])
  })

  test('a reply that is not a list of rules is a failed extraction, never a guess', SLOW, async ($, on) => {
    const w = world(on, await on2())
    seedDraft(w, D1, MESSAGE)
    w.extract = () => `Here are the rules:\n- ${PHRASE}`
    await start($)
    expect((await convert($, D1)).text).toContain("stopped: Haiku's reply was not a list of rules (not-json).")
    expect(recordOf(w, D1).candidates).toBe(null)
    expect(adds(w)).toEqual([])
  })

  test('no PRRD: only the hint, nothing leaves the machine, and no attempt is used up, however many session starts', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.files.delete(PRRD)
    seedDraft(w, D1, MESSAGE)
    await start($)
    // By hand, with no record yet: no record is written, and the line says only the command tries it again.
    expect((await convert($, D1)).text).toBe(
      `requirements-converter: the conversion of draft ${D1} stopped: this project has no PRRD; run prrdgrep init --scope project to make one. The draft stays saved and nothing more was written; /requirements-convert ${D1} tries it again.`,
    )
    expect(w.files.has(`${DRAFTS}/${D1}.conversion.json`)).toBe(false)
    // A draft that waits, through four session starts with auto on: no attempt counts, so it never waits for a person.
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 0, candidates: null }, null, 2)}\n`)
    for (let run = 1; run <= 4; run++) {
      await start($)
      await w.clock.advance(RESUME_MS)
      await until(w, `the stop of start ${run}`, () => w.logs.filter((log) => log.includes('this project has no PRRD')).length === run)
    }
    expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 0, candidates: null })
    expect(w.logs.filter((log) => log.includes('this project has no PRRD')).at(-1)).toContain(`it is tried again at the next session start or with /requirements-convert ${D1}.`)
    expect((await convert($, 'status')).text).toContain(`requirements-converter: draft ${D1} waits to be converted.`)
    expect(w.asks).toEqual([])
    expect(w.checks).toEqual([])
  })

  test('a partial listing of the PRRD stops the run with its reason, before any check', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES)
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    w.listExit = 3
    await start($)
    expect((await convert($, D1)).text).toContain('stopped: the rules of the PRRD could not be read (list-exit, exit 3).')
    expect(w.checks).toEqual([])
    expect(adds(w)).toEqual([])
  })

  test('another session holds the lease of the draft: it is left alone', SLOW, async ($, on) => {
    const w = world(on, { ...(await on2()), [`requirements-converter.lease.${D1}`]: { session: 'another', until: AT + 60_000 } })
    seedDraft(w, D1, MESSAGE)
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} is being converted in another session.`)
    expect(w.asks).toEqual([])
    // The lease of the other session stays where it is.
    expect(w.store.get(`requirements-converter.lease.${D1}`)).toEqual({ session: 'another', until: AT + 60_000 })
  })

  test('two sessions take the free lease at once: the one whose write did not stand reads it back and goes no further', SLOW, async ($, on) => {
    const w = world(on, await on2())
    seedDraft(w, D1, MESSAGE)
    const key = `requirements-converter.lease.${D1}`
    // Another session writes the lease right after this one's write, as if both had found it free.
    w.afterStoreSet = (k) => {
      if (k === key) w.store.set(key, { session: 'another', until: AT + 60_000 })
    }
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} is being converted in another session.`)
    expect(w.asks).toEqual([])
    expect(w.store.get(key)).toEqual({ session: 'another', until: AT + 60_000 })
  })

  test('another session takes the draft over mid-run: this run stops, writes nothing more, and leaves the other lease in place', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    const key = `requirements-converter.lease.${D1}`
    // While Haiku breaks the draft up, another session takes the lease over (this one's lapsed there, say).
    w.extract = () => {
      w.store.set(key, { session: 'another', until: AT + 60 * 60_000 })
      return JSON.stringify([PHRASE])
    }
    await start($)
    expect((await convert($, D1)).text).toBe(
      `requirements-converter: the conversion of draft ${D1} stopped: another session took the draft over. The draft stays saved and nothing more was written; it is tried again at the next session start or with /requirements-convert ${D1}.`,
    )
    expect(adds(w)).toEqual([])
    expect(w.checks).toEqual([])
    expect(w.store.get(key)).toEqual({ session: 'another', until: AT + 60 * 60_000 })
  })
})

describe('requirements-converter: the classifier is asked before any draft is taken', () => {
  const DOWN = `requirements-converter: the classifier on profile local-decision gave no answer (llm-ext classify ping ended with exit code 5), so no draft was taken; llm-ext never starts the local decision server: start it, or the person names another classifier profile with /requirements-convert profile <name> (a remote profile costs money). The drafts stay saved and wait.`
  const waiting = (w: World): void => {
    seedDraft(w, D1, MESSAGE)
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 0, candidates: null }, null, 2)}\n`)
  }

  test('a ping without an answer: no draft is taken, nothing counts, one line and one toast per session; a session start asks again', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    waiting(w)
    w.extract = () => JSON.stringify([PHRASE])
    w.ping = 5
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the ping was answered', () => w.logs.includes(DOWN))
    await w.clock.advance(0)
    expect(w.pings).toEqual([['classify', 'ping', '--profile', 'local-decision']])
    expect(w.asks).toEqual([])
    expect(w.checks).toEqual([])
    expect(recordOf(w, D1)).toEqual({ schema: 1, draft: D1, attempts: 0, candidates: null })
    expect(w.toasts).toContain('requirements-converter: the classifier gave no answer, so no draft was converted; the transcript says why.')
    // A new session start asks again, once; the line and the toast are not shown twice in one session.
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the second ping', () => w.pings.length === 2)
    await w.clock.advance(0)
    expect(w.logs.filter((log) => log === DOWN)).toHaveLength(1) // ubs:ignore -- a log line compared with a fixed test message, no secret
    expect(w.toasts.filter((toast) => toast.includes('gave no answer'))).toHaveLength(1)
    expect(recordOf(w, D1).attempts).toBe(0)
    // With an answer at the next start, the draft is converted.
    w.ping = 0
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the draft is converted', () => recordOf(w, D1)?.candidates?.[0]?.state === 'written') // ubs:ignore -- the state word of a converted rule in the draft record, no secret
    expect(w.pings).toHaveLength(3)
  })

  test('the command by hand asks the classifier each time, and takes no draft while it does not answer', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    w.ping = 5
    await start($)
    expect((await convert($, D1)).text).toBe(DOWN)
    expect(w.files.has(`${DRAFTS}/${D1}.conversion.json`)).toBe(false)
    expect(w.asks).toEqual([])
    w.ping = 'missing'
    expect((await convert($, D1)).text).toContain('gave no answer (llm-ext could not start or did not finish in 60 s), so no draft was taken')
    w.ping = 0
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: added G5.1.`)
    expect(w.pings).toHaveLength(3)
  })

  test('a profile the person named is asked with --no-call, so the ping sends no paid question', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    await convert($, 'profile or-jev')
    await convert($, D1)
    expect(w.pings).toEqual([['classify', 'ping', '--profile', 'or-jev', '--no-call']])
  })
})

describe('requirements-converter: a draft is converted once', () => {
  test('a command for a draft the queued run is extracting changes nothing: one extraction and one set of rules', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 0, candidates: null }, null, 2)}\n`)
    w.extract = () => JSON.stringify([PHRASE])
    w.extractDelayMs = 5_000
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the queued run is extracting', () => w.asks.length === 1)
    const busy = `requirements-converter: draft ${D1} is being converted in this session already; this run changed nothing.`
    expect((await convert($, D1)).text).toBe(busy)
    expect((await convert($, 'pending')).text).toBe(busy)
    await w.clock.advance(5_000)
    await until(w, 'the queued run is done', () => recordOf(w, D1)?.candidates?.[0]?.state === 'written') // ubs:ignore -- the state word of a converted rule in the draft record, no secret
    expect(w.asks).toHaveLength(1)
    expect(w.rules.map((rule) => rule.id)).toEqual(['G3.1', 'G4.1', 'G5.1'])
    expect(adds(w)).toHaveLength(1)
    // The run that ended dropped its own lease; the refused commands touched none.
    expect(w.store.has(`requirements-converter.lease.${D1}`)).toBe(false)
  })

  test('a session start with nothing waiting leaves the automatic conversion working: a draft saved later is converted', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    await w.clock.advance(RESUME_MS)
    await w.clock.advance(0)
    // Nothing waited, so the resume took nothing and asked no classifier.
    expect(w.pings).toEqual([])
    await $.prompt.submit({ text: MESSAGE, wait: false, origin: { kind: 'composer' } })
    await command($, 'requirements-drafts-save')
    const draft = ([...w.files.keys()].find((file) => file.startsWith(`${DRAFTS}/`) && file.endsWith('.md')) ?? '').slice(DRAFTS.length + 1, -'.md'.length)
    await until(w, 'the draft saved later is converted', () => recordOf(w, draft)?.candidates?.[0]?.state === 'written') // ubs:ignore -- the state word of a converted rule in the draft record, no secret
    expect(w.rules.map((rule) => rule.id)).toEqual(['G3.1', 'G4.1', 'G5.1'])
  })

  test('with auto on a saved draft gets its record at once, is converted on the timer, and a new session start does not repeat it', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    await $.prompt.submit({ text: MESSAGE, wait: false, origin: { kind: 'composer' } })
    await command($, 'requirements-drafts-save')
    const draft = ([...w.files.keys()].find((file) => file.startsWith(`${DRAFTS}/`) && file.endsWith('.md')) ?? '').slice(DRAFTS.length + 1, -'.md'.length)
    expect(draft).toMatch(/^\d{8}_\d{6}[+-]\d{4}-[0-9a-f]{12}$/)
    await until(w, 'the draft is converted', () => recordOf(w, draft)?.candidates?.[0]?.state === 'written') // ubs:ignore -- the state word of a converted rule in the draft record, no secret
    expect(w.rules.map((rule) => rule.id)).toEqual(['G3.1', 'G4.1', 'G5.1'])
    expect(w.logs).toContain(`requirements-converter: draft ${draft} converted: added G5.1.`)
    await start($)
    await w.clock.advance(RESUME_MS)
    await w.clock.advance(0)
    expect(w.asks).toHaveLength(1)
    expect(adds(w)).toHaveLength(1)
  })

  // A run that died in the middle of a merge leaves its candidate in `writing` with the earlier version it was merging.
  const midMerge = (w: World): void => {
    seedDraft(w, D1, MESSAGE)
    const candidates = [{ text: PHRASE, state: 'writing', verdict: { kind: 'earlier-version', rule: 'G2.1' }, rule: null }]
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 1, candidates }, null, 2)}\n`)
  }

  test('a run that died after its merge landed: the rule at the next version names this draft, so nothing is written again', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = [{ id: 'G2.2', text: MERGED, meta: { 'last-draft': D1, created: '2026-11-01T10:00:00+0100', updated: '2026-12-27T11:00:00+0100' } }, ...structuredClone(CASE_1_RULES.slice(2))]
    midMerge(w)
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: updated G2.2.`)
    expect(adds(w)).toEqual([])
    expect(w.asks).toEqual([])
    expect(recordOf(w, D1).candidates[0]).toEqual({ text: PHRASE, state: 'written', verdict: { kind: 'earlier-version', rule: 'G2.1' }, rule: 'G2.2' })
  })

  test('a run that died before its merge, while somebody else changed the rule: it waits for a person, nothing is written', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = [{ id: 'G2.2', text: 'the load panel is opaque', meta: { 'last-draft': '20261101_100000+0100-aaaaaaaaaaaa' } }, ...structuredClone(CASE_1_RULES.slice(2))]
    midMerge(w)
    await start($)
    const before = rulesNow(w)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} waits for a person: the rule changed before the write; look at G2.2.`)
    expect(rulesNow(w)).toEqual(before)
    expect(adds(w)).toEqual([])
    expect(w.asks).toEqual([])
    expect(recordOf(w, D1).candidates[0]).toEqual({ text: PHRASE, state: 'checked', verdict: { kind: 'uncertain', why: 'rule-changed', rules: ['G2.2'] }, rule: null })
  })

  test('a draft that waits is resumed after a session start, and a run that died after its add finishes without a second add', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = [...structuredClone(CASE_1_RULES.slice(2)), { id: 'G5.1', text: PHRASE, meta: { 'source-draft': D1, 'last-draft': D1 } }]
    seedDraft(w, D1, MESSAGE)
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 1, candidates: [{ text: PHRASE, state: 'writing', verdict: { kind: 'new' }, rule: null }] }, null, 2)}\n`)
    await start($)
    await w.clock.advance(RESUME_MS)
    await until(w, 'the draft is finished', () => recordOf(w, D1)?.candidates?.[0]?.state === 'written') // ubs:ignore -- the state word of a converted rule in the draft record, no secret
    expect(recordOf(w, D1).candidates[0].rule).toBe('G5.1')
    expect(adds(w)).toEqual([])
    expect(w.asks).toEqual([])
    expect(w.rules).toHaveLength(3)
  })

  test('three runs that fail make the draft wait for a person; the auto run leaves it, the command by hand tries again', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.files.set(`${DRAFTS}/${D1}.conversion.json`, `${JSON.stringify({ schema: 1, draft: D1, attempts: 0, candidates: null }, null, 2)}\n`)
    // A reply that is no list of rules: each run after a good ping counts, as every stop after a good ping does.
    w.extract = () => 'I could not find a rule.'
    for (let run = 1; run <= 3; run++) {
      await start($)
      await w.clock.advance(RESUME_MS)
      await until(w, `run ${run}`, () => recordOf(w, D1)?.attempts === run && w.asks.length === run) // ubs:ignore -- counters of runs and questions in the test world, no secret
    }
    await start($)
    await w.clock.advance(RESUME_MS)
    await w.clock.advance(0)
    expect(w.asks).toHaveLength(3)
    expect((await convert($, 'status')).text).toContain(`requirements-converter: draft ${D1} waits for a person: 3 runs did not finish it; /requirements-convert ${D1} tries again.`)
    w.extract = () => JSON.stringify([PHRASE])
    expect((await convert($, 'pending')).text).toBe(`requirements-converter: draft ${D1} converted: added G5.1.`)
    expect(w.asks).toHaveLength(4)
  })
})

describe('requirements-converter: secrets and the debug log', () => {
  test('a secret in the draft reaches neither Haiku, llm-ext, the PRRD nor the debug log, which holds no text', SLOW, async ($, on) => {
    const w = world(on, { ...(await on2()), ...(await signedOn([DEBUG])) })
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, `the deploy job reads ${SECRET} from the vault. ${PHRASE}`)
    // A model that repeats what it read: the label of the mask, never the secret.
    w.extract = (message) => JSON.stringify([message.slice(0, message.indexOf(' from the vault')), PHRASE])
    await start($)
    expect((await convert($, D1)).text).toBe(`requirements-converter: draft ${D1} converted: added G5.1, G6.1.`)
    expect(w.asks[0]?.prompt).not.toContain(SECRET)
    expect(w.asks[0]?.prompt).toContain('[REDACTED:')
    for (const one of w.checks) expect(JSON.stringify(one.request)).not.toContain(SECRET)
    expect(rulesNow(w).join('\n')).not.toContain(SECRET)
    await until(w, 'the debug log is written', () => (w.files.get(LOG) ?? '').includes('event=done'))
    const log = w.files.get(LOG) ?? ''
    for (const leaked of [SECRET, PHRASE, 'deploy job', 'vault']) expect(log).not.toContain(leaked)
    expect(log).toContain(`event=extract draft=${D1} outcome=ok count=2 redacted=1`)
    expect(log).toContain(`event=add draft=${D1} outcome=ok rule=G5.1 exit=0`)
  })
})
describe('requirements-converter: the classifier profile', () => {
  const LOCAL = 'Classifier profile: local-decision, the local decision server (free, nothing leaves the machine; llm-ext never starts it). /requirements-convert profile <name> names another; a remote profile costs money for each check.'
  const NAMED = 'Classifier profile: or-jev, named by the person. A remote profile costs money for each check; /requirements-convert profile local-decision goes back to the local one.'

  test('the check runs on local-decision unless the person names another profile, which the status shows with its cost', SLOW, async ($, on) => {
    const w = world(on, await on2())
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    expect((await convert($, 'profile')).text).toBe(LOCAL)
    expect((await convert($, 'status')).text).toContain(`auto on, by hand on. ${LOCAL}`)
    expect((await convert($, 'profile or-jev')).text).toBe(NAMED)
    expect((await convert($, 'status')).text).toContain(NAMED)
    await convert($, D1)
    expect(w.checks[0]?.argv.slice(3, 5)).toEqual(['--profile', 'or-jev'])
    expect((await convert($, 'profile local-decision')).text).toBe(LOCAL)
  })

  test('only the person names a profile, and a name that is not plain is refused before it reaches a command line', SLOW, async ($, on) => {
    const w = world(on, await on2())
    await start($)
    expect((await convert($, 'profile or-jev', 'task-notification')).text).toBe('Only the person names the classifier profile, by typing this command.')
    for (const name of ['--json', 'a b', '../x', 'x/y', 'a;b']) {
      expect((await convert($, `profile ${name}`)).text).toBe('Not a plain profile name (letters, digits, _ and -, not starting with -): nothing was changed.')
    }
    expect(w.store.has('requirements-converter.profile')).toBe(false)
    expect((await convert($, 'profile')).text).toBe(LOCAL)
  })

  test('a profile written into the store from outside the plugin is not used: the check stays on local-decision', SLOW, async ($, on) => {
    const w = world(on, { ...(await on2()), 'requirements-converter.profile': { v: 'or-jev', at: 1, sig: 'not the signature' } })
    w.rules = structuredClone(CASE_1_RULES.slice(2))
    seedDraft(w, D1, MESSAGE)
    w.extract = () => JSON.stringify([PHRASE])
    await start($)
    expect((await convert($, 'profile')).text).toBe(LOCAL)
    await convert($, D1)
    expect(w.checks[0]?.argv.slice(3, 5)).toEqual(['--profile', 'local-decision'])
  })
})
