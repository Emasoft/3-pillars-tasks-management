// TRDD-X07RDUFF (USER, 2026-11-18: "All handoffs must go there."): design/handoffs/ is the one home of session handoffs.
// WHY this test: the rule says that in a PROJECT design root the board, a search, lint, validate and show never read a file there as a TRDD; only the real tool can prove it, on the
// walk path (--no-index) and on the index path, and for a file that is even named and shaped like a TRDD.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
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
const FAKE_ID = 'ZZZZ9999'
// A word that occurs ONLY in the two handoff files, for the pattern search of the 4th test.
const ONLY_IN_HANDOFFS = 'xyzzyhandoffword'
let T

function tasksCard(designDir, id) {
  const dir = path.join(designDir, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, `TRDD-20261118_110000+0100-${id}-probe.md`), [
    '---', `trdd-id: ${id}`, 'title: handoffs folder probe', 'column: backburner',
    'created: 2026-11-18T11:00:00+0100', 'updated: 2026-11-18T11:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n'))
}
function addHandoffs(designDir) {
  const dir = path.join(designDir, 'handoffs')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, '20261118_110500+0100-session-handoff.md'),
    `# Handoff\n\nIn work: TRDD-AAAA1111 (read its STATE block). ${ONLY_IN_HANDOFFS}\n`)
  fs.writeFileSync(path.join(dir, `TRDD-20261118_110000+0100-${FAKE_ID}-fake.md`), [
    '---', `trdd-id: ${FAKE_ID}`, 'title: fake card in the handoffs folder', 'column: dev',
    'created: 2026-11-18T11:00:00+0100', 'updated: 2026-11-18T11:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'created-by: main', '---', '', `# TRDD-${FAKE_ID} fake ${ONLY_IN_HANDOFFS}`, '',
  ].join('\n'))
  // WHY these two checks: every comparison below compares two corpora that differ only by these files,
  // so a silent write failure would leave both sides equal and the test green while proving nothing.
  assert.ok(fs.existsSync(path.join(dir, '20261118_110500+0100-session-handoff.md')), 'addHandoffs wrote the handoff note')
  assert.ok(fs.existsSync(path.join(dir, `TRDD-20261118_110000+0100-${FAKE_ID}-fake.md`)), 'addHandoffs wrote the TRDD-shaped file')
}
function cli(args, designDir) {
  const env = { ...process.env, HOME: T, NO_COLOR: '1', PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design') }
  delete env.CLAUDE_PROJECT_DIR
  return spawnSync(NODE, [DIST, '--design-dir', designDir, ...args], { encoding: 'utf8', env })
}
// The three read verbs the order names: board (porcelain, unlimited), lint, validate. Output and exit code of each.
const snapshot = (designDir, extra) => ['board --porcelain --limit 0', 'lint', 'validate'].map((verb) => {
  const r = cli([...extra, ...verb.split(' ')], designDir)
  return { verb, status: r.status, stdout: r.stdout, stderr: r.stderr }
})
function sameWithAndWithoutHandoffs(extra) {
  const dd = path.join(T, 'proj', 'design')
  tasksCard(dd, 'AAAA1111')
  const before = snapshot(dd, extra)
  // WHY these three asserts: a deepEqual of two empty or failing answers would pass for nothing, so the first answer must hold
  // the TRDD of tasks/ and the one lint/validate finding that the card (it has no status:) really produces.
  assert.match(before[0].stdout, /AAAA1111/, 'precondition: the board lists the TRDD of tasks/')
  assert.match(before[1].stdout, /1 scanned/, 'precondition: lint scanned the TRDD of tasks/')
  assert.match(before[2].stdout, /STATUS-MISSING\tAAAA1111\t/, 'precondition: validate reports the finding of the TRDD of tasks/')
  assert.deepEqual(before.map((s) => s.status), [0, 0, 0])
  addHandoffs(dd)
  const after = snapshot(dd, extra)
  assert.deepEqual(after, before)
  // WHY the whole fixture content and not just the id: FAKE_ID alone would also be absent if the file
  // were written with a different id, or not written at all, so it cannot tell a scanned handoffs file
  // from a missing one. Asserting that no handoff content reached the board closes that gap.
  assert.doesNotMatch(after[0].stdout, new RegExp(FAKE_ID))
  assert.doesNotMatch(after[0].stdout, new RegExp(ONLY_IN_HANDOFFS))
  // WHY a second pair of corpora: above, the index (when used) was built BEFORE the handoff files existed. Here one corpus has the
  // files from its first read, so the first index build itself is what is compared with a control corpus that has none.
  const norm = (snap, label) => snap.map((s) => ({ ...s, stdout: s.stdout.replaceAll(label, 'CORPUS'), stderr: s.stderr.replaceAll(label, 'CORPUS') }))
  const plain = path.join(T, 'corpus-without', 'design')
  const withFiles = path.join(T, 'corpus-with', 'design')
  tasksCard(plain, 'AAAA1111')
  tasksCard(withFiles, 'AAAA1111')
  addHandoffs(withFiles)
  assert.deepEqual(norm(snapshot(withFiles, extra), 'corpus-with'), norm(snapshot(plain, extra), 'corpus-without'))
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'handoffs-folder-'))
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('walk path (--no-index): files in design/handoffs/ change neither the board nor lint nor validate', () => {
  sameWithAndWithoutHandoffs(['--no-index'])
})

test('index path: files in design/handoffs/ change neither the board nor lint nor validate', () => {
  sameWithAndWithoutHandoffs([])
})

test('show finds no TRDD for the id of a TRDD-shaped file in design/handoffs/', () => {
  const dd = path.join(T, 'proj', 'design')
  tasksCard(dd, 'AAAA1111')
  addHandoffs(dd)
  const r = cli(['show', FAKE_ID], dd)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout + r.stderr, /no TRDD with id 'ZZZZ9999' in either root/)
})


test('a pattern search and next answer the same with and without the files of design/handoffs/', () => {
  const dd = path.join(T, 'proj', 'design')
  tasksCard(dd, 'AAAA1111')
  const ask = () => [[ONLY_IN_HANDOFFS], ['next']].map((verb) => {
    const r = cli(verb, dd)
    return { verb, status: r.status, stdout: r.stdout, stderr: r.stderr }
  })
  const before = ask()
  addHandoffs(dd)
  const after = ask()
  assert.deepEqual(after, before)
  assert.doesNotMatch(after[0].stdout + after[1].stdout, new RegExp(FAKE_ID))
})
