// Tests of the pure logic of the requirements-converter mod (TRDD-WYTB5TM5, increment 1): the conversion record of a
// draft and the moves of a candidate, the stored form of a candidate, the Haiku reply, the argument lists of the CLI
// calls, the reading of a check result, and the debug-log line. Nothing here calls llm-ext, a model or prrdgrep: every
// CLI answer below is a document written in this file.
//
// WHERE THE CHECK DOCUMENTS COME FROM. The `decision` fields follow the section "llm-ext classify rule-check" of
// classify.md of the installed llm-externalizer plugin 14.7.1 (cited by section title only: line numbers move with
// every release of that plugin). "Measured" marks figures of a real run
// recorded on the card or in that reference; "constructed" marks a document written by hand in the same shape. The
// envelope around `decision` was not read from a real run. The rule ids of the example (r1, r2, u1, u2) are written as
// PRRD ids here, because the converter only sends PRRD ids.
import { describe, expect, test } from 'claude-code/testing'

import {
  CANDIDATE_STATES,
  MAX_ATTEMPTS,
  MAX_CONVERT_BYTES,
  NOT_LOGGED,
  PRRDGREP_LIST_TIMEOUT_MS,
  PRRDGREP_WRITE_TIMEOUT_MS,
  RULE_CHECK_TIMEOUT_MS,
  converterLogLine,
  designDirOf,
  isNormalised,
  moveCandidate,
  newRecord,
  normaliseCandidate,
  overCapVerdict,
  parseExtraction,
  parseRecord,
  prrdgrepAddCall,
  prrdgrepListCall,
  readRuleCheck,
  recordName,
  renderRecord,
  ruleCheckCall,
  startAttempt,
  storeCandidates,
  type Candidate,
  type CandidateState,
  type CheckVerdict,
  type ConversionRecord,
  type LogFacts,
  type RuleForCheck,
} from '../requirements-converter/logic'

const DRAFT = '20261103_211552+0100-9c6f86ede687'
const OTHER_DRAFT = '20261104_090000-0500-0123456789ab'
// The USER's example of 2026-11-04 (quoted on the card): the phrase, the duplicate, the previous version.
const PHRASE = 'the loading screen background should be blue'
const DUPLICATE = 'make the background color of the loading dialog of a shade of blue'
const PREVIOUS = 'the background of the load panel must not be transparent.'
const CONTEXT = 'We implemented the loading screen, but we need to improve the style. Let me see how is it now.'
// A fake token with the real shape, joined at run time so no scanner of this repository reads a whole one in the source.
const SECRET = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')
// Other shapes the redactor takes (the ones the debug-log tests use), each joined at run time for the same reason.
// cspell:ignore IOSFODNN
const OTHER_SECRETS = [
  ['AK', 'IA', 'IOSFODNN7EXAMPLE'].join(''),
  ['eyJ', 'hbGciOiJIUzI1NiJ9', '.', 'eyJzdWIiOiIxMjM0NTY3ODkwIn0', '.', 'dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'].join(''),
  ['sk-', 'ant-', 'api03-', 'AbCdEfGhIjKlMnOpQrStUvWx'].join(''),
  `Authorization: Bearer ${['abc', '.def', '.ghi'].join('')}`,
  `password=${['hunter2', 'hunter2'].join('')}`,
  `API_KEY=${['zzTop', 'SecretValue99'].join('')}`,
]

const PLACE = { pluginRoot: '/opt/plugins/three-pillars', draftsDir: '/work/app/design/requirements-drafts' }
const NEW: CheckVerdict = { kind: 'new' }

/** The record a function returned, or a failed test that names the refusal. */
function recordOf(result: ConversionRecord | { refuse: string }): ConversionRecord {
  if ('refuse' in result) throw new Error(`refused: ${result.refuse}`)
  return result
}

/** A record with one candidate in each state, as a conversion half-way through would leave it. */
function fullRecord(): ConversionRecord {
  const candidates: Candidate[] = [
    { text: PHRASE, state: 'pending', verdict: null, rule: null },
    { text: DUPLICATE, state: 'checked', verdict: { kind: 'duplicate', rule: 'G1.1' }, rule: null },
    { text: PREVIOUS, state: 'checked', verdict: { kind: 'uncertain', why: 'ambiguous', rules: ['G2.1', 'G7.3'] }, rule: null },
    { text: 'every draft keeps its id', state: 'writing', verdict: { kind: 'earlier-version', rule: 'G2.1' }, rule: null },
    { text: 'the settings page has a search field', state: 'written', verdict: NEW, rule: 'G9.1' },
  ]
  return { schema: 1, draft: DRAFT, attempts: 2, candidates }
}

type Entry = Record<string, unknown>
/** The parsed record file of fullRecord(): its five candidates, one per place, and any other key a test adds. */
type RecordFile = Record<string, unknown> & { candidates: [Entry, Entry, Entry, Entry, Entry] }

/** The record file of fullRecord() with one change made to the parsed document. */
function changed(change: (document: RecordFile) => void): string {
  const document: RecordFile = JSON.parse(renderRecord(fullRecord()))
  change(document)
  return JSON.stringify(document)
}

