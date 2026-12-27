// The findings of the security review of TRDD-BIARK6KN (2026-12-23), one test or more per derived TRDD. Each was run by the reviewer on
// the build before the fix. Runs the BUILT CLI under a fake HOME and a mktemp corpus; no hidden character stands in this file.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const [A, B, C, D] = ['AAAA0001', 'BBBB0002', 'CCCC0003', 'DDDD0004']
const BOM = String.fromCodePoint(0xfeff)
const ZONES = ['tasks', 'proposals', 'archived']
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'write-review-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ZONES) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => ZONES.flatMap((z) => fs.readdirSync(path.join(DD, z)).filter((f) => f.includes(id)).map((f) => path.join(DD, z, f)))[0]
const read = (id) => fs.readFileSync(fileOf(id), 'utf8')
const seen = (id) => matter(read(id), {}).data
function card(id, { zone = 'tasks', column = 'todo', extra = [], above = '', body = ['- x'], log = [] } = {}) {
  for (const z of ZONES) for (const f of fs.readdirSync(path.join(DD, z))) if (f.includes(id)) fs.rmSync(path.join(DD, z, f), { recursive: true })
  fs.writeFileSync(path.join(DD, zone, `TRDD-20261220_120000+0100-${id}-p.md`), above + [
    '---', `trdd-id: ${id}`, 'title: p', ...(column ? [`column: ${column}`] : []), `status: ${{ tasks: 'tasked', proposals: 'proposed', archived: 'archived' }[zone]}`,
    'created: 2026-12-20T12:00:00+0100', 'updated: 2026-12-20T12:00:00+0100', 'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature',
    'repo: a', 'min-approval-requirement: none', ...extra, '---', '', '# p', '', '## Notes', '', ...body, '', '## Acceptance', '', '- [x] done', '', '## Approval log', '', ...log, '',
  ].join('\n'))
}
const env = () => ({ ...process.env, HOME: T, NO_COLOR: '1' })
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: env() })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
const parallel = (calls) => Promise.all(calls.map((args) => new Promise((done) => {
  const p = spawn(NODE, [DIST, '--design-dir', DD, ...args], { env: env() })
  let out = ''
  p.stdout.on('data', (d) => { out += d })
  p.stderr.on('data', (d) => { out += d })
  p.on('close', (status) => done({ status, out }))
})))
const ok = (...args) => { const r = cli(...args); assert.equal(r.status, 0, `${JSON.stringify(args)}: ${r.out}`); return r.out }
const tree = () => ZONES.flatMap((z) => fs.readdirSync(path.join(DD, z)).sort().map((f) => [z, f, fs.statSync(path.join(DD, z, f)).isFile() ? fs.readFileSync(path.join(DD, z, f), 'utf8') : 'folder']))
function refused(why, ...args) {
  const was = tree()
  const r = cli(...args)
  assert.notEqual(r.status, 0, `${JSON.stringify(args)}: ${r.out}`)
  assert.match(r.out, why, JSON.stringify(args))
  assert.deepEqual(tree(), was, `${JSON.stringify(args)}: a refused write changed the design tree`)
}
const lineOf = (id, text) => { const n = read(id).split('\n').indexOf(text); assert.ok(n >= 0, `no line ${text}`); return String(n + 1) }
const editArgs = (id, from, to, ...rest) => ['edit', id, '--no-bump', '--at-line', lineOf(id, from), '--expect', from, '--replace', to, ...rest]
const dropBlank = (id) => ['edit', id, '--no-bump', '--at-line', '1', '--expect-blank', '--replace', '', '--allow-empty-replace']

const RECORD = ['approved: true', 'approval-judge: user', 'approval-datetime: 2026-12-20T12:00:00+0100', 'mandate: true', 'mandated-by: user', 'depends-on: []', 'blocked-by: []']

