// TRDD-AU86L20O, spec 3p-trdd-fields-v1: the header holds only the fields of the spec (3P-FLD-100), `derived-trdds` lists the TRDDs
// that cover the holes a TRDD opens (3P-FLD-607, 608), and a change of the text asks for the dependencies again (3P-FLD-200).
// Runs the BUILT CLI under a fake HOME and a mktemp corpus.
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
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'header-fields-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id, zone = 'tasks') => path.join(DD, zone, `TRDD-20261223_120000+0100-${id}-probe.md`)
const read = (id, zone) => fs.readFileSync(fileOf(id, zone), 'utf8')
const field = (id, name) => (read(id).match(new RegExp(`^${name}: ?(.*)$`, 'm')) ?? [])[1]
function card(id, extra = [], zone = 'tasks', column = 'todo') {
  fs.writeFileSync(fileOf(id, zone), [
    '---', `trdd-id: ${id}`, 'title: field probe', `column: ${column}`, `status: ${zone === 'tasks' ? 'tasked' : 'archived'}`,
    'created: 2026-12-23T12:00:00+0100', 'updated: 2026-12-23T12:00:00+0100', 'current-owner: user', 'created-by: user',
    'assignee: user', 'task-type: feature', 'min-approval-requirement: none', ...extra,
    '---', '', '# field probe', '', 'The task.', '', '## Notes', '', '- one', '', '## Acceptance', '', '- [x] done', '', '## Approval log', '',
  ].join('\n'))
}
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
const ok = (...args) => { const r = cli(...args); assert.equal(r.status, 0, r.out); return r.out }

test('the list of fields in the tool is the list of fields in the spec', () => {
  const spec = fs.readFileSync(path.join(ROOT, 'design', 'specs', '3p-trdd-fields-v1.md'), 'utf8')
  const rules = new Set(['the-task-decides', 'blocked-column', 'project-dependency', 'completed', 'derived-lists'])
  const named = [...spec.matchAll(/^`3P-FLD-([2-9]\d\d)` \*\*([a-z-]+)\*\*/gm)].map((m) => m[2]).filter((n) => !rules.has(n))
  assert.ok(named.length > 70, `parsed only ${named.length}`)
  const source = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'trdd-fields.ts'), 'utf8')
  const list = (name) => [...source.match(new RegExp(`${name}[^=]*= new Set\\(\\[([^]*?)\\]\\)`))[1].matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
  assert.deepEqual(list('TRDD_FIELDS').sort(), named.sort())
  const undecided = spec.match(/^`3P-FLD-100`.*unknown: (.*)\.$/m)[1].match(/[a-z-]{4,}/g)
  assert.deepEqual(list('UNDECIDED_FIELDS').sort(), undecided.sort())
})

test('a write that would add a field outside the spec is refused and leaves the file as it was', () => {
  card(A)
  const before = read(A)
  const line = before.split('\n').findIndex((l) => l.startsWith('assignee:')) + 1
  for (const args of [['set', A, 'blocker-pattern', 'x'], ['edit', A, '--at-line', String(line), '--expect', 'assignee: user', '--replace', 'my-field: x']]) {
    const r = cli(...args)
    assert.equal(r.status, 2, r.out)
    assert.match(r.out, /(blocker-pattern|my-field).*no field of a TRDD/)
    assert.equal(read(A), before)
  }
})

test('lint reports a field outside the spec on an open TRDD, not on an archived one, and not one the USER has not decided on', () => {
  card(A, ['my-field: x', 'ticket-kind: probe', 'unblock-when: []'])
  card(B, ['my-field: x'], 'archived', 'complete')
  const r = cli('lint', A)
  assert.equal(r.status, 1, r.out)
  assert.match(r.out, /FIELD-UNKNOWN[^]*my-field/)
  assert.doesNotMatch(r.out, /ticket-kind|unblock-when/)
  assert.doesNotMatch(cli('lint', B).out, /FIELD-UNKNOWN/)
  card(A, ['my-field: x'])
  ok('set', A, 'priority', '3')
})