describe('the conversion record of one draft', () => {
  test('the record is named <draft-id>.conversion.json, and only a draft id gets a name', () => {
    expect(recordName(DRAFT)).toBe(`${DRAFT}.conversion.json`)
    // The duplicate check of the drafts mod takes every name that ends with -<hash12>.md for a draft: the record is none.
    expect(recordName(DRAFT)?.endsWith('.md')).toBe(false)
    for (const bad of ['', '../../etc/passwd', `${DRAFT}/x`, `../${DRAFT}`, `${DRAFT}.md`, `${DRAFT} `, 'placeholder']) {
      expect(recordName(bad)).toBeUndefined()
      expect('refuse' in newRecord(bad)).toBe(true)
    }
  })

  test('a new record and a record with a candidate in every state read back as written, as the same bytes', () => {
    const fresh = recordOf(newRecord(DRAFT))
    expect(fresh).toEqual({ schema: 1, draft: DRAFT, attempts: 0, candidates: null })
    expect(parseRecord(renderRecord(fresh), DRAFT)).toEqual(fresh)
    // A record with a candidate in every state.
    const text = renderRecord(fullRecord())
    expect(text.endsWith('}\n')).toBe(true)
    const read = parseRecord(text, DRAFT)
    expect(read).toEqual(fullRecord())
    expect(renderRecord(read as ConversionRecord)).toBe(text)
  })

  test('a file that is not a record is an error value, each kind with its own name', () => {
    const good = renderRecord(fullRecord())
    expect(parseRecord(good.slice(0, good.length - 20), DRAFT)).toEqual({ error: 'record-not-json' })
    expect(parseRecord('', DRAFT)).toEqual({ error: 'record-not-json' })
    expect(parseRecord('[]', DRAFT)).toEqual({ error: 'not-a-record' })
    expect(parseRecord('null', DRAFT)).toEqual({ error: 'not-a-record' })
    expect(parseRecord(changed((d) => delete d.attempts), DRAFT)).toEqual({ error: 'not-a-record' })
    expect(parseRecord(changed((d) => (d.note = 'x')), DRAFT)).toEqual({ error: 'not-a-record' })
    expect(parseRecord(changed((d) => (d.schema = 2)), DRAFT)).toEqual({ error: 'unknown-schema' })
    // A record copied beside another draft names the draft it came from.
    expect(parseRecord(good, OTHER_DRAFT)).toEqual({ error: 'other-draft' })
    expect(parseRecord(changed((d) => (d.candidates = {} as never)), DRAFT)).toEqual({ error: 'bad-candidates' })
  })

  test('a candidate that claims more than its state allows is an error value, never a guess', () => {
    const bad: Array<(d: RecordFile) => void> = [
      (d) => (d.candidates[4].rule = null), // written without the id of its rule
      (d) => (d.candidates[4].rule = 'the rule'), // an id that is no rule id
      (d) => (d.candidates[0].verdict = { kind: 'new' }), // pending with a verdict
      (d) => (d.candidates[1].state = 'writing'), // a write after a duplicate
      (d) => (d.candidates[2].state = 'writing'), // a write after an uncertain check
      (d) => (d.candidates[1].verdict = null), // checked without a verdict
      (d) => (d.candidates[3].rule = 'G2.2'), // a rule id before the write landed
      (d) => (d.candidates[0].state = 'done'), // a state this file does not know
      (d) => (d.candidates[0].text = `${PHRASE}  twice`), // not the stored form
      (d) => (d.candidates[0].text = `${PHRASE}\nand more`),
      (d) => (d.candidates[1].verdict = { kind: 'duplicate', rule: 'G1.1', note: 'x' }), // a key this file does not know
      (d) => (d.candidates[2].verdict = { kind: 'uncertain', why: 'because', rules: [] }),
      (d) => (d.candidates[0].error = 'text of an error'),
      (d) => d.candidates.push('a text' as never), // an entry that is no candidate at all
    ]
    for (const change of bad) expect(parseRecord(changed(change), DRAFT)).toEqual({ error: 'bad-candidates' })
  })

  test('of the 16 moves between states only pending to checked, checked to writing and writing to written are made', () => {
    const at: Record<CandidateState, Candidate> = {
      pending: { text: PHRASE, state: 'pending', verdict: null, rule: null },
      checked: { text: PHRASE, state: 'checked', verdict: NEW, rule: null },
      writing: { text: PHRASE, state: 'writing', verdict: NEW, rule: null },
      written: { text: PHRASE, state: 'written', verdict: NEW, rule: 'G5.1' },
    }
    const legal = new Set(['pending>checked', 'checked>writing', 'writing>written'])
    let moves = 0
    for (const from of CANDIDATE_STATES) {
      for (const to of CANDIDATE_STATES) {
        // Everything a move can need is given, so only the pair of states decides.
        const moved = moveCandidate(at[from], to, { verdict: NEW, rule: 'G5.1' })
        expect(`${from}>${to} ${'refuse' in moved ? 'refused' : 'made'}`).toBe(`${from}>${to} ${legal.has(`${from}>${to}`) ? 'made' : 'refused'}`)
        if (!('refuse' in moved)) expect(moved).toEqual(at[to])
        moves += 1
      }
    }
    expect(moves).toBe(16)
  })

  test('a move without its verdict or its rule id is refused, and a duplicate or an uncertain check never reaches a write', () => {
    const pending: Candidate = { text: PHRASE, state: 'pending', verdict: null, rule: null }
    expect('refuse' in moveCandidate(pending, 'checked')).toBe(true)
    expect('refuse' in moveCandidate(pending, 'checked', { verdict: { kind: 'duplicate', rule: 'not an id' } })).toBe(true)
    const writing: Candidate = { text: PHRASE, state: 'writing', verdict: NEW, rule: null }
    expect('refuse' in moveCandidate(writing, 'written')).toBe(true)
    expect('refuse' in moveCandidate(writing, 'written', { rule: PHRASE })).toBe(true)
    // A duplicate and an uncertain check never reach a write; a new rule and an earlier version do.
    const checked = (verdict: CheckVerdict): Candidate => ({ text: PHRASE, state: 'checked', verdict, rule: null })
    expect('refuse' in moveCandidate(checked({ kind: 'duplicate', rule: 'G1.1' }), 'writing')).toBe(true)
    expect('refuse' in moveCandidate(checked({ kind: 'uncertain', why: 'conflict', rules: ['G2.1'] }), 'writing')).toBe(true)
    expect(moveCandidate(checked(NEW), 'writing')).toMatchObject({ state: 'writing' })
    expect(moveCandidate(checked({ kind: 'earlier-version', rule: 'G2.1' }), 'writing')).toMatchObject({ state: 'writing' })
  })

  test('a conversion is tried three times at most', () => {
    expect(MAX_ATTEMPTS).toBe(3)
    let record = recordOf(newRecord(DRAFT))
    for (let attempt = 1; attempt <= 3; attempt++) {
      record = recordOf(startAttempt(record))
      expect(record.attempts).toBe(attempt)
    }
    expect('refuse' in startAttempt(record)).toBe(true)
    // A record that counts more attempts than the limit, a negative or a broken count is not read.
    for (const attempts of [4, -1, 1.5, '2', null]) {
      expect(parseRecord(changed((d) => (d.attempts = attempts)), DRAFT)).toEqual({ error: 'bad-attempts' })
    }
  })

  test('the candidates of a draft are stored once, so a retry never extracts again', () => {
    const fresh = recordOf(newRecord(DRAFT))
    const stored = recordOf(storeCandidates(fresh, [PHRASE, DUPLICATE]))
    expect(stored.candidates).toEqual([
      { text: PHRASE, state: 'pending', verdict: null, rule: null },
      { text: DUPLICATE, state: 'pending', verdict: null, rule: null },
    ])
    expect('refuse' in storeCandidates(stored, [PREVIOUS])).toBe(true)
    // "No rule in this draft" is stored too, and is not the same as "not extracted yet".
    const none = recordOf(storeCandidates(fresh, []))
    expect(none.candidates).toEqual([])
    expect('refuse' in storeCandidates(none, [PHRASE])).toBe(true)
    expect('refuse' in storeCandidates(fresh, [`${PHRASE} `])).toBe(true)
  })
})