test('TRDD-8X7OY75N: a header below line 1 is left alone by every verb, which say how to repair it', () => {
  for (const above of ['\n', '\n\n', '<<<<<<< HEAD\n']) {
    card(A, { column: 'human_review', above, extra: RECORD })
    for (const args of [['fix', A], ['set', A, 'priority', '3'], ['append', A, 'Notes', '- y'], ['check-box', A, '1'], ['move', A, 'dev']]) refused(/line 1/, ...args)
  }
  assert.match(cli('lint', A).out, /UNPARSEABLE[^]*line 1/)
})

test('TRDD-8X7OY75N: edit takes the stray line away, with nothing else, and no guarded field changes on the way', () => {
  card(A, { column: 'human_review', above: '\n', extra: RECORD })
  const healthy = read(A).slice(1)
  for (const [from, to] of [['column: human_review', 'column: dev'], ['created-by: user', 'created-by: main-agent@x'], ['approved: true', 'approved: false'], ['depends-on: []', `depends-on: [TRDD-${B}]`]]) refused(/refus/, ...editArgs(A, from, to))
  refused(/refus/, ...dropBlank(A), '--at-line', lineOf(A, 'column: human_review'), '--expect', 'column: human_review', '--replace', 'column: dev')
  ok(...dropBlank(A))
  assert.equal(read(A), healthy)
  card(A, { above: '<<<<<<< HEAD\n', extra: RECORD })
  ok(...editArgs(A, '<<<<<<< HEAD', '', '--allow-empty-replace')) // leaves the line blank
  ok(...dropBlank(A))
  ok('set', A, 'priority', '3')
})

test('TRDD-8X7OY75N: a header is not looked for in the text of a card that never had one', () => {
  const file = path.join(DD, 'tasks', `TRDD-20261220_120000+0100-${A}-p.md`)
  fs.writeFileSync(file, `# an old card\n\nAn example:\n\n---\ntrdd-id: ${B}\n---\n`)
  ok('fix', A)
  assert.equal(seen(A)['trdd-id'], A)
})

test('TRDD-8X7OY75N: a card with a byte order mark is written like any other', () => {
  card(A, { above: BOM })
  ok('set', A, 'priority', '3')
  ok('append', A, 'Notes', '- y')
  ok('move', A, 'verify_assumptions')
  ok('fix', A)
  const now = matter(read(A).replace(BOM, ''), {}).data
  assert.deepEqual([now.priority, now.column], [3, 'verify_assumptions'])
  assert.equal(read(A).split('trdd-id:').length, 2, 'one header')
})

test('TRDD-YFM05I67: a dependent that cannot be updated is named, the others are updated and the move succeeds', () => {
  const waits = { column: 'blocked', extra: ['pre-block-column: dev', `depends-on: [TRDD-${A}]`, `blocked-by: [TRDD-${A}]`] }
  card(A, { column: 'ai_review' })
  card(B, { ...waits, above: '\n' })
  card(C, waits)
  card(D, waits)
  fs.chmodSync(fileOf(D), 0o000)
  fs.mkdirSync(path.join(DD, 'tasks', 'TRDD-20261220_120000+0100-EEEE0005-folder.md'))
  const out = ok('move', A, 'complete', '--approver', 'user')
  fs.chmodSync(fileOf(D), 0o600)
  assert.equal(seen(A).column, 'complete')
  assert.equal(seen(C).column, 'dev')
  assert.match(out, new RegExp(`${B}[^\n]*not updated`))
  assert.match(out, new RegExp(`${D}[^\n]*not updated`))
  assert.match(out, new RegExp(`${D}[^\n]*cannot be read, so it was not asked`))
})

test('TRDD-AQBQCTH8: a TRDD that cannot be read stops no other one from being finished, derived or a parent, and is named', () => {
  for (const [what, extra] of [['derived', [`parent-trdd: ${B}`, 'derived: true', 'derived-kind: eht']], ['a parent', [`eht: [TRDD-${B}]`]], ['neither', []]]) {
    for (const state of ['unreadable', 'damaged']) {
      card(A, { column: 'ai_review', extra })
      card(B, { column: what === 'derived' ? 'dev' : 'complete', extra: what === 'derived' ? [`eht: [TRDD-${A}]`, `derived-trdds: [TRDD-${A}]`] : [] })
      card(D, { extra: [`derived-trdds: [TRDD-${A}]`], ...(state === 'damaged' ? { above: '\n' } : {}) })
      if (state === 'unreadable') fs.chmodSync(fileOf(D), 0o000)
      const out = ok('move', A, 'complete', '--approver', 'user')
      fs.chmodSync(fileOf(D), 0o600)
      assert.equal(seen(A).column, 'complete', `${what}, ${state}`)
      if (state === 'unreadable' || what === 'neither') assert.match(out, new RegExp(`${D}[^\n]*cannot be read, so it was not asked`), `${what}, ${state}`)
      fs.rmSync(fileOf(A))
    }
  }
})

