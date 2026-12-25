// TRDD-QZCMPB3C: a card that leaves `blocked` through --clear-blocker loses its `pre-block-column:` line entirely,
// and no frontmatter line of the card ends in whitespace. Before the fix the store wrote `pre-block-column: ` (an
// empty value with a trailing space). Covers the in-place move, the archiving move, and the archive verb.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a temp corpus. No Node 22-26 => FAIL loudly, never skip.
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
const SUCCESSOR = 'QZSUCC01'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'qzcmpb3c-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['proposals', 'tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  // The successor is open (in tasks/, todo), so leaving `blocked` needs --clear-blocker.
  writeCard(SUCCESSOR, 'tasks', 'todo', '[]', null)
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

/** One card in a zone and column; `preBlock` (when given) writes the restore-point line. */
function writeCard(id, zone, column, blockedBy, preBlock) {
  const lines = [
    '---', `trdd-id: ${id}`, 'title: clear blocker probe', `column: ${column}`,
    'created: 2026-11-20T10:00:00+0100', 'updated: 2026-11-20T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: bugfix', 'min-approval-requirement: none',
    'release-via: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'implementation-commits: []', 'created-by: main', `blocked-by: ${blockedBy}`,
  ]
  if (preBlock !== null) lines.push(`pre-block-column: ${preBlock}`)
  lines.push('---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '')
  fs.writeFileSync(path.join(DD, zone, `TRDD-20261120_100000+0100-${id}-probe.md`), lines.join('\n'))
}

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

/** Where the card with this id sits now: its zone folder and file. */
function locate(id) {
  for (const zone of ['proposals', 'tasks', 'archived']) {
    const hit = fs.readdirSync(path.join(DD, zone)).find((f) => f.includes(`-${id}-`))
    if (hit) return { zone, file: path.join(DD, zone, hit) }
  }
  return null
}

/** The lines between the card's first two `---` fences. */
function frontmatter(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n')
  return lines.slice(0, lines.indexOf('---', 1))
}

/** After a clear: no restore-point line at all, and no frontmatter line ends in whitespace. */
function assertCleared(file, label) {
  const fm = frontmatter(file)
  assert.deepEqual(fm.filter((l) => l.startsWith('pre-block-column')), [], `${label}: pre-block-column still present`)
  assert.deepEqual(fm.filter((l) => /\s$/.test(l)), [], `${label}: frontmatter line(s) end in whitespace`)
}

test('move --clear-blocker out of blocked (in place) removes pre-block-column and leaves no trailing whitespace', () => {
  const id = 'QZMOVE01'
  writeCard(id, 'tasks', 'blocked', `[${SUCCESSOR}]`, 'dev')
  const r = cli(['move', id, 'todo', '--clear-blocker', '--reason', 'probe'])
  assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
  const found = locate(id)
  assert.equal(found?.zone, 'tasks', `${id}: card not in tasks/`)
  assertCleared(found.file, id)
})

test('move --clear-blocker to an archiving column removes pre-block-column and leaves no trailing whitespace', () => {
  const id = 'QZARCH01'
  writeCard(id, 'tasks', 'blocked', `[${SUCCESSOR}]`, 'dev')
  const r = cli(['move', id, 'cancelled', '--approver', 'user', '--clear-blocker', '--reason', 'probe'])
  assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
  const found = locate(id)
  assert.equal(found?.zone, 'archived', `${id}: card not in archived/`)
  assertCleared(found.file, id)
})

test('archive --as cancelled --clear-blocker removes pre-block-column and leaves no trailing whitespace', () => {
  const id = 'QZARCV01'
  writeCard(id, 'tasks', 'blocked', `[${SUCCESSOR}]`, 'dev')
  const r = cli(['archive', id, '--as', 'cancelled', '--approver', 'user', '--clear-blocker', '--reason', 'probe'])
  assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
  const found = locate(id)
  assert.equal(found?.zone, 'archived', `${id}: card not in archived/`)
  assertCleared(found.file, id)
})

/** The frontmatter as a map from key to its full line (the key is the text before the first colon). */
function frontmatterMap(file) {
  return new Map(frontmatter(file).filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')), l]))
}

// A card that never had a restore point: the clear must add nothing and must not write the field, and must change only
// the fields the move owns (column, updated, blocked-by, and the status the move adds to a card that has none).
test('move --clear-blocker of a blocked card with no pre-block-column changes only the fields the move owns', () => {
  const id = 'QZNOPBC1'
  writeCard(id, 'tasks', 'blocked', `[${SUCCESSOR}]`, null)
  const before = frontmatterMap(locate(id).file)
  const r = cli(['move', id, 'backburner', '--clear-blocker', '--reason', 'probe'])
  assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
  const found = locate(id)
  assert.equal(found?.zone, 'tasks', `${id}: card not in tasks/`)
  const after = frontmatterMap(found.file)
  assert.equal(after.has('pre-block-column'), false, `${id}: pre-block-column appeared on a card that never had it`)
  const changed = [...new Set([...before.keys(), ...after.keys()])].filter((k) => before.get(k) !== after.get(k)).sort()
  assert.deepEqual(changed, ['blocked-by', 'column', 'status', 'updated'], `${id}: unexpected fields changed`)
  assertCleared(found.file, id)
})

// Every blocker already terminal: the clear needs no --clear-blocker override and the log names the terminal path.
test('move out of blocked with every blocker terminal needs no --clear-blocker and logs all blockers terminal', () => {
  const id = 'QZTERM01'
  writeCard('QZDONE01', 'archived', 'complete', '[]', null)
  writeCard(id, 'tasks', 'blocked', '[QZDONE01]', 'dev')
  const r = cli(['move', id, 'todo', '--reason', 'probe'])
  assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
  const found = locate(id)
  assert.equal(found?.zone, 'tasks', `${id}: card not in tasks/`)
  assert.match(fs.readFileSync(found.file, 'utf8'), /Cleared blocked-by \(all blockers terminal\)/, `${id}: log does not name the terminal path`)
  assertCleared(found.file, id)
})