describe('the stored form of a candidate', () => {
  test('one space between words, and no space at either end', () => {
    expect(normaliseCandidate(`  the loading   screen\u00a0background\u3000should  be blue `)).toEqual({ text: PHRASE, redacted: 0 })
    expect(normaliseCandidate(PHRASE)).toEqual({ text: PHRASE, redacted: 0 })
  })

  test('a control or line-separator character is refused, never turned into a space', () => {
    for (const mark of ['\n', '\r\n', '\t', '\u0000', '\u001f', '\u007f', '\u0085', '\u009f', '\u2028', '\u2029']) {
      expect(normaliseCandidate(`the loading screen${mark}background should be blue`)).toEqual({ refuse: 'control-character' })
      expect(normaliseCandidate(`${PHRASE}${mark}`)).toEqual({ refuse: 'control-character' })
    }
  })

  test('a text that ends with a brace group or holds no word is refused, and one that holds braces elsewhere is kept', () => {
    for (const tail of ['{implemented:false}', '{x}', '{}', '{see: the design}', '{a:1, b:2}  ']) {
      expect(normaliseCandidate(`${PHRASE} ${tail}`)).toEqual({ refuse: 'ends-with-brace-group' })
    }
    for (const kept of ['the {name} placeholder is replaced', 'a set is written {a, b} in the docs', 'the block closes with a } alone', 'pairs a {b} c}']) {
      expect(normaliseCandidate(kept)).toEqual({ text: kept, redacted: 0 })
    }
    // A text with no word.
    for (const empty of ['', ' ', '\u00a0 \u3000']) expect(normaliseCandidate(empty)).toEqual({ refuse: 'empty' })
  })

  test('a secret shape is redacted and counted, and normalising the stored form again changes nothing', () => {
    const normal = normaliseCandidate(`the deploy job reads the token ${SECRET} from the vault`)
    if ('refuse' in normal) throw new Error(`refused: ${normal.refuse}`)
    expect(normal.text).not.toContain(SECRET)
    expect(normal.text).toContain('[REDACTED:')
    expect(normal.redacted).toBe(1)
    // The stored form is stable: normalising it again changes nothing.
    const shapes = [`the deploy job reads   the token ${SECRET} from the vault`, ...OTHER_SECRETS.map((secret) => `the job sends  ${secret} to the server`)]
    for (const raw of [`  the loading   screen background should  be blue `, 'pairs a {b} c}', ...shapes]) {
      const once = normaliseCandidate(raw)
      if ('refuse' in once) throw new Error(`refused: ${once.refuse}`)
      expect(normaliseCandidate(once.text)).toEqual({ text: once.text, redacted: 0 })
      expect(isNormalised(once.text)).toBe(true)
    }
    expect(isNormalised(`${PHRASE} `)).toBe(false)
    expect(isNormalised(`${PHRASE}\n`)).toBe(false)
  })
})

