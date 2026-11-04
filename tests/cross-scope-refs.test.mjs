// TRDD-PFLTAJEM: the TRDD rule lets a LOCAL card (<project>/.claude/local/design) cite a PROJECT card (<project>/design) in
// npt/eht, and forbids the reverse. lint (checkTrddInvariants) and the move completion gate (completionGateRefusal) both
// resolve npt/eht through ONE resolver, flockChildLookup: the card's own root first, then — for a LOCAL root with a
// derivable PROJECT sibling only — that sibling, lookup-only. Before, a LOCAL card naming a done PROJECT card read as
// GRAPH-CHILD-MISSING and its move to complete was refused. Runs the BUILT CLI (dist/trddgrep.mjs) under a fake HOME in a
// temp git repo holding both roots. No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const PARENT = 'PPPP1111'
const CHILD = 'CCCC2222'
let T, PDD, LDD

const zones = (dd) => { for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(dd, z), { recursive: true }) }
beforeEach(() => {
  assert.ok(NODE, 'no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'xscope-'))
  const proj = path.join(T, 'proj')
  PDD = path.join(proj, 'design')
  LDD = path.join(proj, '.claude', 'local', 'design')
  zones(PDD)
  zones(LDD)
  const g = spawnSync('git', ['init', '-q', proj], { encoding: 'utf8' })
  assert.equal(g.status, 0, `git init: ${g.stderr}`)
})
// WHY the guard: when beforeEach fails (no Node 22-25) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (dd, id, zone = 'tasks') => path.join(dd, zone, `TRDD-20261104_120000+0100-${id}-probe.md`)
const list = (v = []) => `[${v.join(', ')}]`
/** Write one card into root `dd`. */
function card(dd, id, o = {}) {
  const { column = 'dev', zone = 'tasks', via = 'none', npt = [], eht = [] } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: cross scope probe', `column: ${column}`,
    'created: 2026-11-04T12:00:00+0100', 'updated: 2026-11-04T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    `release-via: ${via}`, 'parent-trdd: null', `npt: ${list(npt)}`, `eht: ${list(eht)}`,
    'blocked-by: []', 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '',
  ]
  fs.writeFileSync(fileOf(dd, id, zone), lines.join('\n'))
}
function cli(dd, args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', dd, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr), out: strip(r.stdout) + strip(r.stderr) }
}
const GRAPH = ['--rule', 'GRAPH-FALSE-COMPLETE,GRAPH-CHILD-MISSING']
/** lint's view: the parent already claims `complete` (release-via publish keeps it in tasks/). */
function lintAsComplete(dd, ref) {
  card(dd, PARENT, { via: 'publish', column: 'complete', eht: [ref] })
  return cli(dd, ['lint', ...GRAPH])
}
/** move's view: the same parent, one step earlier, then `move complete`; returns the result and the before-bytes. */
function moveToComplete(dd, ref) {
  card(dd, PARENT, { via: 'publish', column: 'human_review', eht: [ref] })
  const before = fs.readFileSync(fileOf(dd, PARENT), 'utf8')
  return { r: cli(dd, ['move', PARENT, 'complete']), before }
}
function assertRefused({ r, before }, dd, words, label) {
  assert.equal(r.status, 2, `${label}: ${r.out}`)
  for (const w of words) assert.ok(r.stderr.includes(w), `${label}: stderr lacks ${JSON.stringify(w)}: ${r.stderr}`)
  assert.equal(fs.readFileSync(fileOf(dd, PARENT), 'utf8'), before, `${label}: a refused move wrote`)
}

test('(a) a LOCAL card citing a completed PROJECT card: no childMissing in lint, and move complete exits 0', () => {
  card(PDD, CHILD, { column: 'complete', zone: 'archived' })
  const lint = lintAsComplete(LDD, CHILD)
  assert.equal(lint.status, 0, `lint reported the resolvable PROJECT child: ${lint.out}`)
  assert.ok(!lint.out.includes('does not exist'), lint.out)
  const { r } = moveToComplete(LDD, CHILD)
  assert.equal(r.status, 0, `move refused a completion over a done PROJECT child: ${r.out}`)
})

