// TRDD-UALRVLPL (owner golden rule 83), for a header older than `depends-on`: `move <id> blocked` REFUSES a hand-written blocked-by
// holding a ref that is already done or resolves to no card, the same judgement as lint's danglingBlocker and unknownBlocker, and
// leaves the card byte-identical. A header with `depends-on` is tested in depends-on.test.mjs.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly, never skip.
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
const OPEN = 'DDDD0002'
const DONE = 'EEEE0003'
const GHOST = 'FFFF0004'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'blocked-by-done-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id, zone = 'tasks') => path.join(DD, zone, `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo', blockedBy = '[]', zone = 'tasks' } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: blocked-by done probe', `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', 'npt: []', 'eht: []',
    `blocked-by: ${blockedBy}`, 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '',
  ]
  fs.writeFileSync(fileOf(id, zone), lines.join('\n'))
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const field = (id, name) => (fs.readFileSync(fileOf(id), 'utf8').match(new RegExp(`^${name}: (.*)$`, 'm')) ?? [])[1]
const read = (id) => fs.readFileSync(fileOf(id), 'utf8')

test('lint flags a card parked by hand on a done card, and one parked on an id that matches no card', () => {
  card(DONE, { column: 'complete', zone: 'archived' })
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DONE}]` })
  card(OPEN, { column: 'blocked', blockedBy: `[TRDD-${GHOST}]` })
  const of = (rule) => { const r = cli(['lint', '--rule', rule]); return r.stdout + r.stderr }
  assert.ok(of('GRAPH-DANGLING-BLOCKER').includes(CARD))
  assert.ok(of('GRAPH-UNKNOWN-BLOCKER').includes(OPEN))
})

// TRDD-KTCVXKEP, TRDD-SYYDLBGN (3P-FLD-202, 3P-FLD-206): a superseded or cancelled TRDD was never completed, so it still holds.
// The graph called a superseded blocker stale while move kept the TRDD parked on it.
for (const col of ['superseded', 'cancelled']) {
  test(`a ${col} blocker still holds: entering blocked is allowed, leaving is refused, lint calls it neither stale nor released`, () => {
    card(DONE, { column: col, zone: 'archived' })
    card(CARD, { column: 'todo', blockedBy: `[TRDD-${DONE}]` })
    const enter = cli(['move', CARD, 'blocked'])
    assert.equal(enter.status, 0, `${enter.stdout}${enter.stderr}`)
    const before = read(CARD)
    const leave = cli(['move', CARD, 'todo'])
    assert.equal(leave.status, 2, `${leave.stdout}${leave.stderr}`)
    assert.ok(leave.stderr.includes(`still open or unresolvable: ${DONE}`), leave.stderr)
    assert.equal(read(CARD), before, 'refused move left bytes behind')
    const lint = cli(['lint', '--rule', 'GRAPH-DANGLING-BLOCKER,BLOCKER-RELEASED'])
    assert.equal(lint.status, 0, `${lint.stdout}${lint.stderr}`)
  })
}
test('move <id> blocked on a card whose blocked-by names only a done card is refused', () => {
  card(DONE, { column: 'complete', zone: 'archived' })
  card(CARD, { column: 'todo', blockedBy: `[TRDD-${DONE}]` })
  const before = read(CARD)
  const r = cli(['move', CARD, 'blocked'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stderr + r.stdout, new RegExp(`${DONE} is complete`))
  assert.equal(read(CARD), before, 'refused move left bytes behind')
  assert.equal(field(CARD, 'column'), 'todo')
})