describe('the Haiku reply', () => {
  test('a JSON array of one-line rule texts gives each candidate in its stored form, and an empty array means no rule', () => {
    const reply = JSON.stringify([`  the loading   screen background should be blue`, PREVIOUS])
    expect(parseExtraction(reply)).toEqual({ candidates: [PHRASE, PREVIOUS], redacted: 0 })
    expect(parseExtraction(`\n ${reply} \n`)).toEqual({ candidates: [PHRASE, PREVIOUS], redacted: 0 })
    // An empty array is the answer "no rule", not a failure.
    expect(parseExtraction('[]')).toEqual({ candidates: [], redacted: 0 })
  })

  test('any other reply is a failed extraction: nothing is cut out of prose or a code fence', () => {
    const array = JSON.stringify([PHRASE])
    for (const reply of ['', PHRASE, `Here are the rules: ${array}`, `\`\`\`json\n${array}\n\`\`\``, `${array} and nothing else`, `- ${PHRASE}`]) {
      expect(parseExtraction(reply)).toEqual({ failed: 'not-json' })
    }
    for (const reply of [JSON.stringify({ rules: [PHRASE] }), JSON.stringify(PHRASE), 'null', '0']) {
      expect(parseExtraction(reply)).toEqual({ failed: 'not-an-array' })
    }
  })

  test('one item that cannot be a rule fails the whole reply, so no rule is dropped silently', () => {
    expect(parseExtraction(JSON.stringify([PHRASE, 7]))).toEqual({ failed: 'item-not-a-string' })
    expect(parseExtraction(JSON.stringify([PHRASE, [PREVIOUS]]))).toEqual({ failed: 'item-not-a-string' })
    expect(parseExtraction(JSON.stringify([PHRASE, null]))).toEqual({ failed: 'item-not-a-string' })
    expect(parseExtraction(JSON.stringify([PHRASE, `${PREVIOUS}\n${DUPLICATE}`]))).toEqual({ failed: 'control-character' })
    expect(parseExtraction(JSON.stringify([PHRASE, '  ']))).toEqual({ failed: 'empty' })
    expect(parseExtraction(JSON.stringify([`${PHRASE} {implemented:false}`, PREVIOUS]))).toEqual({ failed: 'ends-with-brace-group' })
  })

  test('a secret a reply repeats is redacted before it is stored, and counted', () => {
    const read = parseExtraction(JSON.stringify([PHRASE, `the job reads the token ${SECRET} from the vault`]))
    if ('failed' in read) throw new Error(`failed: ${read.failed}`)
    expect(read.candidates[0]).toBe(PHRASE)
    expect(read.candidates[1]).not.toContain(SECRET)
    expect(read.redacted).toBe(1)
  })
})

