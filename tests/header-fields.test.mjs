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

// TRDD-HWQ0GB8C: an empty value left `field: ` with a space at its end, which a header line may not have (3P-FLD-103).
test('set with an empty value writes the field with no space after the colon', () => {
  card(A)
  card(B, ['labels: [x]'])
  for (const id of [A, B]) {
    ok('set', id, 'labels', '')
    assert.match(read(id), /^labels:$/m)
    ok('set', id, 'severity', 'high ')
    assert.match(read(id), /^severity: high$/m)
    assert.doesNotMatch(read(id).split('\n---')[0], /[ \t]$/m)
  }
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
  ok('set', B, 'parent-trdd', '""')
  ok('set', A, 'eht', '[]')
  assert.equal(field(A, 'derived-trdds'), '[]')
  ok('set', B, 'parent-trdd', A)
  ok('set', A, 'derived-trdds', `[TRDD-${B}]`)
  assert.equal(field(A, 'eht'), `[TRDD-${B}]`)
  const before = read(A)
  for (const bad of ['TRDD-ZZZZ0009', `TRDD-${A}`, `TRDD-${C}`, 'some words']) assert.equal(cli('set', A, 'derived-trdds', `[${bad}]`).status, 2, bad)
  assert.equal(read(A), before)
})

const derivedFindings = () => [...new Set(cli('lint').out.match(/(?:GRAPH|DERIVED)-[A-Z0-9-]+/g) ?? [])].join()
/** A parent A with one derived TRDD B, listed in `kind`. */
function family(kind, zone = 'tasks', column = 'todo', flags = ['derived: true', `derived-kind: ${kind}`]) {
  fs.rmSync(fileOf(B), { force: true })
  card(A)
  card(B, [`parent-trdd: ${A}`, ...flags], zone, column)
  ok('set', A, kind, `[${B}]`)
}
const KINDS = [['npt', 'eht'], ['eht', 'npt']]
// The columns between are not what these tests are about.
const SKIP = ['--allow-skip', '--reason', 'probe']

test('TRDD-Z995O7MF: set keeps an open derived TRDD listed, and each way out that it names leaves lint nothing to report', () => {
  for (const [kind, other] of KINDS) {
    family(kind)
    card(C)
    const before = read(A)
    for (const [key, value] of [[kind, '[]'], [kind, `[${C}]`], ['derived-trdds', '[]']]) {
      const r = cli('set', A, key, value)
      assert.equal(r.status, 2, `${key} ${value}: ${r.out}`)
      assert.match(r.out, new RegExp(`${B} was created for ${A}.*set ${B} parent-trdd '""'.*set ${B} derived false`))
      assert.match(r.out, new RegExp(`To move it from one list to the other: name it in the new one, take it out of the old one, then run .*set ${B} derived-kind <npt or eht>`))
      assert.equal(read(A), before)
    }
    ok('set', A, other, `[${B}]`)
    ok('set', A, kind, '[]')
    assert.equal(field(A, 'derived-trdds'), `[TRDD-${B}]`)
    ok('set', B, 'derived-kind', other)
    assert.equal(derivedFindings(), '', `moved from ${kind} to ${other}`)
    ok('set', B, 'parent-trdd', '""')
    ok('set', B, 'derived', 'false')
    ok('set', A, other, '[]')
    assert.deepEqual([field(A, 'derived-trdds'), derivedFindings()], ['[]', ''], `taken out of ${other}`)
  }
})

test('TRDD-Z995O7MF: a finished derived TRDD stays in its list, because it can be reopened; then it can leave', () => {
  for (const [kind, other] of KINDS) {
    family(kind, 'tasks', 'complete')
    const before = read(A)
    for (const [key, value] of [[kind, '[]'], ['derived-trdds', '[]'], [other, `[${B}]`]]) {
      const r = cli('set', A, key, value)
      assert.equal(r.status, 2, `${key} ${value}: ${r.out}`)
      assert.match(r.out, key === other ? new RegExp(`${B} is finished and says derived-kind: ${kind}`) : new RegExp(`reopen it first with .*move ${B} <column>`))
      assert.equal(read(A), before)
    }
    ok('move', B, 'todo')
    ok('set', B, 'parent-trdd', '""')
    ok('set', B, 'derived', 'false')
    ok('set', A, kind, '[]')
    assert.deepEqual([field(A, 'derived-trdds'), derivedFindings()], ['[]', ''])
  }
})

