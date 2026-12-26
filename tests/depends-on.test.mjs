// TRDD-AU86L20O, spec 3p-trdd-fields-v1 clauses 3P-FLD-200 to 208 (USER, 2026-12-23): `depends-on` is the true list of the
// dependencies of a TRDD, `blocked-by` is the part of it that is not completed yet, computed by the tool, and a TRDD stands in
// `blocked` exactly while its `blocked-by` is not empty. Runs the BUILT CLI under a fake HOME and a mktemp corpus.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const [A, B, C] = ['AAAA0001', 'BBBB0002', 'CCCC0003']
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'depends-on-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function card(id, o = {}) {
  const { column = 'todo', zone = 'tasks', extra = [], dir = DD } = o
  fs.writeFileSync(path.join(dir, zone, `TRDD-20261223_120000+0100-${id}-probe.md`), [
    '---', `trdd-id: ${id}`, 'title: dependency probe', `column: ${column}`,
    `status: ${{ tasks: 'tasked', proposals: 'proposed', archived: 'archived' }[zone]}`,
    'created: 2026-12-23T12:00:00+0100', 'updated: 2026-12-23T12:00:00+0100', 'current-owner: user', 'created-by: user',
    'assignee: user', 'task-type: feature', 'min-approval-requirement: none', ...extra,
    '---', '', '# dependency probe', '', '## Acceptance', '', '- [x] done', '', '## Approval log', '',
  ].join('\n'))
}
const fileOf = (id) => ['tasks', 'proposals', 'archived'].map((z) => path.join(DD, z, `TRDD-20261223_120000+0100-${id}-probe.md`)).find((f) => fs.existsSync(f))
const read = (id) => fs.readFileSync(fileOf(id), 'utf8')
const field = (id, name) => (read(id).match(new RegExp(`^${name}: ?(.*)$`, 'm')) ?? [])[1]
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
const ok = (...args) => { const r = cli(...args); assert.equal(r.status, 0, r.out); return r.out }
const refused = (id, why, ...args) => {
  const before = read(id)
  const r = cli(...args)
  assert.notEqual(r.status, 0, r.out)
  assert.match(r.out, why)
  assert.equal(read(id), before, 'a refused write must leave the file byte-identical')
}

// TRDD-M92PT5DH (issue 14): why left out the row of a blocked TRDD on the way, and printed twice what npt: and blocked-by: both name.
test('why shows every blocked TRDD on the way and each blocker once', () => {
  const [open, root, mid, top, both] = ['WHYA0001', 'WHYR0002', 'WHYB0003', 'WHYQ0004', 'WHYP0005']
  card(open)
  card(root)
  card(mid, { column: 'blocked', extra: [`blocked-by: [${root}]`] })
  card(top, { column: 'blocked', extra: [`blocked-by: [${mid}]`] })
  card(both, { column: 'blocked', extra: [`npt: [${open}, ${mid}]`, `blocked-by: [${open}, ${mid}]`] })
  const tree = (id) => ok('why', id).split('ROOT CAUSE')[0].split('\n').slice(2).map((l) => /(?:◆ ROOT )?(WHY\w{5}) /.exec(l)?.[1]).filter(Boolean)
  assert.deepEqual(tree(top), [mid, root])
  assert.deepEqual(tree(both), [open, mid, root])
})
test('set depends-on writes the list, computes blocked-by and moves the TRDD to blocked', () => {
  card(A)
  card(B, { column: 'dev' })
  card(C, { column: 'complete', zone: 'archived' })
  assert.match(ok('set', A, 'depends-on', `[TRDD-${B}, trdd-${C.toLowerCase()}, other-project, other-project:TRDD-ZZZZ0009]`), /column todo -> blocked/)
  assert.equal(field(A, 'depends-on'), `[TRDD-${B}, TRDD-${C}, other-project, other-project:TRDD-ZZZZ0009]`)
  assert.equal(field(A, 'blocked-by'), `[TRDD-${B}, other-project, other-project:TRDD-ZZZZ0009]`)
  assert.equal(field(A, 'column'), 'blocked')
  assert.equal(field(A, 'pre-block-column'), 'todo')
  assert.doesNotMatch(ok('lint', A), /BLOCK/)
})

test('a list whose entries are all completed keeps them and blocks nothing', () => {
  card(A)
  card(C, { column: 'complete', zone: 'archived' })
  ok('set', A, 'depends-on', `[TRDD-${C}]`)
  assert.equal(field(A, 'depends-on'), `[TRDD-${C}]`)
  assert.equal(field(A, 'blocked-by'), '[]')
  assert.equal(field(A, 'column'), 'todo')
})