test('TRDD-YFM05I67: new --derived leaves nothing behind when its parent cannot list it', () => {
  card(A, { above: '\n' })
  refused(/refus/, 'new', '--title', 'child', '--task-type', 'feature', '--author', 'user', '--parent', A, '--derived', 'eht')
})

test('TRDD-YFM05I67: six new --derived at once lose no child', async () => {
  card(A)
  const child = (kind) => ['new', '--title', 'child', '--task-type', 'feature', '--author', 'user', '--parent', A, '--derived', kind]
  const runs = await parallel(['eht', 'npt', 'eht', 'npt', 'eht', 'npt'].map(child))
  for (const r of runs) assert.equal(r.status, 0, r.out)
  const made = runs.map((r) => /created (\w{8})/.exec(r.out)[1]).sort()
  const listed = (key) => (seen(A)[key] ?? []).map((x) => x.replace('TRDD-', '')).sort()
  assert.deepEqual(listed('derived-trdds'), made)
  assert.deepEqual([...listed('npt'), ...listed('eht')].sort(), made)
  assert.deepEqual(listed('depends-on'), listed('npt'))
})

test('TRDD-YFM05I67: two dependency writes at once make no circle, and none is left waiting for a completed TRDD', async () => {
  for (let round = 0; round < 4; round++) {
    card(A)
    card(B)
    const runs = await parallel([['set', A, 'depends-on', `[TRDD-${B}]`], ['set', B, 'depends-on', `[TRDD-${A}]`]])
    assert.deepEqual(runs.map((r) => r.status).sort(), [0, 2], runs.map((r) => r.out).join())
    card(C)
    card(D, { column: 'ai_review' })
    await parallel([['set', C, 'depends-on', `[TRDD-${D}]`], ['move', D, 'complete', '--approver', 'user']])
    assert.equal(seen(D).column, 'complete')
    assert.equal(seen(C).column, 'todo', `round ${round}`)
  }
})

test('TRDD-753Q4SVF: edit writes a key plainly, and takes no merge key', () => {
  card(A, { column: 'blocked', extra: ['pre-block-column: dev', `depends-on: [TRDD-${B}]`, `blocked-by: [TRDD-${B}]`] })
  card(B, { column: 'testing' })
  refused(/plain/, ...editArgs(A, `depends-on: [TRDD-${B}]`, `"depends-on": [TRDD-${B}]`))
  refused(/plain/, ...editArgs(A, 'updated: 2026-12-20T12:00:00+0100', '"updated": 2026-12-20T12:00:00+0100'))
  for (const merge of ['<<: {column: complete}', '<<: {}', '<<: {pre-block-column: complete}']) refused(/plain/, ...editArgs(A, 'repo: a', `repo: a\n${merge}`))
})

test('TRDD-753Q4SVF: a TRDD is released whatever the spelling or list form of its depends-on', () => {
  for (const spelled of [[`"depends-on": [TRDD-${B}]`], ['depends-on:', `  - TRDD-${B}`], ['depends-on:', `- trdd-${B.toLowerCase()}`]]) {
    card(A, { column: 'blocked', extra: ['pre-block-column: dev', ...spelled, 'blocked-by:', `  - TRDD-${B}`] })
    card(B, { column: 'ai_review' })
    ok('move', B, 'complete', '--approver', 'user')
    assert.deepEqual([seen(A).column, seen(A)['blocked-by']], ['dev', []], spelled.join())
  }
})

