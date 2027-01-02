// Tests of the pure logic the requirements-converter mod gained after increment 1 (TRDD-WYTB5TM5, increments 2 to 6 of
// its build order): the draft as the converter reads it, the context of earlier drafts, the two model requests and
// their replies, the listing of the PRRD rules and the answers of prrdgrep, the one edit that merges an earlier version,
// the next step of a record and the line a person reads. Nothing here calls a model, llm-ext or prrdgrep: every answer
// is a document written in this file. Every expected text is written out, never built from a constant of the mod, so a
// changed default turns these red.
import { describe, expect, test } from 'claude-code/testing'

import {
  EXTRACTION_SYSTEM,
  MERGE_SYSTEM,
  bumpedId,
  contextOf,
  draftStampMs,
  draftStatus,
  earlierDraftIds,
  extractionAsk,
  findAdded,
  isLaterVersion,
  isNoAnswer,
  lineOf,
  mergeAsk,
  mergeEditCall,
  nextStep,
  parseDraft,
  parseMerge,
  pingCall,
  prrdgrepShowPathCall,
  readAddRow,
  readRuleList,
  recheck,
  ruleByNumber,
  settleVerdict,
  statusLine,
  stoppedLine,
  toastLine,
  toPerson,
  type Candidate,
  type CheckVerdict,
  type ConversionRecord,
  type DraftFile,
  type ListedRule,
} from '../requirements-converter/logic'
import { renderDraft } from '../requirements-drafts/logic'

const DRAFT = '20261103_211552+0100-9c6f86ede687'
const SESSION = 'sess-a'
// The USER's example of 2026-11-04 (quoted on the card).
const PHRASE = 'the loading screen background should be blue'
const PREVIOUS = 'the background of the load panel must not be transparent.'
const MERGED = 'the background of the load panel must not be transparent and it should be of color blue'
const SECRET = ['ghp', '_', 'a1B2c3D4e5F6g7H8i9J0k1L2m3N4o5P6q7R8'].join('')
const PLACE = { pluginRoot: '/opt/plugins/three-pillars', draftsDir: '/work/app/design/requirements-drafts' }
const PRRDGREP = '/opt/plugins/three-pillars/bin/prrdgrep'

/** A draft file as the drafts mod writes it. */
const draftFile = (id: string, text: string, session = SESSION): string =>
  renderDraft({ id, created: '2026-11-03T21:15:52+0100', projectRoot: '', repo: '', session, messageId: '', via: 'row', surface: 'terminal', text })

const run = (stdout: string, exitCode = 0, truncated = false) => ({ exitCode, stdout, truncated })

describe('the draft as the converter reads it', () => {
  test('a draft written by the drafts mod reads back with its id, its session and its message as stored', () => {
    expect(parseDraft(draftFile(DRAFT, `first line\n\n  second line with ${PHRASE}`), DRAFT)).toEqual({ id: DRAFT, session: SESSION, text: `first line\n\n  second line with ${PHRASE}` })
    // A message that begins with an empty line keeps it, and one that quotes the end line keeps the quote.
    expect(parseDraft(draftFile(DRAFT, '\nafter a blank'), DRAFT)).toMatchObject({ text: '\nafter a blank' })
    expect(parseDraft(draftFile(DRAFT, 'it ends with <!-- requirements-drafts:end --> and more'), DRAFT)).toMatchObject({ text: 'it ends with <!-- requirements-drafts:end --> and more' })
  })

  test('a file cut before its end line, named for another draft, edited out of shape or empty is refused', () => {
    const good = draftFile(DRAFT, PHRASE)
    expect(parseDraft(good.replace('<!-- requirements-drafts:end -->\n', ''), DRAFT)).toEqual({ refuse: 'incomplete' })
    expect(parseDraft(good, '20261104_090000-0500-0123456789ab')).toEqual({ refuse: 'other-id' })
    expect(parseDraft(good, '../x')).toEqual({ refuse: 'other-id' })
    expect(parseDraft(good.replace('via: "row"', 'via: row'), DRAFT)).toEqual({ refuse: 'bad-field' })
    expect(parseDraft(good.replace('via: "row"', 'just text'), DRAFT)).toEqual({ refuse: 'bad-field' })
    expect(parseDraft(`x${good}`, DRAFT)).toEqual({ refuse: 'no-frontmatter' })
    expect(parseDraft('---\nid: "x"\n', DRAFT)).toEqual({ refuse: 'no-frontmatter' })
    expect(parseDraft(good.replace(`\n${PHRASE}\n`, '\n   \n'), DRAFT)).toEqual({ refuse: 'empty' })
  })
})