describe('the argument lists of the CLI calls', () => {
  test('the rules are listed with the launcher of this plugin, by absolute path, on the design folder of the drafts', () => {
    expect(prrdgrepListCall(PLACE)).toEqual({
      command: '/opt/plugins/three-pillars/bin/prrdgrep',
      argv: ['--design-dir', '/work/app/design', 'list', '--json'],
      timeoutMs: 15_000,
    })
    expect(PRRDGREP_LIST_TIMEOUT_MS).toBe(15_000)
    // A root written with a separator at its end gives the same program.
    expect(prrdgrepListCall({ ...PLACE, pluginRoot: '/opt/plugins/three-pillars/' })).toMatchObject({ command: '/opt/plugins/three-pillars/bin/prrdgrep' })
  })

  test('a rule is added as golden with both draft keys, and its text, whatever it looks like, is the one token after the end marker', () => {
    expect(prrdgrepAddCall(PLACE, { text: PHRASE, draft: DRAFT, user: true })).toEqual({
      command: '/opt/plugins/three-pillars/bin/prrdgrep',
      argv: ['--design-dir', '/work/app/design', 'add', 'golden', '--user', '--porcelain', '--meta', `source-draft:${DRAFT}`, '--meta', `last-draft:${DRAFT}`, '--', PHRASE],
      timeoutMs: 45_000,
    })
    expect(PRRDGREP_WRITE_TIMEOUT_MS).toBe(45_000)
    // A text that looks like options or shell stays one argument, after every option.
    const text = '--porcelain is "never" typed by hand; $(date) and `now` are text, --meta x:y too'
    const call = prrdgrepAddCall(PLACE, { text, draft: DRAFT, user: true })
    if ('refuse' in call) throw new Error(`refused: ${call.refuse}`)
    expect(call.argv.indexOf('--')).toBe(call.argv.length - 2)
    expect(call.argv[call.argv.length - 1]).toBe(text)
    expect(call.argv.filter((token) => token === '--meta')).toHaveLength(2)
  })

  test('without the claim of a person the call carries no --user', () => {
    const call = prrdgrepAddCall(PLACE, { text: PHRASE, draft: DRAFT, user: false })
    if ('refuse' in call) throw new Error(`refused: ${call.refuse}`)
    expect(call.argv).not.toContain('--user')
    expect(call.argv.slice(2, 5)).toEqual(['add', 'golden', '--porcelain'])
  })

  test('a text that is not in its stored form and an id that is no draft id are refused', () => {
    for (const text of [`${PHRASE} `, `the  loading screen`, `${PHRASE}\nG9.1`, `${PHRASE} {implemented:true}`, '']) {
      expect('refuse' in prrdgrepAddCall(PLACE, { text, draft: DRAFT, user: true })).toBe(true)
    }
    // A value with a comma, a brace or a space would write other entries into the metadata block of a golden rule.
    for (const draft of [`${DRAFT}, implemented:true`, `${DRAFT}}`, 'D9', '', `${DRAFT} --user`]) {
      expect('refuse' in prrdgrepAddCall(PLACE, { text: PHRASE, draft, user: true })).toBe(true)
    }
  })

  test('a plugin root or a drafts folder that does not name one absolute place is refused', () => {
    expect('refuse' in prrdgrepListCall({ ...PLACE, pluginRoot: 'plugins/three-pillars' })).toBe(true)
    expect('refuse' in prrdgrepListCall({ ...PLACE, pluginRoot: '' })).toBe(true)
    for (const draftsDir of ['design/requirements-drafts', '/work/app/design', '/work/app/design/requirements-drafts/', '/work/app/xdesign/requirements-drafts', '']) {
      expect(designDirOf(draftsDir)).toBeUndefined()
      expect('refuse' in prrdgrepListCall({ ...PLACE, draftsDir })).toBe(true)
    }
    expect(designDirOf('/work/app/design/requirements-drafts')).toBe('/work/app/design')
    // The two spellings draftsFolder() can give on Windows: a base with and without a separator at its end.
    expect(designDirOf('C:\\work\\app/design/requirements-drafts')).toBe('C:\\work\\app/design')
    expect(designDirOf('C:\\work\\app\\design/requirements-drafts')).toBe('C:\\work\\app\\design')
  })

  test('the check runs rule-check with --json and the classifier profile, the request on stdin and the context inside it', () => {
    const rules: RuleForCheck[] = [
      { id: 'G1.1', text: DUPLICATE, lines: 1 },
      { id: 'G2.1', text: PREVIOUS, lines: 3 },
    ]
    const call = ruleCheckCall('llm-ext', PHRASE, rules, CONTEXT, 'local-decision')
    if ('refuse' in call) throw new Error(`refused: ${call.refuse}`)
    expect(call.command).toBe('llm-ext')
    expect(call.argv).toEqual(['classify', 'rule-check', '--json', '--profile', 'local-decision', '--min_confidence', '0.6', '--conflict', '0.6'])
    expect(call.timeoutMs).toBe(RULE_CHECK_TIMEOUT_MS)
    expect(call.redacted).toBe(0)
    // The request holds the three keys rule-check accepts and a rule holds id and text only.
    expect(JSON.parse(call.stdin ?? '')).toEqual({
      phrase: PHRASE,
      rules: [
        { id: 'G1.1', text: DUPLICATE },
        { id: 'G2.1', text: PREVIOUS },
      ],
      context: CONTEXT,
    })
    const bare = ruleCheckCall('/usr/local/bin/llm-ext', PHRASE, rules, '', 'or-jev')
    if ('refuse' in bare) throw new Error(`refused: ${bare.refuse}`)
    expect(Object.keys(JSON.parse(bare.stdin ?? ''))).toEqual(['phrase', 'rules'])
    expect(bare.argv.slice(3, 5)).toEqual(['--profile', 'or-jev'])
  })

  test('a profile that is not a plain name never reaches the command line', () => {
    const rule: RuleForCheck = { id: 'G1.1', text: DUPLICATE, lines: 1 }
    for (const profile of ['', '--json', '-x', 'a b', '../x', 'x/y', 'a;b', `a${'b'.repeat(64)}`, 'locale\n']) {
      expect('refuse' in ruleCheckCall('llm-ext', PHRASE, [rule], '', profile)).toBe(true)
    }
    for (const profile of ['local-decision', 'or-jev', 'Paid_2']) expect('refuse' in ruleCheckCall('llm-ext', PHRASE, [rule], '', profile)).toBe(false)
  })

  test('a rule text and a context are redacted again before they leave the machine, and counted', () => {
    const rules: RuleForCheck[] = [{ id: 'G1.1', text: `the job reads the token ${SECRET} from the vault`, lines: 1 }]
    const call = ruleCheckCall('llm-ext', PHRASE, rules, `earlier I pasted ${SECRET} by mistake`, 'local-decision')
    if ('refuse' in call) throw new Error(`refused: ${call.refuse}`)
    expect(call.stdin).not.toContain(SECRET)
    expect(call.redacted).toBe(2)
    expect(JSON.parse(call.stdin ?? '').rules[0].id).toBe('G1.1')
  })

  test('no check is built without a rule, with a repeated or foreign id, or for a phrase that is not stored', () => {
    const rule: RuleForCheck = { id: 'G1.1', text: DUPLICATE, lines: 1 }
    const P = 'local-decision'
    expect('refuse' in ruleCheckCall('llm-ext', PHRASE, [], CONTEXT, P)).toBe(true)
    expect('refuse' in ruleCheckCall('llm-ext', PHRASE, [rule, { ...rule, text: PREVIOUS }], CONTEXT, P)).toBe(true)
    for (const id of ['r1', '__proto__', 'G1', 'G1.1 ', '']) {
      expect('refuse' in ruleCheckCall('llm-ext', PHRASE, [{ ...rule, id }], CONTEXT, P)).toBe(true)
    }
    expect('refuse' in ruleCheckCall('llm-ext', `${PHRASE}\n`, [rule], CONTEXT, P)).toBe(true)
    expect('refuse' in ruleCheckCall('', PHRASE, [rule], CONTEXT, P)).toBe(true)
  })
})

// The four rules of the example request of the reference (rule-check-example.json), with PRRD ids.
const EXAMPLE_RULES: RuleForCheck[] = [
  { id: 'G1.1', text: DUPLICATE, lines: 1 },
  { id: 'G2.1', text: PREVIOUS, lines: 1 },
  { id: 'G3.1', text: 'every API response must include a request id header', lines: 1 },
  { id: 'G4.1', text: 'the settings page must be reachable from the main menu', lines: 1 },
]
// The USER's case 2 has no duplicate in the PRRD: the previous version and the two unrelated rules.
const CASE_2_RULES = EXAMPLE_RULES.slice(1)

type Label = 'duplicate' | 'updated_version' | 'new' | null