const code = (n) => String.fromCodePoint(n)
test('TRDD-3AL1R021: edit, on open, finished and archived TRDDs, and the text of new take no hidden or control character', () => {
  const claim = '**Status:** Not started'
  for (const n of [0xfeff, 0x2028, 0xa0, 0x1b]) {
    card(A, { zone: 'archived', column: 'complete', body: [claim] })
    refused(/refus/, ...editArgs(A, claim, code(n)))
    card(A, { column: 'complete', extra: ['release-via: publish'], body: [claim] })
    refused(/refus/, ...editArgs(A, claim, code(n)))
  }
  refused(/refus/, ...editArgs(A, claim, '\n\n'))
  card(A)
  for (const n of [0x1b, 0x08, 0x7f, 0x85, 0x0d, 0x2028]) {
    refused(/control|line/, ...editArgs(A, '- x', `- a${code(n)}b`))
    refused(/control|line/, 'new', '--title', 't', '--task-type', 'feature', '--author', 'user', '--body', `a${code(n)}b`)
  }
  refused(/refus/, ...editArgs(A, 'repo: a', `repo: a #${code(0x85)}approval-judge: user`))
  for (const n of [0x034f, 0x115f, 0x180e, 0x2062, 0x206a, 0x3164, 0xfff9, 0xffa0, 0x1bca0, 0x1d173, 0xe0100]) refused(/hidden/, 'set', A, 'title', `a${code(n)}b`)
})

test('TRDD-3AL1R021 control: both kinds of line end, tabs, emoji and the direction marks pass', () => {
  card(A)
  ok(...editArgs(A, '- x', `- a\tb ${code(0x2764)}${code(0xfe0f)} ${code(0x061c)}${code(0x200f)}`))
  ok('new', '--title', 't', '--task-type', 'feature', '--author', 'user', '--body', 'one\r\ntwo\tthree\nfour')
  fs.writeFileSync(fileOf(A), read(A).replace('- [x] done', '**Status:** Not started').split('\n').join('\r\n'))
  ok('edit', A, '--at-line', lineOf(A, '## Notes\r'), '--expect', '## Notes', '--replace', '## Remarks')
})

test('TRDD-RVOOBX7W: set and move replace a value that is spread over several lines', () => {
  const lists = [['labels:', '  - a', '  - b'], ['labels:', '- a', '', '- b'], ['labels: |', '  a', '', '  b'], ['labels: "a', '  b"']]
  for (const labels of lists) {
    card(A, { extra: [...labels, 'priority: 1'] })
    ok('set', A, 'labels', 'x')
    assert.deepEqual([seen(A).labels, seen(A).priority], ['x', 1], labels.join())
    ok('set', A, 'labels', '[y, z]')
    assert.deepEqual(seen(A).labels, ['y', 'z'])
  }
  card(B)
  for (const to of [['set', A, 'depends-on', '[]'], ['move', A, 'todo', '--clear-blocker'], ['move', A, 'failed']]) {
    card(A, { column: 'blocked', extra: ['pre-block-column: todo', 'depends-on:', `  - TRDD-${B}`, 'blocked-by:', `  - TRDD-${B}`] })
    ok(...to)
    assert.notEqual(seen(A).column, 'blocked')
  }
})

test('TRDD-JEMBX02E: a repair may not hide a second value under an equal key line', () => {
  card(A, { extra: ['approval-judge:', 'effort: M', 'effort: M', 'approval-judge:', '  user'] })
  const at = read(A).split('\n').lastIndexOf('effort: M') + 1
  refused(/refus/, 'edit', A, '--no-bump', '--at-line', String(at), '--expect', 'effort: M', '--replace', '---')
})

test('TRDD-JEMBX02E: fix writes in the header, never in the text', () => {
  card(A, { column: '', body: ['```yaml', 'column: dev', 'trdd-id: x', 'title: y', '```'] })
  ok('fix', A)
  assert.equal(seen(A).column, 'backburner')
  assert.match(read(A), /```yaml\ncolumn: dev\ntrdd-id: x\ntitle: y\n```/)
})

