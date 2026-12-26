// TRDD-JFD6K4RP (owner golden rule 82, 2026-12-07: a card lists the TRDDs that must complete before it can be put in
// development): `trddgrep move` into dispatch, dev or any column after dev refuses — exit 2, card byte-identical — while a
// card in its npt: is not terminal-done; planning columns stay legal; lint's ORDER-NPT-VIOLATED starts at dispatch now.
// Before, move to dev succeeded with an open npt and lint only looked from testing on.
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
const PARENT = 'PPPP1111'
const OPEN = 'NNNN0001'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'npt-gate-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
const list = (v = []) => `[${v.join(', ')}]`
/** Write one card in tasks/. `release-via: publish` so a `complete` card stays in tasks/ (no zone move). */
function card(id, o = {}) {
  const { column = 'todo', npt = [], blockedBy = [] } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: npt gate probe', `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', `npt: ${list(npt)}`, 'eht: []',
    `blocked-by: ${list(blockedBy)}`, 'implementation-commits: []', 'created-by: main',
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
const column = (id) => fs.readFileSync(fileOf(id), 'utf8').match(/^column: (.*)$/m)[1]

for (const target of ['dispatch', 'dev', 'testing', 'ai_review', 'human_review']) {
  test(`move to ${target} refuses while an npt card is open, names it, and writes nothing`, () => {
    card(OPEN, { column: 'dev' })
    card(PARENT, { column: 'todo', npt: [OPEN] })
    const before = fs.readFileSync(fileOf(PARENT), 'utf8')
    const r = cli(['move', PARENT, target])
    assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(OPEN), `refusal does not name the open npt: ${r.stderr}`)
    assert.ok(r.stderr.includes('Finish them first'), `refusal does not say how to clear: ${r.stderr}`)
    assert.equal(fs.readFileSync(fileOf(PARENT), 'utf8'), before, 'a refused move wrote')
  })
}