test('completing the last dependency returns the TRDD to its former column, and only the last one does', () => {
  card(A, { column: 'dev' })
  card(B, { column: 'ai_review' })
  card(C, { column: 'ai_review' })
  ok('set', A, 'depends-on', `[TRDD-${B}, TRDD-${C}]`)
  ok('move', B, 'complete')
  assert.equal(field(A, 'blocked-by'), `[TRDD-${C}]`)
  assert.equal(field(A, 'column'), 'blocked')
  assert.match(ok('move', C, 'complete'), new RegExp(`${A}.*blocked -> dev`))
  assert.equal(field(A, 'blocked-by'), '[]')
  assert.equal(field(A, 'column'), 'dev')
  assert.equal(field(A, 'pre-block-column'), undefined)
  assert.equal(field(A, 'depends-on'), `[TRDD-${B}, TRDD-${C}]`)
})

test('a cancelled or superseded dependency is not completed', () => {
  card(A)
  card(B)
  ok('set', A, 'depends-on', `[TRDD-${B}]`)
  ok('move', B, 'cancelled')
  assert.equal(field(A, 'column'), 'blocked')
  ok('set', A, 'depends-on', '[]')
  assert.equal(field(A, 'column'), 'todo')
})

test('other forms, unknown ids, itself and rings are refused', () => {
  card(A)
  card(B)
  card(C)
  for (const bad of ['gh:o/r#1', 'decision:user', B, 'TRDD-ZZZZ0009', 'TRDD-short', `TRDD-${A}`, 'two words', 'x:y']) refused(A, /depends-on/, 'set', A, 'depends-on', `[${bad}]`)
  ok('set', A, 'depends-on', `[TRDD-${B}]`)
  ok('set', B, 'depends-on', `[TRDD-${C}]`)
  refused(C, /each other|ring|circle/, 'set', C, 'depends-on', `[TRDD-${A}]`)
})

test('blocked-by is never written by hand', () => {
  card(A)
  card(B)
  refused(A, /depends-on/, 'set', A, 'blocked-by', `[TRDD-${B}]`)
  card(C, { extra: ['depends-on: []', 'blocked-by: []'] })
  const line = read(C).split('\n').findIndex((l) => l.startsWith('blocked-by:')) + 1
  refused(C, /depends-on/, 'edit', C, '--at-line', String(line), '--expect', 'blocked-by: []', '--replace', `blocked-by: [TRDD-${B}]`)
  refused(C, /depends-on/, 'edit', C, '--at-line', String(line - 1), '--expect', 'depends-on: []', '--replace', `depends-on: [TRDD-${B}]`)
})

test('while something is open the TRDD leaves blocked only to be cancelled, superseded or failed', () => {
  card(A, { column: 'dev' })
  card(B)
  ok('set', A, 'depends-on', `[TRDD-${B}]`)
  for (const to of ['dev', 'todo', 'complete']) refused(A, new RegExp(`${B}`), 'move', A, to)
  ok('move', A, 'failed')
  assert.equal(field(A, 'column'), 'failed')
  assert.equal(field(A, 'pre-fail-column'), 'dev')
  assert.doesNotMatch(ok('lint', A), /BLOCK/)
  refused(A, new RegExp(`${B}`), 'move', A, 'dev')
  ok('move', A, 'blocked')
  assert.equal(field(A, 'pre-block-column'), 'dev')
  ok('move', A, 'cancelled')
  assert.equal(field(A, 'column'), 'cancelled')
})

test('--clear-blocker takes the open entries out of depends-on', () => {
  card(A)
  card(B)
  card(C, { column: 'complete', zone: 'archived' })
  ok('set', A, 'depends-on', `[TRDD-${B}, TRDD-${C}]`)
  ok('move', A, 'todo', '--clear-blocker')
  assert.equal(field(A, 'depends-on'), `[TRDD-${C}]`)
  assert.equal(field(A, 'blocked-by'), '[]')
  assert.equal(field(A, 'column'), 'todo')
})

test('nothing but an open dependency moves a TRDD into blocked', () => {
  card(A, { extra: ['review-after: 2099-01-01', 'labels: [hub-blocked, fleet-ask]'] })
  refused(A, /depends-on/, 'move', A, 'blocked')
})