test('TRDD-JEMBX02E: trdd-id is written once, and edit fills a missing column only with one before the work', () => {
  card(A)
  refused(/written once/, 'set', A, 'trdd-id', 'ZZZZ9999')
  for (const [column, more] of [['complete', '\nrelease-via: publish'], ['dev', ''], ['blocked', ''], ['failed', '']]) {
    card(A, { column: '' })
    refused(/refus/, ...editArgs(A, 'title: p', `title: p\ncolumn: ${column}${more}`))
  }
  ok(...editArgs(A, 'title: p', 'title: p\ncolumn: todo'))
})

test('TRDD-JEMBX02E: the Approval log is append-only for edit', () => {
  const log = ['- 2026-12-20T12:00:00+0100 — MANDATE issued by user.']
  card(A, { log })
  refused(/append-only/, ...editArgs(A, log[0], '', '--allow-empty-replace'))
  refused(/append-only/, ...editArgs(A, log[0], `${log[0]} Approved.`))
  refused(/append-only/, ...editArgs(A, '## Approval log', '## Old log'))
  ok(...editArgs(A, '- x', '- y'))
  ok('append', A, 'Approval log', '- a correction')
})

test('TRDD-JEMBX02E: an open code fence above the log does not make a second log', () => {
  card(A, { body: ['```', 'never closed'] })
  ok('move', A, 'verify_assumptions', '--reason', 'one')
  ok('move', A, 'plan', '--reason', 'two')
  assert.equal(read(A).split('## Approval log').length, 2)
})

/** A second file that carries the id of `id`, in `zone`. Returns both file names. */
function twin(id, zone = 'tasks') {
  const second = `TRDD-20261221_120000+0100-${id}-q.md`
  fs.copyFileSync(fileOf(id), path.join(DD, zone, second))
  return [`TRDD-20261220_120000+0100-${id}-p.md`, second]
}

test('TRDD-G2RJZ9T5: no verb writes one of two files that carry the same id, and each refusal names both', () => {
  for (const zone of ['tasks', 'proposals', 'archived']) {
    card(A, { extra: ['mandate: true', 'mandated-by: user'], body: ['- x', '- [ ] open'] })
    const names = twin(A, zone)
    const calls = [
      ['set', A, 'priority', '3'], ['set', A, 'mandated-by', 'none', '--approver', 'user', '--reason', 'r'], ['append', A, 'Notes', '- y'],
      editArgs(A, 'repo: a', 'repo: b'), ['check-box', A, '1'], ['check-box', A, '1', '--uncheck'], ['move', A, 'verify_assumptions'],
      ['move', A, 'cancelled'], ['archive', A], ['fix', A], ['fix', '--path', path.join(DD, 'tasks', names[0])],
      ['new', '--title', 'child', '--task-type', 'feature', '--author', 'user', '--parent', A, '--derived', 'eht'],
    ]
    for (const args of calls) {
      refused(new RegExp(`more than one file carries id ${A}`), ...args)
      const { out } = cli(...args)
      for (const name of names) assert.ok(out.includes(name), `${zone} ${JSON.stringify(args)} does not name ${name}: ${out}`)
    }
    const lint = cli('lint', A).out
    assert.match(lint, /ID-DUPLICATE/)
    for (const name of names) assert.ok(lint.includes(name), `${zone}: lint does not name ${name}: ${lint}`)
    // Reading goes on and says that there are two. Which file answers is not said, so either name may be the other one.
    for (const verb of ['show', 'why', 'unblocks', 'cat']) assert.match(ok(verb, A), new RegExp(`${A} is in another file too: \\S+-${A}-[pq]\\.md`), verb)
    fs.rmSync(path.join(DD, zone, names[1]))
  }
})

test('TRDD-G2RJZ9T5: a dependent that has two files is named and not updated, and the move succeeds', () => {
  card(A, { column: 'ai_review' })
  card(B, { column: 'blocked', extra: ['pre-block-column: dev', `depends-on: [TRDD-${A}]`, `blocked-by: [TRDD-${A}]`] })
  const names = twin(B)
  const out = ok('move', A, 'complete', '--approver', 'user')
  assert.match(out, new RegExp(`${B}[^\n]*not updated`))
  for (const name of names) assert.match(fs.readFileSync(path.join(DD, 'tasks', name), 'utf8'), /^column: blocked$/m)
})

