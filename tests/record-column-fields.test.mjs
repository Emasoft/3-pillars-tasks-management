// TRDD-DOS2IZ6H: `pre-block-column` and `pre-fail-column` are record-only fields. A generic `set` or `edit` that changes
// either one is refused, because a rewritten record lets a card skip columns. The move verb still writes them, and
// `set blocked-by` keeps working because it writes pre-block-column through that move, after the generic gate has run.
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
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'record-column-fields-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo', blockedBy = '[]', extra = [] } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: record column fields probe', `column: ${column}`,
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
const REFUSAL = /pre-block-column: is written only by the move verb, never by a generic field write/

test('set pre-block-column is refused and the card is byte-identical', () => {
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const r = cli(['set', CARD, 'pre-block-column', 'dev'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, REFUSAL)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('set pre-fail-column is refused and the card is byte-identical', () => {
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const r = cli(['set', CARD, 'pre-fail-column', 'dev'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /pre-fail-column: is written only by the move verb, never by a generic field write/)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('edit that changes an existing pre-block-column line is refused and the card is byte-identical', () => {
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['pre-block-column: dev'] })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const r = cli(['edit', CARD, '--at-line', '16', '--expect', 'pre-block-column: dev', '--replace', 'pre-block-column: todo'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, REFUSAL)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('set blocked-by on a todo card still moves it to blocked and writes pre-block-column todo', () => {
  card(DEP, { column: 'dev' }) // the blocker must resolve to an open card
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'pre-block-column'), 'todo')
})

// A header that never closes parses to nothing, so the gate compares it against {}: a restore point written back through it is refused.
// The second `column:` line gets past the one-column guard, which refuses an unclosed header with one column line before the record-only gate runs.
function brokenHeader() {
  return [
    '---', `trdd-id: ${CARD}`, 'title: record column fields probe', 'column: blocked',
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', 'npt: []', 'eht: []',
    `blocked-by: [TRDD-${DEP}]`, 'column: blocked', 'pre-block-column: dev', 'zz-after: keep',
    '', `# TRDD-${CARD} probe`, '', '## Done when', '- [x] item 1', '',
  ].join('\n')
}

test('a repair that closes a header which never closed is refused, so it cannot write back the restore point', () => {
  card(DEP, { column: 'dev' })
  fs.writeFileSync(fileOf(CARD), brokenHeader())
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const at = before.split('\n').indexOf('zz-after: keep') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'zz-after: keep', '--replace', '---', '--no-bump'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, REFUSAL)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('one edit that closes an unclosed header and changes its restore point to another column is refused, file byte-identical', () => {
  card(DEP, { column: 'dev' })
  fs.writeFileSync(fileOf(CARD), brokenHeader().replace('pre-block-column: dev', 'pre-block-column: todo'))
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const at = before.split('\n').indexOf('pre-block-column: todo') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'pre-block-column: todo', '--replace', 'pre-block-column: dev\n---', '--no-bump'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, REFUSAL)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('a newline inside one replacement cannot inject a record-only field into a closed, valid card', () => {
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const at = before.split('\n').indexOf('npt: []') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'npt: []', '--replace', 'npt: []\npre-block-column: todo', '--no-bump'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, REFUSAL)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('an edit that changes an existing pre-fail-column line is refused and the card is byte-identical', () => {
  card(CARD, { column: 'todo', extra: ['pre-fail-column: dev'] })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const at = before.split('\n').indexOf('pre-fail-column: dev') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'pre-fail-column: dev', '--replace', 'pre-fail-column: todo', '--no-bump'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /pre-fail-column: is written only by the move verb/)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('a newline inside one replacement cannot inject a second column line into a closed, valid card', () => {
  card(CARD, { column: 'todo' })
  const before = fs.readFileSync(fileOf(CARD), 'utf8')
  const at = before.split('\n').indexOf('npt: []') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'npt: []', '--replace', 'npt: []\ncolumn: dev', '--no-bump'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /refusing to set `column:` directly/)
  assert.equal(fs.readFileSync(fileOf(CARD), 'utf8'), before)
})

test('lint never offers an exception column as a restore point', () => {
  card(DEP, { column: 'complete' })
  card(CARD, { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['pre-block-column: superseded'] })
  const out = cli(['lint']).stdout
  assert.doesNotMatch(out, /Restore to `superseded`/)
  assert.match(out, /no restore point recorded/)
  assert.match(out, /BLOCKED-NO-RESTORE-POINT/)
})