test('a proposal records its dependencies without moving, and is blocked once approved', () => {
  card(A, { column: 'proposal', zone: 'proposals' })
  card(B)
  ok('set', A, 'depends-on', `[TRDD-${B}]`)
  assert.equal(field(A, 'column'), 'proposal')
  assert.equal(field(A, 'blocked-by'), `[TRDD-${B}]`)
  assert.doesNotMatch(ok('lint', A), /BLOCK/)
  ok('move', A, 'planned', '--approver', 'user')
  assert.equal(field(A, 'column'), 'blocked')
  assert.equal(field(A, 'pre-block-column'), 'planned')
})

test('new --depends-on creates a TRDD that is blocked while the dependency is open', () => {
  card(B)
  const id = /created (\w{8})/.exec(ok('new', '--title', 'x', '--task-type', 'feature', '--author', 'user', '--depends-on', `TRDD-${B},other`))[1]
  const text = fs.readFileSync(path.join(DD, 'tasks', fs.readdirSync(path.join(DD, 'tasks')).find((f) => f.includes(id))), 'utf8')
  assert.match(text, new RegExp(`^depends-on: \\[TRDD-${B}, other\\]\nblocked-by: \\[TRDD-${B}, other\\]$`, 'm'))
  assert.match(text, /^column: blocked$/m)
  assert.match(text, /^pre-block-column: backburner$/m)
  assert.notEqual(cli('new', '--title', 'y', '--task-type', 'feature', '--author', 'user', '--depends-on', 'TRDD-ZZZZ0009').status, 0)
})

test('npt entries are written into depends-on too', () => {
  card(A)
  card(B)
  ok('set', A, 'npt', `[${B}]`)
  assert.equal(field(A, 'depends-on'), `[TRDD-${B}]`)
  assert.equal(field(A, 'column'), 'blocked')
})

test('a TRDD of another project is judged by its own column, found through the registry', () => {
  const other = path.join(T, 'other', 'design')
  for (const z of ['tasks', 'archived', 'requirements']) fs.mkdirSync(path.join(other, z), { recursive: true })
  fs.writeFileSync(path.join(other, 'requirements', 'PRRD.md'), '---\nproject-id: other\n---\n\n# PRRD\n')
  card(B, { column: 'complete', zone: 'archived', dir: other })
  card(C, { dir: other })
  fs.mkdirSync(path.join(T, '.claude', '3-pillars'), { recursive: true })
  fs.writeFileSync(path.join(T, '.claude', '3-pillars', 'corpora.json'), JSON.stringify({ corpora: { [other]: { path: other, scope: 'project', firstSeen: '2026-12-23T00:00:00Z' } } }))
  card(A)
  ok('set', A, 'depends-on', `[other:TRDD-${B}, other:TRDD-${C}]`)
  assert.equal(field(A, 'blocked-by'), `[other:TRDD-${C}]`)
  // TRDD-16S4BFQT: a scratch copy of that project, registered by an older version and named first, does not answer for it.
  const copy = path.join(T, 'other', 'reports_dev', 'copy', 'design')
  for (const z of ['tasks', 'archived', 'requirements']) fs.mkdirSync(path.join(copy, z), { recursive: true })
  fs.writeFileSync(path.join(copy, 'requirements', 'PRRD.md'), '---\nproject-id: other\n---\n\n# PRRD\n')
  card(C, { column: 'complete', zone: 'archived', dir: copy })
  fs.mkdirSync(path.join(T, 'other', '.git'))
  fs.writeFileSync(path.join(T, '.claude', '3-pillars', 'corpora.json'), JSON.stringify({ corpora: { [copy]: { path: copy, scope: 'project', firstSeen: '2026-11-19T00:00:00Z' }, [other]: { path: other, scope: 'project', firstSeen: '2026-12-23T00:00:00Z' } } }))
  card(A)
  ok('set', A, 'depends-on', `[other:TRDD-${C}]`)
  assert.equal(field(A, 'blocked-by'), `[other:TRDD-${C}]`)
})