/** One entry of `candidates` in the shape the reference gives; only id, label and confidence are read by the mod. */
const candidate = (id: string, label: Label, confidence: number | null, contradiction = 0.05) => ({
  id,
  label,
  confidence,
  probabilities: { duplicate: 0, updated_version: 0, new: 0 },
  contradicts: { yes: contradiction >= 0.6, probability: contradiction },
  unanswered: false,
  invalid: false,
})

type Decision = {
  outcome: string
  rule_id: string | null
  ambiguous: boolean
  conflict: boolean
  reason: string
  unanswered: string[]
  candidates: unknown[]
  confident_new_count: number
}

const decisionOf = (part: Partial<Decision>): Decision => ({
  outcome: 'new',
  rule_id: null,
  ambiguous: false,
  conflict: false,
  reason: 'a line built from the result',
  unanswered: [],
  candidates: [],
  confident_new_count: 0,
  ...part,
})

/** A finished run that printed this decision. The fields around `decision` are not from a real run. */
const answered = (decision: unknown, around: Record<string, unknown> = {}) => ({
  exitCode: 0,
  stdout: JSON.stringify({ warnings: [], degraded: [], ...around, decision }),
  truncated: false,
})

// Measured (the run of 2026-11-18 on the released 14.7.0, recorded on the card): r1 a duplicate at 0.67, r2, the
// EARLIER VERSION, labelled `new` at 0.3, and the two unrelated rules counted as confident news.
const CASE_1 = decisionOf({
  outcome: 'duplicate',
  rule_id: 'G1.1',
  candidates: [candidate('G1.1', 'duplicate', 0.67), candidate('G2.1', 'new', 0.3)],
  confident_new_count: 2,
})
// Measured shape (5 of 5 runs of the llm-externalizer session, by its report on the card): without the duplicate the
// previous version stays a candidate labelled `new` at 0.31 at most, and the outcome is `uncertain`.
const CASE_2_AS_MEASURED = decisionOf({ outcome: 'uncertain', candidates: [candidate('G2.1', 'new', 0.31)], confident_new_count: 2 })
// Constructed: what the USER's case 2 needs, the previous version found with confidence.
const CASE_2_FOUND = decisionOf({ outcome: 'updated_version', rule_id: 'G2.1', candidates: [candidate('G2.1', 'updated_version', 0.7)], confident_new_count: 2 })

