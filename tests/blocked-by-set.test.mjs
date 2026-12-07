// TRDD-8SX41SOY (owner golden rule 83: a card waiting on others sits in blocked): `trddgrep set <id> blocked-by [...]`
// on an open card moves it to blocked in the same call, records pre-block-column, and a refused move leaves the file
// byte-identical. Before, set exited 0 and left the column alone; only lint (GRAPH-BLOCKED-NOT-BLOCKED) objected.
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
const DEP = 'DDDD0002'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'blocked-by-set-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo', blockedBy = '[]', extra = [] } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: blocked-by set probe', `column: ${column}`,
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

test('set blocked-by on a todo card moves it to blocked and records pre-block-column todo', () => {
  card(DEP, { column: 'dev' }) // TRDD-UALRVLPL: the blocker must resolve to an open card
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'pre-block-column'), 'todo')
  assert.equal(field(CARD, 'blocked-by'), `[TRDD-${DEP}]`)
  assert.match(r.stdout, /blocked/)
  const lint = cli(['lint', '--rule', 'GRAPH-BLOCKED-NOT-BLOCKED'])
  assert.ok(!(lint.stdout + lint.stderr).includes(CARD), `lint still flags the card: ${lint.stdout}${lint.stderr}`)
})

test('set blocked-by on an already blocked card keeps it blocked and keeps its restore point', () => {
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['pre-block-column: dev'] })
  const r = cli(['set', CARD, 'blocked-by', '[TRDD-EEEE0003]'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'pre-block-column'), 'dev')
  assert.equal(field(CARD, 'blocked-by'), '[TRDD-EEEE0003]')
})

test('set blocked-by to an empty list on an open card does not move it', () => {
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', '[]'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'todo')
})

test('a refused move rolls the field write back: the file is byte-identical and the exit is non-zero', () => {
  // A proposals/ card cannot be advanced (advanceColumn refuses any move from proposals/ but a re-propose), so the move
  // into blocked is REFUSED; the set must then undo its own field write instead of leaving blocked-by on a proposal.
  card(DEP, { column: 'dev' }) // TRDD-UALRVLPL: an OPEN blocker, so the refusal under test is the proposals/ one, not the new done-blocker gate
  const dir = path.join(DD, 'proposals')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261103_120000+0100-${CARD}-probe.md`)
  fs.writeFileSync(file, [
    '---', `trdd-id: ${CARD}`, 'title: blocked-by set probe', 'column: proposal',
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'task-type: feature', 'min-approval-requirement: none',
    'blocked-by: []', 'created-by: main', '---', '', `# TRDD-${CARD} probe`, '',
  ].join('\n'))
  const before = fs.readFileSync(file, 'utf8')
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stderr, /nothing was changed/)
  assert.equal(fs.readFileSync(file, 'utf8'), before, 'refused set left bytes behind')
})

test('the CLI says it moved the card, and a dev card keeps dev as its restore point', () => {
  card(DEP, { column: 'dev' }) // TRDD-UALRVLPL: the blocker must resolve to an open card
  card(CARD, { column: 'dev' })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stdout, /moved to blocked: column dev -> blocked/)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'pre-block-column'), 'dev')
})

test('a blocker that is already complete no longer parks the card (TRDD-UALRVLPL: lint would report danglingBlocker); refused, byte-identical', () => {
  card(DEP, { column: 'complete' })
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('a free-text scalar blocked-by is one unresolvable ref: refused, card byte-identical (TRDD-UALRVLPL, lint reports unknownBlocker for it)', () => {
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const r = cli(['set', CARD, 'blocked-by', 'waiting for X'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})