// TRDD-043ZEJRF (issue 76): a header field could not be removed, and `set <id> review-after --unset` stored the word.
test('TRDD-043ZEJRF: set --unset removes a field and nothing else', () => {
  card(A, { extra: ['review-after: 2027-01-01', 'labels:', '  - one', '  - two', 'priority: 1'] })
  const was = read(A).split('\n')
  ok('set', A, 'review-after', '--unset', '--no-bump')
  assert.deepEqual(read(A).split('\n'), was.filter((l) => !l.startsWith('review-after')))
  ok('set', A, 'labels', '--unset')
  assert.deepEqual([seen(A).labels, seen(A).priority, seen(A)['review-after']], [undefined, 1, undefined])
  assert.ok(!read(A).includes('updated: 2026-12-20T12:00:00+0100'), 'a removal changes what the card says')
})

test('TRDD-043ZEJRF: set --unset takes no field that every card has, no record, and no list of links', () => {
  card(A, { extra: ['approved: true', 'mandate: true', 'mandated-by: user', 'approval-judge: user', `depends-on: [TRDD-${B}]`, `blocked-by: [TRDD-${B}]`, 'npt: []', 'eht: []', 'priority: 1'] })
  for (const field of ['trdd-id', 'title', 'column', 'status', 'created', 'updated', 'current-owner', 'created-by', 'task-type', 'min-approval-requirement']) refused(/refus/, 'set', A, field, '--unset')
  for (const field of ['approved', 'mandate', 'mandated-by', 'approval-judge', 'blocked-by']) refused(/refus/, 'set', A, field, '--unset')
  for (const field of ['depends-on', 'npt', 'eht']) refused(new RegExp(`set <id> ${field} "\\[\\]"`), 'set', A, field, '--unset')
  refused(/nothing to remove/, 'set', A, 'effort', '--unset')
  refused(/unrecognised argument/, 'set', A, 'priority', '--unset', '2')
  refused(/--unset/, 'set', A, 'priority', '--unset', '--approver', 'user', '--reason', 'r')
  for (const [zone, column] of [['archived', 'complete'], ['tasks', 'published']]) {
    card(A, { zone, column, extra: ['priority: 1'] })
    refused(/refus/, 'set', A, 'priority', '--unset')
  }
  for (const column of ['superseded', 'complete']) {
    card(A, { column, extra: [`superseded-by: TRDD-${B}`] })
    refused(/refus/, 'set', A, 'superseded-by', '--unset')
  }
  card(A, { extra: [`superseded-by: TRDD-${B}`] })
  ok('set', A, 'superseded-by', '--unset')
})

test('TRDD-043ZEJRF: set takes a value that looks like an option only behind the marker', () => {
  card(A)
  for (const value of ['--unsett', '--x=1', '--help-me']) refused(/put -- before it/, 'set', A, 'effort', value)
  ok('set', A, 'effort', '--', '--unset')
  assert.equal(seen(A).effort, '--unset')
})

test('TRDD-043ZEJRF: the refusal of superseded-by names the way out', () => {
  card(A)
  refused(/move <id> cancelled --reason/, 'set', A, 'superseded-by', 'owner/repo#12')
  refused(/move <id> cancelled --reason/, 'move', A, 'superseded', '--approver', 'user', '--superseded-by', 'owner/repo#12')
})

test('TRDD-8M9SFWTQ: set approval-tier --unset takes the old field away and keeps what it said', () => {
  card(A, { extra: ['approval-tier: 2'] })
  const text = read(A).split('\n').filter((l) => !l.startsWith('min-approval-requirement')).join('\n')
  fs.writeFileSync(fileOf(A), text)
  ok('set', A, 'approval-tier', '--unset')
  assert.doesNotMatch(read(A), /^approval-tier/m)
  assert.match(read(A), /^min-approval-requirement: manager$/m)
  refused(/nothing to remove/, 'set', A, 'approval-tier', '--unset')
})