describe('the context: the drafts the same session marked before', () => {
  const at = (stamp: string): string => `${stamp}-0123456789ab`
  const file = (id: string, session = SESSION): DraftFile => ({ id, session, text: `text of ${id}` })

  test('a draft id names its moment in UTC, its offset taken off', () => {
    expect(draftStampMs('20261103_211552+0100-9c6f86ede687')).toBe(Date.UTC(2026, 10, 3, 20, 15, 52))
    expect(draftStampMs('20261103_151552-0500-9c6f86ede687')).toBe(Date.UTC(2026, 10, 3, 20, 15, 52))
    expect(draftStampMs('not an id')).toBeUndefined()
  })

  test('the earlier drafts of a listing are read latest first, at most 30, and nothing else is a draft', () => {
    const names = ['20261103_211600+0100-aaaaaaaaaaaa.md', '20261103_211500+0100-bbbbbbbbbbbb.md', '20261103_211552+0100-9c6f86ede687.md', '20261103_211500+0100-bbbbbbbbbbbb.conversion.json', 'README.md', '20261103_210000+0100-cccccccccccc.md']
    expect(earlierDraftIds(names, DRAFT)).toEqual(['20261103_211500+0100-bbbbbbbbbbbb', '20261103_210000+0100-cccccccccccc'])
    const many = Array.from({ length: 40 }, (_, n) => `20261103_20${String(n).padStart(2, '0')}00+0100-${String(n).padStart(12, '0')}.md`)
    const read = earlierDraftIds(many, DRAFT)
    expect(read).toHaveLength(30)
    expect(read[0]).toBe('20261103_203900+0100-000000000039')
  })

  test('the context is up to three drafts of the same session saved before, oldest first', () => {
    const target = file(DRAFT)
    const others = [
      file(at('20261103_211000+0100')),
      file(at('20261103_210000+0100')),
      file(at('20261103_211500+0100')),
      file(at('20261103_210500+0100')),
      file(at('20261103_211400+0100'), 'another session'),
      file(at('20261103_212000+0100')),
      target,
    ]
    expect(contextOf(target, others).map((draft) => draft.id)).toEqual([at('20261103_210500+0100'), at('20261103_211000+0100'), at('20261103_211500+0100')])
    // A draft with no session gets no context.
    expect(contextOf({ ...target, session: '' }, others.map((other) => ({ ...other, session: '' })))).toEqual([])
  })
})