test('derived-trdds holds the TRDDs that name this one as parent, whichever list they are set in', () => {
  card(A)
  card(B, [`parent-trdd: ${A}`])
  card(C)
  ok('set', A, 'npt', `[${C}]`)
  assert.equal(field(A, 'derived-trdds'), undefined, 'a prerequisite that was not created for this TRDD is not derived from it')
  assert.doesNotMatch(cli('lint', A).out, /DERIVED-/)
  ok('set', A, 'eht', `[${B}]`)
  assert.equal(field(A, 'derived-trdds'), `[TRDD-${B}]`)
  ok('set', A, 'eht', '[]')
  assert.equal(field(A, 'derived-trdds'), '[]')
  ok('set', A, 'derived-trdds', `[TRDD-${B}]`)
  assert.equal(field(A, 'eht'), `[TRDD-${B}]`)
  const before = read(A)
  for (const bad of ['TRDD-ZZZZ0009', `TRDD-${A}`, `TRDD-${C}`, 'some words']) assert.equal(cli('set', A, 'derived-trdds', `[${bad}]`).status, 2, bad)
  assert.equal(read(A), before)
})

test('new --parent --derived creates the TRDD and lists it in the parent, or creates nothing', () => {
  card(A)
  const made = (...args) => cli('new', '--title', 'child', '--task-type', 'feature', '--author', 'user', '--parent', A, ...args)
  const eht = /created (\w{8})/.exec(made('--derived', 'eht').out)[1]
  assert.equal(field(A, 'derived-trdds'), `[TRDD-${eht}]`)
  assert.equal(field(A, 'eht'), `[TRDD-${eht}]`)
  assert.equal(field(A, 'column'), 'todo')
  const npt = /created (\w{8})/.exec(made('--derived', 'npt').out)[1]
  assert.equal(field(A, 'derived-trdds'), `[TRDD-${eht}, TRDD-${npt}]`)
  assert.equal(field(A, 'depends-on'), `[TRDD-${npt}]`)
  assert.equal(field(A, 'column'), 'blocked')
  assert.doesNotMatch(cli('lint').out, /DERIVED|GRAPH-/)
  const files = () => fs.readdirSync(path.join(DD, 'tasks')).length
  const count = files()
  assert.equal(made('--derived', 'other').status, 2)
  card(A, [], 'archived', 'complete')
  fs.rmSync(fileOf(A))
  assert.equal(made('--derived', 'eht').status, 2)
  assert.equal(files(), count - 1, 'a TRDD that its parent cannot list is not left behind')
})

test('a TRDD is not complete while one of its derived-trdds is open, even one that only this list names', () => {
  card(A, [`derived-trdds: [TRDD-${B}]`], 'tasks', 'testing')
  card(B, [`parent-trdd: ${A}`])
  const r = cli('move', A, 'complete')
  assert.notEqual(r.status, 0, r.out)
  assert.match(r.out, new RegExp(B))
  assert.match(cli('lint', A).out, /DERIVED-TRDDS-STALE/)
  ok('fix', A)
  assert.equal(field(A, 'eht'), `[TRDD-${B}]`)
  assert.doesNotMatch(cli('lint', A).out, /DERIVED-TRDDS-STALE/)
})

test('lint reports a derived TRDD that does not name this one as its parent', () => {
  card(A, [`eht: [${B}]`, `derived-trdds: [TRDD-${B}]`])
  card(B)
  assert.match(cli('lint', A).out, new RegExp(`DERIVED-PARENT-MISMATCH[^]*${B}`))
})

test('a write that changes the text asks to evaluate the dependencies again; one that does not, does not', () => {
  card(A)
  const line = read(A).split('\n').indexOf('The task.') + 1
  assert.match(ok('edit', A, '--at-line', String(line), '--expect', 'The task.', '--replace', 'Another task.'), /depends-on/)
  assert.match(ok('append', A, 'Notes', '- two'), /depends-on/)
  assert.doesNotMatch(ok('append', A, 'Approval log', '- three'), /depends-on/)
  const owner = read(A).split('\n').indexOf('current-owner: user') + 1
  assert.doesNotMatch(ok('edit', A, '--at-line', String(owner), '--expect', 'current-owner: user', '--replace', 'current-owner: main-agent@proj'), /depends-on/)
})