test('(b) a LOCAL card citing an OPEN PROJECT card: lint reports falseComplete, and move complete is refused naming it', () => {
  card(PDD, CHILD, { column: 'dev' })
  const lint = lintAsComplete(LDD, CHILD)
  assert.equal(lint.status, 1, `lint missed the open PROJECT child: ${lint.out}`)
  assert.ok(lint.out.includes(`open children: ${CHILD}`), lint.out)
  assertRefused(moveToComplete(LDD, CHILD), LDD, ['open npt/eht children', CHILD], 'open PROJECT child')
})

test('(c) a PROJECT card citing a LOCAL id: still childMissing, and its move complete is refused', () => {
  card(LDD, CHILD, { column: 'complete', zone: 'archived' })
  const lint = lintAsComplete(PDD, CHILD)
  assert.equal(lint.status, 1, `PROJECT lint resolved a LOCAL card: ${lint.out}`)
  assert.ok(lint.out.includes(`eht names ${CHILD}, which does not exist`), lint.out)
  assertRefused(moveToComplete(PDD, CHILD), PDD, ['resolve to no card', CHILD], 'PROJECT -> LOCAL ref')
})

test('(d) lint over the LOCAL root scans only the LOCAL cards and reports nothing on a PROJECT card', () => {
  // The PROJECT child carries its own defect (a dangling eht); a LOCAL lint must neither count it nor report it.
  card(PDD, CHILD, { column: 'complete', zone: 'archived', eht: ['ZZZZ9999'] })
  card(PDD, 'QQQQ3333', { column: 'dev' })
  card(LDD, 'LLLL4444', { column: 'dev' })
  const lint = lintAsComplete(LDD, CHILD)
  assert.equal(lint.status, 0, `LOCAL lint reported a finding: ${lint.out}`)
  assert.ok(lint.out.includes('✓ 2 TRDDs'), `scanned count is not the 2 LOCAL cards: ${lint.out}`)
  assert.ok(!lint.out.includes('ZZZZ9999') && !lint.out.includes('QQQQ3333'), `a PROJECT card leaked into the LOCAL lint: ${lint.out}`)
})

test('an id present in BOTH roots resolves to the LOCAL card: an open LOCAL card wins over a done PROJECT one', () => {
  card(LDD, CHILD, { column: 'dev' })
  card(PDD, CHILD, { column: 'complete', zone: 'archived' })
  const lint = lintAsComplete(LDD, CHILD)
  assert.equal(lint.status, 1, `lint used the PROJECT card over the LOCAL one: ${lint.out}`)
  assert.ok(lint.out.includes(`open children: ${CHILD}`), lint.out)
  assertRefused(moveToComplete(LDD, CHILD), LDD, ['open npt/eht children', CHILD], 'id collision')
})

test('a LOCAL root with no derivable PROJECT sibling (the slug-dir layout) gets no fallback: childMissing, move refused', () => {
  const home = path.join(T, 'home2', '.claude')
  const SDD = path.join(home, 'projects', 'some-slug', 'design')
  zones(SDD)
  // Done cards where ad-hoc dirname arithmetic would look (<.claude>/design and <home2>/design): never consulted.
  for (const dd of [path.join(home, 'design'), path.join(T, 'home2', 'design')]) {
    zones(dd)
    card(dd, CHILD, { column: 'complete', zone: 'archived' })
  }
  const lint = lintAsComplete(SDD, CHILD)
  assert.equal(lint.status, 1, `slug-dir lint resolved a ref outside its root: ${lint.out}`)
  assert.ok(lint.out.includes(`eht names ${CHILD}, which does not exist`), lint.out)
  assertRefused(moveToComplete(SDD, CHILD), SDD, ['resolve to no card', CHILD], 'slug-dir layout')
})