describe('the two model requests and their replies', () => {
  test('the extraction asks Haiku once, with the fixed rules marked for the cache and the drafts as one JSON document', () => {
    const ask = extractionAsk(`deploy with ${SECRET} and ${PHRASE}`, [`earlier ${SECRET}`, 'the loading screen exists'])
    expect(ask.model).toBe('haiku')
    expect(ask.maxTokens).toBe(4096)
    expect(ask.timeoutMs).toBe(120_000)
    expect(ask.system).toEqual([{ text: EXTRACTION_SYSTEM, cache: true }])
    expect(ask.prompt).toHaveLength(1)
    const input = JSON.parse(ask.prompt[0]?.text ?? '')
    expect(Object.keys(input)).toEqual(['earlier', 'message'])
    expect(input.earlier[1]).toBe('the loading screen exists')
    expect(input.message).toContain(PHRASE)
    // Every secret shape is masked before it leaves the machine, and counted.
    expect(ask.prompt[0]?.text).not.toContain(SECRET)
    expect(ask.redacted).toBe(2)
  })

  test('the rules of the extraction carry each order of the USER', () => {
    for (const order of [
      'Take rules only from "message"',
      'Then reply [].',
      'Find each requirement wherever it stands',
      '"and ... and also ..."',
      'atomic, specific and testable',
      'properties, attributes or measures',
      'never add a requirement, a value or a detail the person did not state',
      'boundaries or use cases',
      'no text in braces at its end',
      '[REDACTED:...] stays exactly as written',
      'Reply with a JSON array of strings',
    ]) {
      expect(EXTRACTION_SYSTEM).toContain(order)
    }
  })

  test('the merge sends the rule and its newer version only, and keeps the form of the rule', () => {
    const ask = mergeAsk(PREVIOUS, PHRASE)
    expect(ask.model).toBe('haiku')
    expect(ask.maxTokens).toBe(1024)
    expect(ask.system).toEqual([{ text: MERGE_SYSTEM, cache: true }])
    expect(JSON.parse(ask.prompt[0]?.text ?? '')).toEqual({ rule: PREVIOUS, newer: PHRASE })
    expect(MERGE_SYSTEM).toContain('keep the wording, the order and the form of "rule"')
    expect(MERGE_SYSTEM).toContain('Never drop a part of "rule"')
  })

  test('a merge reply is one JSON string in the stored form, and anything else is a failed merge', () => {
    expect(parseMerge(JSON.stringify(`  ${MERGED} `))).toEqual({ text: MERGED })
    expect(parseMerge(MERGED)).toEqual({ failed: 'merge-not-json' })
    expect(parseMerge(`\`\`\`json\n${JSON.stringify(MERGED)}\n\`\`\``)).toEqual({ failed: 'merge-not-json' })
    expect(parseMerge(JSON.stringify([MERGED]))).toEqual({ failed: 'merge-not-a-string' })
    expect(parseMerge(JSON.stringify(`${MERGED}\nand more`))).toEqual({ failed: 'control-character' })
    expect(parseMerge(JSON.stringify(`${MERGED} {implemented:false}`))).toEqual({ failed: 'ends-with-brace-group' })
    expect(parseMerge(JSON.stringify(' '))).toEqual({ failed: 'empty' })
  })
})

const listed = (id: string, text: string, more: Partial<ListedRule> = {}): Record<string, unknown> => ({ id, tier: id.startsWith('G') ? 'golden' : 'silver', number: 1, version: 1, text, meta: {}, line: 10, lines: 1, path: 'PRRD.md', ...more })
const listing = (...records: Array<Record<string, unknown>>): string => JSON.stringify({ schema: 1, records })

