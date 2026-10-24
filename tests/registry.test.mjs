// C2 (TRDD-3Z8RW9PB): the host corpus registry at <home>/.claude/3-pillars/corpora.json (plan DD12 / 3P-CPY-05).
// Runs the BUILT CLI (dist/trddgrep.mjs) under a Node 22-25 (better-sqlite3 ABI). No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'dist', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T

function card(id) {
  return [
    '---', `trdd-id: ${id}`, 'title: registry probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}
function corpus(name, id) {
  const designDir = path.join(T, name, 'design')
  fs.mkdirSync(path.join(designDir, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(designDir, 'tasks', `TRDD-20261023_130000+0200-${id}-probe.md`), card(id))
  return designDir
}
function cli(args) {
  return spawnSync(NODE, [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
}
const REG = () => path.join(T, '.claude', '3-pillars', 'corpora.json')
const readReg = () => JSON.parse(fs.readFileSync(REG(), 'utf8'))

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'registry-')))
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test('two corpora both appear after one read run each', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  assert.equal(cli(['--design-dir', a, 'board']).status, 0)
  assert.equal(cli(['--design-dir', b, 'board']).status, 0)
  const reg = readReg()
  assert.deepEqual(Object.keys(reg.corpora).sort(), [a, b].sort())
  assert.equal(reg.corpora[a].scope, 'project')
  assert.match(reg.corpora[a].firstSeen, /^\d{4}-\d\d-\d\dT/)
  assert.equal(reg.corpora[a].missing, undefined)
})

test('a removed corpus shows missing, still present, after a write verb', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const r = cli(['--design-dir', a, 'append', 'AAAA1111', 'Notes', 'a line', '--create'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const reg = readReg()
  assert.ok(reg.corpora[b], 'a vanished corpus is never dropped')
  assert.match(reg.corpora[b].missing, /^\d{4}-\d\d-\d\dT/)
  assert.equal(reg.corpora[a].missing, undefined)
})

test('a removed corpus shows missing, still present, after index-verify', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const r = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(readReg().corpora[b].missing, /^\d{4}-\d\d-\d\dT/)
})

test('index-verify --all finds the *_index_3ps.db of this corpus, of every registry corpus and of the USER corpus', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  const u = path.join(T, 'user', 'design')
  fs.mkdirSync(path.join(u, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(u, 'tasks', 'TRDD-20261023_130000+0200-UUUU0001-probe.md'), card('UUUU0001'))
  cli(['--design-dir', u, 'board'])
  fs.writeFileSync(path.join(a, 'notes.sqlite'), 'not an index')
  const r = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /3 index\(es\) under/)
  assert.match(r.stdout, /user_scope_index_3ps\.db: .*ok/)
  assert.equal(r.stdout.match(/project_scope_index_3ps\.db: .*ok/g)?.length, 2, r.stdout)
  assert.doesNotMatch(r.stdout, /notes\.sqlite/)
})
test('a read-only verb leaves the registry byte-identical, also after a registered corpus vanished', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  const before = fs.readFileSync(REG())
  const quiet = cli(['--design-dir', a, 'board'])
  assert.equal(quiet.status, 0)
  assert.deepEqual(fs.readFileSync(REG()), before)
  assert.doesNotMatch(quiet.stderr, /no longer exists/)
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const r = cli(['--design-dir', a, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(fs.readFileSync(REG()), before)
  assert.match(r.stderr, new RegExp(`registry corpus ${b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} no longer exists`))
})

test('env prints the registry line', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  cli(['--design-dir', a, 'index-verify'])
  const r = cli(['--design-dir', a, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, new RegExp(`^registry=${REG().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} 2 corpora \\(1 missing\\)$`, 'm'))
})

test('an unwritable registry dir is one stderr warning and the verb still succeeds', () => {
  const a = corpus('a', 'AAAA1111')
  fs.writeFileSync(path.join(T, '.claude'), 'not a directory')
  const r = cli(['--design-dir', a, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stderr, /corpus registry not updated/)
})
