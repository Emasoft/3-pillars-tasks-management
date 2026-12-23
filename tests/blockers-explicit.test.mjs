// TRDD-8S2Q4MOA: a blocker is a named card or project that must be completed first; no command and no search pattern takes part.
// USER, 2026-12-23: "TRDDs must be deterministic! ... No arbitrary pattern." No verb writes the old fields blocker-probe,
// blocker-holds-if and blocker-probe-canary, lint reports them as retired, fix removes them, and they change nothing.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a scratch corpus. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const CARD = 'CCCC0001'
const DEP = 'DDDD0002'
const DEP2 = 'EEEE0003'
// The pattern matches any text: were it read, it would hold or release every card.
const OLD = ['blocker-probe: trddgrep show NOSUCH01', 'blocker-holds-if: match:.*', 'blocker-probe-canary: match:x']
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'blocker-auto-probe-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo', blockedBy = '[]', extra = [], title = 'blocker auto probe' } = o
  const lines = [
    '---', `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', 'npt: []', 'eht: []',
    `blocked-by: ${blockedBy}`, ...extra, 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '',
  ]
  fs.writeFileSync(fileOf(id), lines.join('\n'))
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const field = (id, name) => (fs.readFileSync(fileOf(id), 'utf8').match(new RegExp(`^${name}: (.*)$`, 'm')) ?? [])[1]
const text = (id) => fs.readFileSync(fileOf(id), 'utf8')
const codes = (...args) => cli(['lint', ...args, '--porcelain']).stdout.split('\n').filter(Boolean).map((row) => row.split('\t').slice(0, 3).join(' '))

test('a card parked on one card, on several, on an issue or on a decision gets no such field, and lint has no error about it', () => {
  card(DEP, { column: 'dev' })
  card(DEP2, { column: 'dev' })
  for (const refs of [`TRDD-${DEP}`, `TRDD-${DEP}, TRDD-${DEP2}`, 'gh:Emasoft/some-repo#12', 'decision:user']) {
    card(CARD, { column: 'todo' })
    const r = cli(['set', CARD, 'blocked-by', `[${refs}]`])
    assert.equal(r.status, 0, `${refs}: ${r.stdout}${r.stderr}`)
    assert.equal(field(CARD, 'column'), 'blocked', refs)
    assert.equal(field(CARD, 'pre-block-column'), 'todo', refs)
    assert.doesNotMatch(text(CARD), /^blocker-/m, refs)
    assert.deepEqual(codes(CARD).filter((row) => row.startsWith('ERROR')), [], refs)
  }
})

test('move into blocked, and a new blocked-by on a blocked card, write none either', () => {
  card(DEP, { column: 'dev' })
  card(DEP2, { column: 'dev' })
  card(CARD, { column: 'todo', blockedBy: `[TRDD-${DEP}]` })
  assert.equal(cli(['move', CARD, 'blocked']).status, 0)
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, TRDD-${DEP2}]`]).status, 0)
  assert.doesNotMatch(text(CARD), /^blocker-/m)
})

test('a card with an old pattern is held and released by its blocked-by alone', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['pre-block-column: todo', ...OLD] })
  assert.ok(!codes(CARD).some((row) => row.includes('BLOCKER-RELEASED')), 'open blocker: held')
  assert.notEqual(cli(['move', CARD, 'todo']).status, 0, 'the move is refused while the named card is open')
  fs.writeFileSync(fileOf(DEP), text(DEP).replace(/^column: dev$/m, 'column: complete'))
  assert.ok(codes(CARD).some((row) => row === `ERROR BLOCKER-RELEASED ${CARD}`), 'completed blocker: over')
  assert.equal(cli(['move', CARD, 'todo']).status, 0)
})

test('lint warns about the retired fields on an open card, and fix removes them and nothing else', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['status: tasked', 'pre-block-column: todo', ...OLD] })
  assert.deepEqual(codes(CARD, '--rule', 'BLOCKER-FIELD-RETIRED'), [`WARN BLOCKER-FIELD-RETIRED ${CARD}`])
  const before = text(CARD)
  assert.equal(cli(['fix', CARD]).status, 0)
  assert.equal(text(CARD), before.replace(OLD.join('\n') + '\n', ''))
  assert.deepEqual(codes(CARD, '--rule', 'BLOCKER-FIELD-RETIRED'), [])
})

test('a finished card keeps its old fields and is not reported: it is history', () => {
  card(CARD, { column: 'complete', extra: ['status: tasked', ...OLD] })
  assert.deepEqual(codes(CARD, '--rule', 'BLOCKER-FIELD-RETIRED'), [])
  const before = text(CARD)
  cli(['fix', CARD])
  assert.equal(text(CARD), before)
})