describe('the rules of the PRRD and the answers of prrdgrep', () => {
  test('a listing gives every rule with its first line, its span, its line and its metadata', () => {
    const read = readRuleList(run(listing(listed('G1.1', PREVIOUS, { meta: { 'source-draft': DRAFT } }), listed('S2.3', 'a silver rule', { lines: 3, line: 40 }))))
    expect(read).toEqual({
      rules: [
        { id: 'G1.1', text: PREVIOUS, lines: 1, line: 10, path: 'PRRD.md', meta: { 'source-draft': DRAFT } },
        { id: 'S2.3', text: 'a silver rule', lines: 3, line: 40, path: 'PRRD.md', meta: {} },
      ],
    })
    expect(readRuleList(run(listing()))).toEqual({ rules: [] })
  })

  test('a partial, cut, broken or doubled listing is a failure: a check never runs on part of the rules', () => {
    expect(readRuleList(run(listing(), 3))).toEqual({ failed: 'list-exit' })
    expect(readRuleList(run(listing(), 2))).toEqual({ failed: 'list-exit' })
    expect(readRuleList(run(listing(), 0, true))).toEqual({ failed: 'list-cut-output' })
    expect(readRuleList(run('G1.1 text'))).toEqual({ failed: 'list-not-json' })
    expect(readRuleList(run(JSON.stringify({ schema: 2, records: [] })))).toEqual({ failed: 'bad-list' })
    expect(readRuleList(run(listing(listed('G1', PREVIOUS))))).toEqual({ failed: 'bad-list' })
    expect(readRuleList(run(listing(listed('G1.1', PREVIOUS, { lines: 0 }))))).toEqual({ failed: 'bad-list' })
    expect(readRuleList(run(listing(listed('G1.1', PREVIOUS, { meta: { created: 7 } as never }))))).toEqual({ failed: 'bad-list' })
    expect(readRuleList(run(listing(listed('G1.1', PREVIOUS), listed('G1.1', 'again'))))).toEqual({ failed: 'bad-list' })
  })

  test('the row of an add is the new golden rule, and every other answer is unknown', () => {
    expect(readAddRow(run('/work/app/design/requirements/PRRD.md\tG15.1\t42\t\n'))).toBe('G15.1')
    expect(readAddRow(run('/work/app/design/requirements/PRRD.md\tG15.1\t42\t\n', 2))).toBeUndefined()
    expect(readAddRow(run('/work/app/design/requirements/PRRD.md\tG15.2\t42\t\n'))).toBeUndefined()
    expect(readAddRow(run('/work/app/design/requirements/PRRD.md\tS15.1\t42\t\n'))).toBeUndefined()
    expect(readAddRow(run('Added G15.1\nto PRRD.md\n'))).toBeUndefined()
    expect(readAddRow(run(''))).toBeUndefined()
  })

  test('a rule is found by its number whatever its version, and an add is found by its source draft and wording', () => {
    const rules: ListedRule[] = [
      { id: 'G2.3', text: PREVIOUS, lines: 1, line: 12, path: 'PRRD.md', meta: {} },
      { id: 'G15.1', text: PHRASE, lines: 1, line: 30, path: 'PRRD.md', meta: { 'source-draft': DRAFT } },
      { id: 'S16.1', text: PHRASE, lines: 1, line: 50, path: 'PRRD.md', meta: { 'source-draft': DRAFT } },
    ]
    expect(ruleByNumber(rules, 'G2.1')?.id).toBe('G2.3')
    expect(ruleByNumber(rules, 'G7.1')).toBeUndefined()
    expect(findAdded(rules, DRAFT, PHRASE)).toBe('G15.1')
    expect(findAdded(rules, '20261104_090000-0500-0123456789ab', PHRASE)).toBeUndefined()
    expect(findAdded(rules, DRAFT, `${PHRASE}.`)).toBeUndefined()
    expect(bumpedId('G2.1')).toBe('G2.2')
    expect(bumpedId('S19.9')).toBe('S19.10')
    expect(bumpedId('G2')).toBeUndefined()
    expect(isLaterVersion('G2.2', 'G2.1')).toBe(true)
    expect(isLaterVersion('G2.1', 'G2.1')).toBe(false)
    expect(isLaterVersion('G3.2', 'G2.1')).toBe(false)
  })

  test('a rule line is read from the numbered lines of its document, never from a path outside the PRRD', () => {
    const rule: ListedRule = { id: 'G2.1', text: PREVIOUS, lines: 1, line: 12, path: 'PRRD.md', meta: {} }
    expect(prrdgrepShowPathCall(PLACE, rule)).toEqual({ command: PRRDGREP, argv: ['--design-dir', '/work/app/design', 'show', '--path', '/work/app/design/requirements/PRRD.md'], timeoutMs: 15_000 })
    for (const where of ['../../etc/passwd', '/etc/passwd', 'sub/../../x', '']) expect('refuse' in prrdgrepShowPathCall(PLACE, { ...rule, path: where })).toBe(true)
    const numbered = `11\t\n12\t- **G2.1** — ${PREVIOUS}\r\n112\tother\n`
    expect(lineOf(run(numbered), 12)).toBe(`- **G2.1** — ${PREVIOUS}`)
    expect(lineOf(run(numbered), 13)).toBeUndefined()
    expect(lineOf(run(numbered, 2), 12)).toBeUndefined()
  })
})