describe('reading the result of a check', () => {
  test('the case of a duplicate: the rule is named and nothing is to be written', () => {
    expect(readRuleCheck(answered(CASE_1), EXAMPLE_RULES)).toEqual({ kind: 'duplicate', rule: 'G1.1' })
  })

  test('the case of a previous version: exactly one rule found with confidence is the earlier version', () => {
    expect(readRuleCheck(answered(CASE_2_FOUND), CASE_2_RULES)).toEqual({ kind: 'earlier-version', rule: 'G2.1' })
  })

  test('the previous version as it was measured, a weak "new", is uncertain and names the rule, never new', () => {
    expect(readRuleCheck(answered(CASE_2_AS_MEASURED), CASE_2_RULES)).toEqual({ kind: 'uncertain', why: 'no-confident-label', rules: ['G2.1'] })
  })

  test('the case of no result: every rule of the PRRD is a confident new', () => {
    // Measured shape (the reference, a new phrase against 25 rules): no candidate left, 25 confident news.
    const rules = Array.from({ length: 25 }, (_, n): RuleForCheck => ({ id: `G${n + 1}.1`, text: `rule number ${n + 1}`, lines: 1 }))
    expect(readRuleCheck(answered(decisionOf({ outcome: 'new', confident_new_count: 25 })), rules)).toEqual({ kind: 'new' })
  })

  test('two rules that qualify as the earlier version are uncertain, and both are named', () => {
    const two = [candidate('G2.1', 'updated_version', 0.72), candidate('G3.1', 'updated_version', 0.64)]
    const decision = decisionOf({ outcome: 'updated_version', rule_id: 'G2.1', ambiguous: true, candidates: two, confident_new_count: 1 })
    expect(readRuleCheck(answered(decision), CASE_2_RULES)).toEqual({ kind: 'uncertain', why: 'ambiguous', rules: ['G2.1', 'G3.1'] })
    // The count of the mod decides also when the flag of the tool is not set.
    expect(readRuleCheck(answered({ ...decision, ambiguous: false }), CASE_2_RULES)).toMatchObject({ kind: 'uncertain', why: 'ambiguous' })
    // And the flag decides when only one rule reaches the limit here.
    const flagged = decisionOf({ ...CASE_2_FOUND, ambiguous: true })
    expect(readRuleCheck(answered(flagged), CASE_2_RULES)).toMatchObject({ kind: 'uncertain', why: 'ambiguous' })
  })

  test('a conflict is uncertain whatever the outcome: beside a duplicate, an earlier version or a new', () => {
    expect(readRuleCheck(answered({ ...CASE_1, conflict: true }), EXAMPLE_RULES)).toEqual({ kind: 'uncertain', why: 'conflict', rules: ['G1.1', 'G2.1'] })
    expect(readRuleCheck(answered({ ...CASE_2_FOUND, conflict: true }), CASE_2_RULES)).toEqual({ kind: 'uncertain', why: 'conflict', rules: ['G2.1'] })
    // A rule labelled a confident `new` that the phrase contradicts stays a candidate. The reference does not say which
    // outcome the tool prints then (uncertain, or new by its rule 3); with either, a person decides.
    const contradicted = decisionOf({ outcome: 'uncertain', conflict: true, candidates: [candidate('G2.1', 'new', 0.9, 0.8)], confident_new_count: 2 })
    expect(readRuleCheck(answered(contradicted), CASE_2_RULES)).toEqual({ kind: 'uncertain', why: 'conflict', rules: ['G2.1'] })
    expect(readRuleCheck(answered({ ...contradicted, outcome: 'new' }), CASE_2_RULES)).toEqual({ kind: 'uncertain', why: 'conflict', rules: ['G2.1'] })
  })

  test('a rule that got no answer makes the check uncertain, also beside a confident duplicate', () => {
    const decision = decisionOf({
      outcome: 'uncertain',
      unanswered: ['G4.1'],
      candidates: [candidate('G1.1', 'duplicate', 0.9), candidate('G4.1', null, null)],
      confident_new_count: 2,
    })
    expect(readRuleCheck(answered(decision), EXAMPLE_RULES)).toEqual({ kind: 'uncertain', why: 'unanswered', rules: ['G1.1', 'G4.1'] })
  })

  test('a verdict about a rule that spans several lines is uncertain: the check saw its first line only', () => {
    const long = (rules: RuleForCheck[], id: string): RuleForCheck[] => rules.map((rule) => (rule.id === id ? { ...rule, lines: 3 } : rule))
    expect(readRuleCheck(answered(CASE_1), long(EXAMPLE_RULES, 'G1.1'))).toEqual({ kind: 'uncertain', why: 'multi-line-rule', rules: ['G1.1'] })
    expect(readRuleCheck(answered(CASE_2_FOUND), long(CASE_2_RULES, 'G2.1'))).toEqual({ kind: 'uncertain', why: 'multi-line-rule', rules: ['G2.1'] })
    // A long rule that is not the one found changes nothing.
    expect(readRuleCheck(answered(CASE_1), long(EXAMPLE_RULES, 'G3.1'))).toEqual({ kind: 'duplicate', rule: 'G1.1' })
  })

  test('a run that did not finish or printed no decision is a failure, not one of the verdicts', () => {
    const good = answered(CASE_1)
    expect(readRuleCheck({ ...good, truncated: true }, EXAMPLE_RULES)).toEqual({ failed: 'cut-output' })
    for (const exitCode of [1, 3, 4, 5, 124, 130, -1]) expect(readRuleCheck({ ...good, exitCode }, EXAMPLE_RULES)).toEqual({ failed: 'exit' })
    for (const stdout of ['', 'duplicate G1.1', good.stdout.slice(0, 40), '[]', 'null']) {
      expect(readRuleCheck({ ...good, stdout }, EXAMPLE_RULES)).toEqual({ failed: 'check-not-json' })
    }
    expect(readRuleCheck(answered(undefined), EXAMPLE_RULES)).toEqual({ failed: 'no-decision' })
    expect(readRuleCheck(answered([CASE_1]), EXAMPLE_RULES)).toEqual({ failed: 'no-decision' })
    for (const stopped of ['budget', 'timeout', true]) expect(readRuleCheck(answered(CASE_1, { stopped }), EXAMPLE_RULES)).toEqual({ failed: 'stopped' })
    for (const stopped of [null, false]) expect(readRuleCheck(answered(CASE_1, { stopped }), EXAMPLE_RULES)).toEqual({ kind: 'duplicate', rule: 'G1.1' })
  })

  test('a decision with a field of another shape is a failure', () => {
    const broken: Array<Record<string, unknown>> = [
      { outcome: 'contradicts' },
      { outcome: undefined },
      { rule_id: 7 },
      { ambiguous: 'no' },
      { conflict: undefined },
      { unanswered: 'G4.1' },
      { unanswered: [4] },
      { candidates: undefined },
      { candidates: ['G1.1'] },
      { candidates: [{ ...candidate('G1.1', 'duplicate', 0.67), label: 'same' }, candidate('G2.1', 'new', 0.3)] },
      { candidates: [{ ...candidate('G1.1', 'duplicate', 0.67), confidence: '0.67' }, candidate('G2.1', 'new', 0.3)] },
      { candidates: [{ ...candidate('G1.1', 'duplicate', 0.67), confidence: 67 }, candidate('G2.1', 'new', 0.3)] },
      { confident_new_count: '2' },
      { confident_new_count: 1.5 },
    ]
    for (const part of broken) expect(readRuleCheck(answered({ ...CASE_1, ...part }), EXAMPLE_RULES)).toEqual({ failed: 'bad-decision' })
  })

  test('the outcome of the tool is never taken alone: a rule left as a candidate, a weak label or rules that do not add up are a failure', () => {
    // The tool says new, but the earlier version is still a candidate below the limit.
    const saysNew = decisionOf({ outcome: 'new', candidates: [candidate('G2.1', 'new', 0.31)], confident_new_count: 2 })
    expect(readRuleCheck(answered(saysNew), CASE_2_RULES)).toEqual({ failed: 'outcome-mismatch' })
    // A duplicate or an earlier version named below the confidence limit, or another rule than the one that qualifies.
    const weak = decisionOf({ outcome: 'duplicate', rule_id: 'G1.1', candidates: [candidate('G1.1', 'duplicate', 0.59), candidate('G2.1', 'new', 0.3)], confident_new_count: 2 })
    expect(readRuleCheck(answered(weak), EXAMPLE_RULES)).toEqual({ failed: 'outcome-mismatch' })
    expect(readRuleCheck(answered({ ...CASE_1, rule_id: 'G2.1' }), EXAMPLE_RULES)).toEqual({ failed: 'outcome-mismatch' })
    expect(readRuleCheck(answered({ ...CASE_1, rule_id: null }), EXAMPLE_RULES)).toEqual({ failed: 'outcome-mismatch' })
    expect(readRuleCheck(answered({ ...CASE_2_AS_MEASURED, rule_id: 'G2.1' }), CASE_2_RULES)).toEqual({ failed: 'outcome-mismatch' })
    // A confident label counts exactly from the limit.
    const atLimit = decisionOf({ outcome: 'duplicate', rule_id: 'G1.1', candidates: [candidate('G1.1', 'duplicate', 0.6), candidate('G2.1', 'new', 0.3)], confident_new_count: 2 })
    expect(readRuleCheck(answered(atLimit), EXAMPLE_RULES)).toEqual({ kind: 'duplicate', rule: 'G1.1' })
    // Rules that are missing from the answer, counted twice or never sent.
    // 25 rules were sent and the answer accounts for 24 of them: the missing one may be the duplicate.
    const rules = Array.from({ length: 25 }, (_, n): RuleForCheck => ({ id: `G${n + 1}.1`, text: `rule number ${n + 1}`, lines: 1 }))
    expect(readRuleCheck(answered(decisionOf({ outcome: 'new', confident_new_count: 24 })), rules)).toEqual({ failed: 'counts-do-not-add-up' })
    expect(readRuleCheck(answered({ ...CASE_1, confident_new_count: 3 }), EXAMPLE_RULES)).toEqual({ failed: 'counts-do-not-add-up' })
    const foreign = decisionOf({ outcome: 'duplicate', rule_id: 'G8.1', candidates: [candidate('G8.1', 'duplicate', 0.9)], confident_new_count: 3 })
    expect(readRuleCheck(answered(foreign), EXAMPLE_RULES)).toEqual({ failed: 'unknown-rule' })
    const twice = decisionOf({ outcome: 'duplicate', rule_id: 'G1.1', candidates: [candidate('G1.1', 'duplicate', 0.9), candidate('G1.1', 'new', 0.2)], confident_new_count: 2 })
    expect(readRuleCheck(answered(twice), EXAMPLE_RULES)).toEqual({ failed: 'unknown-rule' })
    expect(readRuleCheck(answered({ ...CASE_1, unanswered: ['G77.1'] }), EXAMPLE_RULES)).toEqual({ failed: 'unknown-rule' })
    // A rule with no answer or a conflict does not excuse an outcome the candidates do not give.
    expect(readRuleCheck(answered({ ...CASE_1, unanswered: ['G4.1'] }), EXAMPLE_RULES)).toEqual({ failed: 'outcome-mismatch' })
    expect(readRuleCheck(answered({ ...saysNew, conflict: true }), CASE_2_RULES)).toEqual({ failed: 'outcome-mismatch' })
    expect(readRuleCheck(answered({ ...CASE_2_AS_MEASURED, conflict: true, outcome: 'duplicate', rule_id: 'G2.1' }), CASE_2_RULES)).toEqual({ failed: 'outcome-mismatch' })
  })

  test('a draft over the size cap is uncertain before anything is sent, and it is never cut', () => {
    expect(overCapVerdict('x'.repeat(MAX_CONVERT_BYTES))).toBeUndefined()
    expect(overCapVerdict('x'.repeat(MAX_CONVERT_BYTES + 1))).toEqual({ kind: 'uncertain', why: 'draft-over-cap', rules: [] })
    // Bytes are counted, not characters: a text of fewer characters than the cap can be over it.
    expect(overCapVerdict('é'.repeat(MAX_CONVERT_BYTES / 2 + 1))).toEqual({ kind: 'uncertain', why: 'draft-over-cap', rules: [] })
  })
})

