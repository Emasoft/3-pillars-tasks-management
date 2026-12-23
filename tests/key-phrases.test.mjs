// TRDD-AU86L20O, spec 3P-FLD-300 (USER, 2026-12-23): a TRDD is found by its key phrases, each searched and stored as a whole.
// `frontend-testing` never finds `backend-testing`. Runs the BUILT CLI under a fake HOME and a mktemp corpus.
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
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'key-phrases-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261223_120000+0100-${id}-probe.md`)
function card(id, phrases, body = '') {
  fs.writeFileSync(fileOf(id), [
    '---', `trdd-id: ${id}`, 'title: phrase probe', 'column: todo', 'status: tasked', 'created: 2026-12-23T12:00:00+0100',
    'updated: 2026-12-23T12:00:00+0100', 'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature',
    'min-approval-requirement: none', ...(phrases ? [`key-phrases: [${phrases}]`] : []), '---', '', '# phrase probe', '', body, '',
  ].join('\n'))
}
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { status: r.status, stdout: r.stdout, out: `${r.stdout}${r.stderr}` }
}
const ids = (...args) => cli(...args, '--porcelain').stdout.split('\n').filter(Boolean).map((l) => l.split('\t')[1]).sort()

test('--key-phrase finds the TRDDs that hold exactly that phrase, from the index and from the files alike', () => {
  card(A, 'frontend-testing, database-security-audit')
  card(B, 'backend-testing, frontend-testing-tools')
  card(C, '', 'this body speaks of frontend-testing')
  for (const extra of [[], ['--no-index']]) {
    assert.deepEqual(ids('--key-phrase', 'frontend-testing', ...extra), [A])
    assert.deepEqual(ids('--key-phrase', 'database-security-audit,backend-testing', ...extra), [A, B])
    const none = cli('--key-phrase', 'testing', ...extra)
    assert.equal(none.status, 1, none.out)
    assert.match(none.out, /no TRDD has the key phrase testing/)
  }
})

test('the plain search still reads title, labels and body, and puts an exact key phrase first', () => {
  card(A, 'frontend-testing')
  card(C, '', 'frontend-testing, frontend-testing and frontend-testing again')
  const rows = cli('frontend-testing', '--porcelain').stdout.split('\n').filter(Boolean).map((l) => l.split('\t')[1])
  assert.deepEqual(rows, [A, C])
})

test('set and new write the list in one form and refuse what is no key phrase', () => {
  card(A)
  assert.equal(cli('set', A, 'key-phrases', 'frontend-testing,backend-security-audit,frontend-testing').status, 0)
  assert.match(fs.readFileSync(fileOf(A), 'utf8'), /^key-phrases: \[frontend-testing, backend-security-audit\]$/m)
  const before = fs.readFileSync(fileOf(A), 'utf8')
  for (const bad of ['Frontend-Testing', 'two words', 'frontend_testing', '-x', 'a.*b']) {
    const r = cli('set', A, 'key-phrases', `[${bad}]`)
    assert.equal(r.status, 2, r.out)
    assert.match(r.out, /key phrase/)
  }
  assert.equal(fs.readFileSync(fileOf(A), 'utf8'), before)
  const made = cli('new', '--title', 'x', '--task-type', 'feature', '--author', 'user', '--key-phrases', 'incident-response-testing')
  assert.equal(made.status, 0, made.out)
  assert.equal(ids('--key-phrase', 'incident-response-testing').length, 1)
  assert.equal(cli('new', '--title', 'y', '--task-type', 'feature', '--author', 'user', '--key-phrases', 'Bad One').status, 2)
})

test('lint names an entry that is no key phrase', () => {
  card(A, 'frontend-testing, Backend Testing')
  const r = cli('lint', A)
  assert.match(r.out, /KEY-PHRASE-MALFORMED[^]*Backend Testing/)
})

test('--key-phrase refuses a pattern, and a search word next to it', () => {
  card(A, 'frontend-testing')
  assert.equal(cli('--key-phrase', 'front.*').status, 2)
  assert.equal(cli('board', '--key-phrase', 'frontend-testing').status, 2)
})