test('move to dev passes once every npt card is terminal-done', () => {
  card(OPEN, { column: 'complete' })
  card('NNNN0002', { column: 'published' })
  card(PARENT, { column: 'dispatch', npt: [OPEN, 'NNNN0002'] })
  const r = cli(['move', PARENT, 'dev'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(column(PARENT), 'dev')
})

test('move to dev refuses naming only the open one when one npt is done and one is open', () => {
  card(OPEN, { column: 'complete' })
  card('NNNN0002', { column: 'plan' })
  card(PARENT, { column: 'todo', npt: [OPEN, 'NNNN0002'] })
  const r = cli(['move', PARENT, 'dev'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('NNNN0002'), r.stderr)
  assert.ok(!r.stderr.includes(OPEN), `the done npt is named as open: ${r.stderr}`)
})

test('move to dev passes when the npt ref resolves to no card, as lint counts only refs that resolve', () => {
  card(PARENT, { column: 'dispatch', npt: ['ZZZZ9999'] })
  const r = cli(['move', PARENT, 'dev'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

for (const target of ['backburner', 'design', 'todo', 'verify_assumptions', 'plan']) {
  test(`move to ${target} stays legal with an open npt card`, () => {
    card(OPEN, { column: 'dev' })
    // Back from plan, so that each target is one that the order of the columns allows.
    card(PARENT, { column: target === 'plan' ? 'verify_assumptions' : 'plan', npt: [OPEN] })
    const r = cli(['move', PARENT, target])
    assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
    assert.equal(column(PARENT), target)
  })
}

test('move to blocked stays legal with an open npt card', () => {
  card(OPEN, { column: 'dev' })
  card(PARENT, { column: 'todo', npt: [OPEN], blockedBy: [OPEN] })
  const r = cli(['move', PARENT, 'blocked'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(column(PARENT), 'blocked')
})

test('lint ORDER-NPT-VIOLATED flags a card in dev and in dispatch with an open npt, and not once the npt is done', () => {
  for (const col of ['dispatch', 'dev']) {
    card(OPEN, { column: 'plan' })
    card(PARENT, { column: col, npt: [OPEN] })
    const bad = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
    assert.equal(bad.status, 1, `${col}: lint did not report: ${bad.stdout}${bad.stderr}`)
    assert.ok((bad.stdout + bad.stderr).includes(PARENT), `${col}: finding does not name the card: ${bad.stdout}${bad.stderr}`)
    card(OPEN, { column: 'complete' })
    const ok = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
    assert.equal(ok.status, 0, `${col}: lint reported with the npt done: ${ok.stdout}${ok.stderr}`)
  }
})

test('lint does not flag a card in todo or plan with an open npt', () => {
  card(OPEN, { column: 'dev' })
  card(PARENT, { column: 'plan', npt: [OPEN] })
  const r = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

// TRDD-DHFJ9WSD, choice (b): ORDER-NPT-VIOLATED reads the column of an npt child, whatever its zone. An archived child that was
// cancelled (or left in dev) is still open for its parent; an archived complete child is closed.
test('lint ORDER-NPT-VIOLATED counts an archived cancelled npt child as open and an archived complete one as closed', () => {
  const archived = (col) => {
    fs.rmSync(path.join(DD, 'archived', path.basename(fileOf(OPEN))), { force: true })
    card(OPEN, { column: col })
    fs.renameSync(fileOf(OPEN), path.join(DD, 'archived', path.basename(fileOf(OPEN))))
  }
  archived('cancelled')
  card(PARENT, { column: 'dev', npt: [OPEN] })
  const bad = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(bad.status, 1, `an archived cancelled npt child was not counted open: ${bad.stdout}${bad.stderr}`)
  assert.ok((bad.stdout + bad.stderr).includes(PARENT), `finding does not name the parent: ${bad.stdout}${bad.stderr}`)
  archived('complete')
  const ok = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(ok.status, 0, `an archived complete npt child was counted open: ${ok.stdout}${ok.stderr}`)
})

// TRDD-KTCVXKEP (3P-FLD-206, 3P-FLD-207): an npt TRDD must be completed, and a superseded one never was.
test('a superseded npt TRDD is not completed: move to dev refuses and names it, and lint flags the TRDD in dev', () => {
  card(OPEN, { column: 'superseded' })
  card(PARENT, { column: 'dispatch', npt: [OPEN] })
  const before = fs.readFileSync(fileOf(PARENT), 'utf8')
  const r = cli(['move', PARENT, 'dev'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes(`${OPEN} are not complete yet`), r.stderr)
  assert.equal(fs.readFileSync(fileOf(PARENT), 'utf8'), before, 'a refused move wrote')
  card(PARENT, { column: 'dev', npt: [OPEN] })
  const lint = cli(['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(lint.status, 1, `${lint.stdout}${lint.stderr}`)
})

// A LOCAL card may cite a PROJECT card in npt (TRDD-SEDTR2J8). The write gate resolves through findTrddAcrossRoots and lint
// through refCard, so both must treat an open PROJECT npt as open and a done one as done.
function localProject() {
  const proj = path.join(T, 'xproj')
  const pdd = path.join(proj, 'design')
  const ldd = path.join(proj, '.claude', 'local', 'design')
  for (const dd of [pdd, ldd]) for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(dd, z), { recursive: true })
  assert.equal(spawnSync('git', ['init', '-q', proj], { encoding: 'utf8' }).status, 0, 'git init')
  const write = (dd, zone, id, col, npt = []) => fs.writeFileSync(
    path.join(dd, zone, `TRDD-20261103_120000+0100-${id}-probe.md`),
    ['---', `trdd-id: ${id}`, 'title: npt gate probe', `column: ${col}`, 'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
      'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none', 'release-via: none', 'parent-trdd: null',
      `npt: ${list(npt)}`, 'eht: []', 'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', ''].join('\n'))
  const run = (dd, args) => {
    const r = spawnSync(NODE, [DIST, '--design-dir', dd, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
    return { status: r.status, out: r.stdout + r.stderr }
  }
  return { pdd, ldd, write, run }
}

test('a LOCAL card with an OPEN PROJECT npt: move to dev refuses naming it, and lint flags the same card in dev', () => {
  const { pdd, ldd, write, run } = localProject()
  write(pdd, 'tasks', OPEN, 'dev')
  write(ldd, 'tasks', PARENT, 'todo', [OPEN])
  const r = run(ldd, ['move', PARENT, 'dev'])
  assert.equal(r.status, 2, r.out)
  assert.ok(r.out.includes(OPEN), r.out)
  write(ldd, 'tasks', PARENT, 'dev', [OPEN])
  const lint = run(ldd, ['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(lint.status, 1, lint.out)
})

test('a LOCAL card with a DONE PROJECT npt: move to dev passes, and lint is silent', () => {
  const { pdd, ldd, write, run } = localProject()
  write(pdd, 'archived', OPEN, 'complete')
  write(ldd, 'tasks', PARENT, 'dispatch', [OPEN])
  const r = run(ldd, ['move', PARENT, 'dev'])
  assert.equal(r.status, 0, r.out)
  const lint = run(ldd, ['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.equal(lint.status, 0, lint.out)
})