test('a project without Git and PRRD is found by its folder name, and still by its old name design', () => {
  const other = path.join(T, 'nogit', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(other, z), { recursive: true })
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.writeFileSync(path.join(DD, 'requirements', 'PRRD.md'), '---\nproject-id: mine\n---\n\n# PRRD\n')
  card(B, { column: 'complete', zone: 'archived', dir: other })
  card(C, { dir: other })
  fs.mkdirSync(path.join(T, '.claude', '3-pillars'), { recursive: true })
  fs.writeFileSync(path.join(T, '.claude', '3-pillars', 'corpora.json'), JSON.stringify({ corpora: { [other]: { path: other, scope: 'project', firstSeen: '2026-12-23T00:00:00Z' } } }))
  card(A)
  // Also from a project that has neither: design was its own old name too, and may still mean the other one.
  for (const named of [true, false]) {
    if (!named) fs.rmSync(path.join(DD, 'requirements', 'PRRD.md'))
    card(A)
    ok('set', A, 'depends-on', `[nogit:TRDD-${B}, design:TRDD-${B}, nogit:TRDD-${C}]`)
    assert.equal(field(A, 'blocked-by'), `[nogit:TRDD-${C}]`)
  }
  card(A)
  refused(A, /is a TRDD of this project/, 'set', A, 'depends-on', `[proj:TRDD-${B}]`)
  // Under its old name too when the TRDD is here: it would wait for itself, or two would wait for each other.
  card(B)
  for (const id of [A, B]) refused(A, /is a TRDD of this project/, 'set', A, 'depends-on', `[design:TRDD-${id}]`)
})

test('lint reports a stored blocked-by that is not what depends-on says, and fix corrects it with the column', () => {
  card(B)
  card(A, { extra: [`depends-on: [TRDD-${B}]`, 'blocked-by: []'] })
  assert.match(cli('lint', A).out, /BLOCKED-BY-STALE/)
  assert.match(ok('next'), new RegExp(B))
  assert.doesNotMatch(ok('next'), new RegExp(`${A}[^\n]*READY|^\\s*${A}`, 'm'), 'next must judge depends-on itself, not the stale blocked-by')
  ok('fix', A)
  assert.equal(field(A, 'blocked-by'), `[TRDD-${B}]`)
  assert.equal(field(A, 'column'), 'blocked')
  assert.doesNotMatch(ok('lint', A), /BLOCK/)
})

test('fix moves a hand-written blocked-by into depends-on, and leaves one that names no TRDD to the writer', () => {
  card(B)
  card(A, { column: 'blocked', extra: ['pre-block-column: dev', `blocked-by: [${B}]`] })
  card(C, { column: 'blocked', extra: ['pre-block-column: dev', 'blocked-by: [decision:user]'] })
  assert.match(cli('lint', A).out, /BLOCKED-BY-BY-HAND/)
  ok('fix', A)
  assert.equal(field(A, 'depends-on'), `[TRDD-${B}]`)
  assert.equal(field(A, 'blocked-by'), `[TRDD-${B}]`)
  assert.equal(field(A, 'column'), 'blocked')
  const before = read(C)
  cli('fix', C)
  assert.equal(read(C), before)
  assert.match(cli('lint', C).out, /BLOCKED-BY-BY-HAND[^]*decision:user/)
})

// TRDD-RQQ9UCSD: every open column of the board, not a sample of it.
test('an open dependency blocks a TRDD from every open column, and that column is where it returns', () => {
  card(B)
  for (const column of ['planned', 'backburner', 'approval', 'design', 'design_ai_review', 'design_human_review', 'todo', 'verify_assumptions', 'plan', 'dispatch', 'dev', 'testing', 'ai_review', 'human_review', 'publish', 'deploy', 'live_auditing']) {
    card(A, { column })
    ok('set', A, 'depends-on', `[TRDD-${B}]`)
    assert.deepEqual([field(A, 'column'), field(A, 'pre-block-column')], ['blocked', column])
    ok('set', A, 'depends-on', '[]')
    assert.deepEqual([field(A, 'column'), field(A, 'pre-block-column')], [column, undefined])
  }
})

// TRDD-1V6YKLZ5: `why` said that an issue or another project holds a card whose blockers were all completed.
test('why says what holds a blocked TRDD that no open TRDD of this corpus holds', () => {
  card(A)
  ok('set', A, 'depends-on', '[other-project, other-project:TRDD-ZZZZ0009]')
  assert.match(ok('why', A), /BLOCKED by other-project, other-project:TRDD-ZZZZ0009/)
  card(C, { column: 'complete', zone: 'archived' })
  card(A, { column: 'blocked', extra: ['pre-block-column: dev', `depends-on: [TRDD-${C}]`, 'blocked-by: []'] })
  assert.match(ok('why', A), /nothing it depends on is open[^]*fix/)
  card(A, { column: 'blocked', extra: ['pre-block-column: dev', 'blocked-by: [ZZZZ0009]'] })
  assert.match(ok('why', A), /ZZZZ0009, which is no TRDD/)
})