describe('the debug-log line', () => {
  const FACTS: LogFacts = { event: 'check', draft: DRAFT, outcome: 'uncertain', why: 'ambiguous', rule: 'G2.1', count: 25, redacted: 1, exit: 0, ms: 1840 }

  test('a line says the event, the ids, the outcome, the counts, the exit code and the duration', () => {
    expect(converterLogLine(FACTS)).toBe(`event=check draft=${DRAFT} outcome=uncertain why=ambiguous rule=G2.1 count=25 redacted=1 exit=0 ms=1840`)
    // A field that is not given is not printed.
    expect(converterLogLine({ event: 'extract', draft: DRAFT, outcome: 'failed', why: 'not-json' })).toBe(`event=extract draft=${DRAFT} outcome=failed why=not-json`)
  })

  test('no draft, candidate or rule text can reach a line through any field, and no number but a whole count', () => {
    const texts = [PHRASE, PREVIOUS, SECRET, `${DRAFT} ${PHRASE}`, `G2.1 ${PHRASE}`, `check ${SECRET}`, `ambiguous\n${PHRASE}`, '/Users/alice/app/design/PRRD.md: line 7']
    for (const field of Object.keys(FACTS) as Array<keyof LogFacts>) {
      for (const text of texts) {
        // The type allows none of these values; the cast stands for a caller that passes one anyway.
        const line = converterLogLine({ ...FACTS, [field]: text as never })
        for (const leaked of [PHRASE, PREVIOUS, SECRET, 'alice', '\n']) expect(line).not.toContain(leaked)
        expect(line).toContain(`${field}=${NOT_LOGGED}`)
      }
    }
    // A number that is not a whole count of 0 or more is not printed either.
    for (const field of ['count', 'redacted', 'exit', 'ms'] as const) {
      for (const value of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
        expect(converterLogLine({ ...FACTS, [field]: value })).toContain(`${field}=${NOT_LOGGED}`)
      }
    }
  })
})