describe('the one edit that merges an earlier version', () => {
  const rule: ListedRule = { id: 'G2.1', text: PREVIOUS, lines: 1, line: 12, path: 'PRRD.md', meta: {} }
  const block = '{source-draft:20261101_100000+0100-aaaaaaaaaaaa, created:2026-11-01T10:00:00+0100, updated:2026-11-01T10:00:00+0100}'

  test("the USER's case 2: the version rises, the wording becomes the merge, and the block names the draft", () => {
    const call = mergeEditCall(PLACE, { rule, line: `- **G2.1** — ${PREVIOUS} ${block}`, merged: MERGED, draft: DRAFT })
    expect(call).toEqual({
      command: PRRDGREP,
      argv: [
        '--design-dir',
        '/work/app/design',
        'edit',
        'G2.1',
        '--user',
        '--expect',
        `**G2.1** — ${PREVIOUS} ${block}`,
        '--replace',
        `**G2.2** — ${MERGED} {source-draft:20261101_100000+0100-aaaaaaaaaaaa, last-draft:${DRAFT}, created:2026-11-01T10:00:00+0100, updated:2026-11-01T10:00:00+0100}`,
      ],
      timeoutMs: 45_000,
    })
  })

  test('a rule with no block gets one with the draft, and a last-draft entry is replaced where it stands', () => {
    const bare = mergeEditCall(PLACE, { rule, line: `  - **G2.1**: ${PREVIOUS}  `, merged: MERGED, draft: DRAFT })
    if ('refuse' in bare) throw new Error(bare.refuse)
    expect(bare.argv.slice(-4)).toEqual(['--expect', `**G2.1**: ${PREVIOUS}`, '--replace', `**G2.2**: ${MERGED} {last-draft:${DRAFT}}`])
    const again = mergeEditCall(PLACE, { rule, line: `- **G2.1** — ${PREVIOUS} {last-draft:20261101_100000+0100-aaaaaaaaaaaa, implemented:false}`, merged: MERGED, draft: DRAFT })
    if ('refuse' in again) throw new Error(again.refuse)
    expect(again.argv.at(-1)).toBe(`**G2.2** — ${MERGED} {last-draft:${DRAFT}, implemented:false}`)
  })

  test('a line that holds anything the edit did not read is refused, so the candidate goes to a person', () => {
    const lines = [
      `- **G2.1** — see also ${PREVIOUS}`, // words between the id and the wording
      `- **G2.1** — ${PREVIOUS} and more text`, // words after the wording
      `- **G2.1** — ${PREVIOUS} {x}`, // a brace group that is no block
      `- **G3.1** — ${PREVIOUS}`, // another rule
      `text - **G2.1** — ${PREVIOUS}`, // not a declaration
      `- **G2.1** — something else`, // the wording is not on the line
    ]
    for (const line of lines) expect('refuse' in mergeEditCall(PLACE, { rule, line, merged: MERGED, draft: DRAFT })).toBe(true)
    const ok = `- **G2.1** — ${PREVIOUS}`
    expect('refuse' in mergeEditCall(PLACE, { rule, line: ok, merged: `${MERGED} `, draft: DRAFT })).toBe(true)
    expect('refuse' in mergeEditCall(PLACE, { rule, line: ok, merged: MERGED, draft: 'D1' })).toBe(true)
  })
})

describe('the classifier with no answer', () => {
  test('no answer is exit 3, 5, 124, and 1 with a refused or unknown profile; any other exit is a failure of its own', () => {
    for (const exit of [3, 5, 124]) expect(isNoAnswer(exit, '')).toBe(true)
    expect(isNoAnswer(1, "llm-ext: classify rule-check does not accept profile 'free' (type 'free'); accepted profile types: classifier.")).toBe(true)
    expect(isNoAnswer(1, "llm-ext: unknown profile 'nosuch'. Available profiles: or-jev, local-decision")).toBe(true)
    expect(isNoAnswer(1, 'llm-ext: the plan needs 25 requests, over the limit of 8')).toBe(false)
    for (const exit of [0, 2, 4, 6, 130]) expect(isNoAnswer(exit, '')).toBe(false)
  })

  test('the ping asks the local server for real and a remote profile with --no-call only, and takes plain names only', () => {
    expect(pingCall('llm-ext', 'local-decision')).toEqual({ command: 'llm-ext', argv: ['classify', 'ping', '--profile', 'local-decision'], timeoutMs: 60_000 })
    expect(pingCall('llm-ext', 'or-jev')).toEqual({ command: 'llm-ext', argv: ['classify', 'ping', '--profile', 'or-jev', '--no-call'], timeoutMs: 60_000 })
    for (const profile of ['--json', 'a b', '']) expect('refuse' in pingCall('llm-ext', profile)).toBe(true)
    expect('refuse' in pingCall('', 'local-decision')).toBe(true)
  })
})