test('TRDD-Z995O7MF: an archived derived TRDD that was completed stays in its list, unless it lacks the flag that nobody can add any more', () => {
  for (const [kind, other] of KINDS) {
    family(kind, 'archived', 'complete')
    assert.equal(derivedFindings(), '')
    const before = read(A)
    for (const [key, value] of [[kind, '[]'], ['derived-trdds', '[]'], [other, `[${B}]`]]) {
      const r = cli('set', A, key, value)
      assert.equal(r.status, 2, `${key} ${value}: ${r.out}`)
      assert.match(r.out, /archived/)
      assert.doesNotMatch(r.out, /parent-trdd '""'|derived-kind \w+`/, 'advice that an archived TRDD refuses')
      assert.equal(read(A), before)
    }
    for (const column of ['complete', 'cancelled', 'failed', 'testing', 'blocked']) {
      family(kind, 'archived', column, [])
      // In `npt` lint also says that a parent waits for one that will never be completed.
      const waits = kind === 'npt' && column !== 'complete' ? ',GRAPH-BLOCKED-BY-DEFINITIVE' : ''
      assert.equal(derivedFindings(), `DERIVED-FLAG-MISSING${waits}`, `${kind} ${column}`)
      ok('set', A, kind, '[]')
      assert.deepEqual([field(A, kind), field(A, 'derived-trdds'), derivedFindings()], ['[]', '[]', ''], `${kind} ${column}`)
    }
  }
})

test('TRDD-Z995O7MF: a parent is not held for good by a derived TRDD that was archived without being completed', () => {
  for (const [kind, other] of KINDS) {
    for (const column of ['cancelled', 'failed', 'testing', 'blocked', 'superseded']) {
      family(kind, 'archived', column)
      // It may leave, but not go into the other list: its derived-kind is frozen.
      const before = read(A)
      const moved = cli('set', A, other, `[${B}]`)
      assert.equal(moved.status, 2, `${kind} ${column}: ${moved.out}`)
      assert.match(moved.out, new RegExp(`${B} is archived and says derived-kind: ${kind}`))
      assert.equal(read(A), before)
      // A superseded one in `eht` is replaced by its successor, so the gate does not wait for it.
      const waits = !(kind === 'eht' && column === 'superseded')
      if (waits) assert.equal(cli('move', A, 'complete', '--approver', 'user', ...SKIP).status, 2, `${kind} ${column}: it is not completed, so the parent waits`)
      ok('set', A, kind, '[]')
      assert.equal(field(A, 'derived-trdds'), '[]')
      ok('move', A, 'dev', ...SKIP)
      ok('move', A, 'complete', '--approver', 'user', ...SKIP)
      fs.rmSync(fileOf(A, 'archived'))
    }
  }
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

// TRDD-BIARK6KN: a gate that reads the header with one line pattern misses every other spelling the reader understands, and every line
// of a card with CR LF line ends. The names and the two dependency fields are judged as the reader sees them.
test('no spelling and no line end gets a field outside the spec, or a hand-written dependency, past edit', () => {
  const spelled = (key, value) => [`${key}: ${value}`, `"${key}": ${value}`, `'${key}': ${value}`, `${key} : ${value}`, `<<: {${key}: ${value}}`, `priority: 1\r${key}: ${value}`, `priority: 1\n"${key}": ${value}`]
  card(B)
  for (const eol of ['\n', '\r\n']) {
    for (const line of [...spelled('my-field', 'x'), '"my\\x2Dfield": x', ...spelled('blocked-by', `[TRDD-${B}]`), ...spelled('depends-on', `[TRDD-${B}]`)]) {
      card(A, ['repo: a'])
      const before = read(A).split('\n').join(eol)
      fs.writeFileSync(fileOf(A), before)
      const at = before.split(eol).indexOf('repo: a') + 1
      const r = cli('edit', A, '--at-line', String(at), '--expect', 'repo: a', '--replace', line)
      assert.equal(r.status, 2, `${JSON.stringify([eol, line])}: ${r.out}`)
      assert.equal(read(A), before, JSON.stringify([eol, line]))
    }
  }
})

test('edit takes a field of the spec on a card with CR LF line ends, and repairs a card that already holds an unknown one', () => {
  for (const eol of ['\n', '\r\n']) {
    card(A, ['repo: a', '"my-field": x'])
    fs.writeFileSync(fileOf(A), read(A).split('\n').join(eol))
    const at = read(A).split(eol).indexOf('repo: a') + 1
    ok('edit', A, '--at-line', String(at), '--expect', 'repo: a', '--replace', 'repo: b')
    ok('edit', A, '--at-line', String(at + 1), '--expect', '"my-field": x', '--replace', 'priority: 2')
    assert.doesNotMatch(cli('lint', A).out, /FIELD-UNKNOWN/)
  }
})

test('the repair of a damaged header may not carry a hand-written dependency or an unknown field in with it', () => {
  card(B)
  const damaged = (...lines) => { card(A, [...lines, 'repo: "open']); return read(A).split('\n') }
  const repair = (lines, extra = [], repo = 'repo: a') => cli('edit', A, ...extra, '--at-line', String(lines.indexOf('repo: "open') + 1), '--expect', 'repo: "open', '--replace', repo)
  for (const line of [`blocked-by: [TRDD-${B}]`, `"blocked-by": [TRDD-${B}]`, `depends-on: [TRDD-${B}]`, 'my-field: x', '"my-field": x']) {
    const lines = damaged()
    const before = read(A)
    assert.equal(repair(lines, [], `repo: a\n${line}`).status, 2, line)
    assert.equal(read(A), before, line)
  }
  // Changing a value that can be read, in the same edit that repairs another line.
  const lines = damaged('blocked-by: []')
  const at = String(lines.indexOf('blocked-by: []') + 1)
  assert.equal(repair(lines, ['--at-line', at, '--expect', 'blocked-by: []', '--replace', `blocked-by: [TRDD-${B}]`]).status, 2)
  // The controls: the honest repair passes, and so does the repair of a dependency line that is broken itself.
  assert.equal(repair(damaged('depends-on: []', 'blocked-by: []')).status, 0)
  card(A, [`depends-on: [TRDD-${B}`, 'blocked-by: []'])
  const broken = read(A).split('\n').indexOf(`depends-on: [TRDD-${B}`) + 1
  ok('edit', A, '--at-line', String(broken), '--expect', `depends-on: [TRDD-${B}`, '--replace', `depends-on: [TRDD-${B}]`)
  assert.match(cli('lint', A).out, /BLOCKED-BY-STALE/)
})
