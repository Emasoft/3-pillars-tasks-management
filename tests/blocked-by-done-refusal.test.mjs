// TRDD-UALRVLPL (owner golden rule 83): a card parks in blocked only on a blocker that can still hold it. `set blocked-by`
// and `move <id> blocked` REFUSE a list holding a local ref that is already done (TERMINAL_DONE) or resolves to no card,
// the same per-ref judgement as lint's danglingBlocker / unknownBlocker, and leave the card byte-identical.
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

test('set blocked-by to an archived complete card is refused: exit non-zero, card byte-identical, column unchanged', () => {
  card(DONE, { column: 'complete', zone: 'archived' })
  card(CARD, { column: 'todo' })
  const before = read(CARD)
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DONE}]`])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stderr, new RegExp(`${DONE} is complete`))
  assert.equal(read(CARD), before, 'refused set left bytes behind')
  assert.equal(field(CARD, 'column'), 'todo')
})

test('set blocked-by to [open, done] is refused (lint flags the done ref per ref): byte-identical', () => {
  card(OPEN, { column: 'dev' })
  card(DONE, { column: 'complete', zone: 'archived' })
  card(CARD, { column: 'todo' })
  const before = read(CARD)
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${OPEN}, TRDD-${DONE}]`])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stderr, new RegExp(DONE))
  assert.equal(read(CARD), before, 'refused set left bytes behind')
})

test('set blocked-by to an id that matches no card is refused: byte-identical', () => {
  card(CARD, { column: 'todo' })
  const before = read(CARD)
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${GHOST}]`])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stderr, new RegExp(`${GHOST} resolves to no card`))
  assert.equal(read(CARD), before, 'refused set left bytes behind')
})

test('set blocked-by to an open card parks it in blocked and lint reports no blocker finding on it', () => {
  card(OPEN, { column: 'dev' })
  card(DONE, { column: 'complete', zone: 'archived' })
  card(CARD, { column: 'todo' })
  // CONTROL: a card hand-parked on the done card must be flagged by the SAME lint call, else "no finding on CARD" would be vacuous.
  const CTRL = 'GGGG0005'
  card(CTRL, { column: 'blocked', blockedBy: `[TRDD-${DONE}]` })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${OPEN}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  const lint = cli(['lint', '--rule', 'GRAPH-DANGLING-BLOCKER'])
  const out = lint.stdout + lint.stderr
  assert.ok(out.includes(CTRL), `control not flagged, the lint check proves nothing: ${out}`)
  assert.ok(!out.includes(CARD), `lint flags the card: ${out}`)
  const UNKC = 'HHHH0006' // control for the unknownBlocker half: parked by hand on an id that matches no card
  card(UNKC, { column: 'blocked', blockedBy: `[TRDD-${GHOST}]` })
  const unk = cli(['lint', '--rule', 'GRAPH-UNKNOWN-BLOCKER'])
  assert.ok((unk.stdout + unk.stderr).includes(UNKC), `unknown-blocker control not flagged: ${unk.stdout}${unk.stderr}`)
  assert.ok(!(unk.stdout + unk.stderr).includes(CARD), `lint flags the card: ${unk.stdout}${unk.stderr}`)
})
test('set blocked-by to a decision: ref only still parks the card in blocked', () => {
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', '[decision:owner-picks-the-name]'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
})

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