describe('the next step of a record, and the moves it needs', () => {
  const NEW: CheckVerdict = { kind: 'new' }
  const c = (state: Candidate['state'], verdict: CheckVerdict | null = null, rule: string | null = null): Candidate => ({ text: PHRASE, state, verdict, rule })
  const record = (candidates: Candidate[] | null, attempts = 1): ConversionRecord => ({ schema: 1, draft: DRAFT, attempts, candidates })

  test('extract first, then check and write each candidate in order before the next is checked', () => {
    expect(nextStep(record(null), new Set())).toEqual({ do: 'extract' })
    expect(nextStep(record([c('pending'), c('pending')]), new Set())).toEqual({ do: 'check', index: 0 })
    expect(nextStep(record([c('checked', NEW), c('pending')]), new Set([0]))).toEqual({ do: 'write', index: 0 })
    expect(nextStep(record([c('writing', NEW), c('pending')]), new Set())).toEqual({ do: 'write', index: 0 })
    expect(nextStep(record([c('written', NEW, 'G9.1'), c('pending')]), new Set())).toEqual({ do: 'check', index: 1 })
  })

  test('a verdict of an earlier run is checked again before a write, and a duplicate or a doubt needs nothing', () => {
    expect(nextStep(record([c('checked', { kind: 'earlier-version', rule: 'G2.1' })]), new Set())).toEqual({ do: 'check', index: 0 })
    const settled = [c('checked', { kind: 'duplicate', rule: 'G1.1' }), c('checked', { kind: 'uncertain', why: 'conflict', rules: ['G2.1'] }), c('written', NEW, 'G9.1')]
    expect(nextStep(record(settled), new Set())).toEqual({ do: 'done' })
    expect(nextStep(record([]), new Set())).toEqual({ do: 'done' })
  })

  test('a checked candidate takes a new verdict, and a checked or writing one can be handed to a person', () => {
    expect(recheck(c('checked', NEW), { kind: 'duplicate', rule: 'G1.1' })).toEqual(c('checked', { kind: 'duplicate', rule: 'G1.1' }))
    for (const state of ['pending', 'written'] as const) expect('refuse' in recheck(c(state, state === 'pending' ? null : NEW, state === 'written' ? 'G9.1' : null), NEW)).toBe(true)
    // A writing candidate whose write did not land goes back to checked with the verdict of the check run again.
    expect(recheck(c('writing', { kind: 'earlier-version', rule: 'G2.1' }), { kind: 'duplicate', rule: 'G2.1' })).toEqual(c('checked', { kind: 'duplicate', rule: 'G2.1' }))
    expect('refuse' in recheck(c('checked', NEW), { kind: 'duplicate', rule: 'nope' } as never)).toBe(true)
    expect(toPerson(c('writing', { kind: 'earlier-version', rule: 'G2.1' }), 'rule-changed', ['G2.2'])).toEqual(c('checked', { kind: 'uncertain', why: 'rule-changed', rules: ['G2.2'] }))
    expect('refuse' in toPerson(c('written', NEW, 'G9.1'), 'rule-changed', ['G9.1'])).toBe(true)
    expect('refuse' in toPerson(c('pending'), 'rule-changed', [])).toBe(true)
    expect('refuse' in toPerson(c('checked', NEW), 'because' as never, [])).toBe(true)
  })

  test('an earlier version of a silver rule waits for a person; every other verdict stands', () => {
    expect(settleVerdict({ kind: 'earlier-version', rule: 'S4.2' })).toEqual({ kind: 'uncertain', why: 'silver-rule', rules: ['S4.2'] })
    for (const verdict of [{ kind: 'earlier-version', rule: 'G4.2' }, { kind: 'duplicate', rule: 'S4.2' }, NEW] as CheckVerdict[]) expect(settleVerdict(verdict)).toEqual(verdict)
  })

  test('a record says waiting, no rule, converted with its rules, or what waits for a person and why', () => {
    expect(draftStatus(record(null))).toEqual({ kind: 'waiting' })
    expect(draftStatus(record(null, 3))).toEqual({ kind: 'person', whys: ['attempts'], rules: [], added: [], updated: [] })
    expect(draftStatus(record([]))).toEqual({ kind: 'no-rule' })
    const done = [c('written', NEW, 'G15.1'), c('written', { kind: 'earlier-version', rule: 'G2.1' }, 'G2.2'), c('checked', { kind: 'duplicate', rule: 'G1.1' })]
    expect(draftStatus(record(done))).toEqual({ kind: 'converted', added: ['G15.1'], updated: ['G2.2'], duplicates: ['G1.1'] })
    const held = [...done, c('checked', { kind: 'uncertain', why: 'no-confident-label', rules: ['G2.1'] }), c('checked', { kind: 'uncertain', why: 'conflict', rules: ['G2.1', 'G3.1'] })]
    expect(draftStatus(record(held))).toEqual({ kind: 'person', whys: ['no-confident-label', 'conflict'], rules: ['G2.1', 'G3.1'], added: ['G15.1'], updated: ['G2.2'] })
  })

  test('the line a person reads names the rules written, or what waits for them', () => {
    expect(statusLine(DRAFT, { kind: 'converted', added: ['G15.1', 'G16.1'], updated: ['G2.2'], duplicates: ['G1.1'] })).toBe(
      `requirements-converter: draft ${DRAFT} converted: added G15.1, G16.1; updated G2.2; already in the PRRD: G1.1.`,
    )
    expect(statusLine(DRAFT, { kind: 'no-rule' })).toBe(`requirements-converter: draft ${DRAFT} holds no rule; nothing was written.`)
    expect(statusLine(DRAFT, { kind: 'waiting' })).toBe(`requirements-converter: draft ${DRAFT} waits to be converted.`)
    expect(statusLine(DRAFT, { kind: 'person', whys: ['no-confident-label'], rules: ['G2.1'], added: ['G15.1'], updated: [] })).toBe(
      `requirements-converter: draft ${DRAFT} waits for a person: the check gave no confident answer; look at G2.1. Written: added G15.1.`,
    )
    expect(statusLine(DRAFT, { kind: 'person', whys: ['attempts'], rules: [], added: [], updated: [] })).toBe(
      `requirements-converter: draft ${DRAFT} waits for a person: 3 runs did not finish it; /requirements-convert ${DRAFT} tries again.`,
    )
    // The way out says only what holds: the next session start only while the record waits and auto is on.
    const head = `requirements-converter: the conversion of draft ${DRAFT} stopped: llm-ext could not start. The draft stays saved and nothing more was written; `
    expect(stoppedLine(DRAFT, 'llm-ext could not start', { atStart: true, byHand: true })).toBe(`${head}it is tried again at the next session start or with /requirements-convert ${DRAFT}.`)
    expect(stoppedLine(DRAFT, 'llm-ext could not start', { atStart: true, byHand: false })).toBe(`${head}it is tried again at the next session start.`)
    expect(stoppedLine(DRAFT, 'llm-ext could not start', { atStart: false, byHand: true })).toBe(`${head}/requirements-convert ${DRAFT} tries it again.`)
    expect(stoppedLine(DRAFT, 'llm-ext could not start', { atStart: false, byHand: false })).toBe(
      `${head}it is tried again only when a person turns the conversion by hand on (/requirements-convert on) and runs /requirements-convert ${DRAFT}.`,
    )
    // The toast is short: the line itself is in the transcript and in the status.
    expect(toastLine(DRAFT, 'person')).toBe(`requirements-converter: draft ${DRAFT} waits for you; the transcript and /requirements-convert status say why.`)
    expect(toastLine(DRAFT, 'stopped')).toBe(`requirements-converter: the conversion of draft ${DRAFT} stopped; the transcript says why.`)
    expect(toastLine(`${DRAFT} ${SECRET}`, 'stopped')).not.toContain(SECRET)
    // A value that is no draft id never reaches the line.
    expect(statusLine(`${DRAFT} ${SECRET}`, { kind: 'no-rule' })).not.toContain(SECRET)
  })
})
