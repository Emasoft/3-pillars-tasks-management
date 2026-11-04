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
  const { column = 'dev', zone = 'tasks', via = 'none', npt = [], eht = [], parent = 'null', blockedBy = [], extra = [] } = o
  // A blocked card records where it came from (pre-block-column), exactly as `move <id> blocked` writes it.
  const preBlock = column === 'blocked' ? ['pre-block-column: dev'] : []
  const lines = [
    '---', `trdd-id: ${id}`, 'title: cross scope probe', `column: ${column}`,
    'created: 2026-11-04T12:00:00+0100', 'updated: 2026-11-04T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    `release-via: ${via}`, `parent-trdd: ${parent}`, `npt: ${list(npt)}`, `eht: ${list(eht)}`,
    `blocked-by: ${list(blockedBy)}`, ...preBlock, ...extra, 'implementation-commits: []', 'created-by: main',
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


// ---- TRDD-SEDTR2J8: parent-trdd, blocked-by and the doctor's other card refs resolve across roots too ----
// One primitive (findTrddAcrossRoots in lib/trdd-store.ts) owns the LOCAL -> PROJECT fallback for every site. Lint
// asserts check finding TEXT under a --rule filter, never exit 0: the fixture timestamps raise UPDATED-IN-THE-FUTURE,
// and BLOCKER-RELEASED is itself an ERROR.
const LCARD = 'LLLL1111'
const BLK = 'BBBB3333'
const BLOCKER_RULES = ['--rule', 'GRAPH-UNKNOWN-BLOCKER,GRAPH-DANGLING-BLOCKER,BLOCKER-UNRESOLVED,BLOCKER-RELEASED']
const UNKNOWN = (b) => `blocked-by ${b}, which does not exist`
const UNRESOLVED = 'resolve(s) to no card in any zone'
const DANGLING = (b) => `blocked-by ${b}, which is complete — stale`
const RELEASED = (b) => `[${b}:complete] are ALL terminal-done`
const STILL_OPEN = (b) => `still open or unresolvable: ${b}`
/** The card's file in whichever zone it now sits (an archive move relocates it). */
const cardFile = (dd, id) => ['tasks', 'archived'].map((z) => fileOf(dd, id, z)).find((f) => fs.existsSync(f))
/** The frontmatter a blocked-exit move leaves behind, compared against the same-root control. */
const exitFields = (dd, id) => fs.readFileSync(cardFile(dd, id), 'utf8').split('\n').filter((l) => /^(column|blocked-by|pre-block-column):/.test(l))
/** A second, independent project (both roots) under T, so a test can run the cross-root case and its control side by side. */
function roots(name) {
  const proj = path.join(T, name)
  const r = { p: path.join(proj, 'design'), l: path.join(proj, '.claude', 'local', 'design') }
  zones(r.p)
  zones(r.l)
  assert.equal(spawnSync('git', ['init', '-q', proj], { encoding: 'utf8' }).status, 0)
  return r
}
function assertMoveRefused(dd, id, target, blocker, label) {
  const before = fs.readFileSync(cardFile(dd, id), 'utf8')
  const r = cli(dd, ['move', id, target, '--approver', 'user'])
  assert.equal(r.status, 2, `${label} move ${target}: ${r.out}`)
  assert.ok(r.stderr.includes(STILL_OPEN(blocker)), `${label} move ${target}: ${r.stderr}`)
  assert.equal(fs.readFileSync(cardFile(dd, id), 'utf8'), before, `${label} move ${target}: a refused move wrote`)
}

test('(e) a LOCAL card whose parent-trdd is a PROJECT card: no childMissing', () => {
  card(PDD, PARENT, { column: 'dev' })
  card(LDD, LCARD, { parent: PARENT })
  const lint = cli(LDD, ['lint', '--rule', 'GRAPH-CHILD-MISSING'])
  assert.ok(!lint.out.includes(`parent-trdd ${PARENT} not found`), lint.out)
  assert.ok(!lint.out.includes('GRAPH-CHILD-MISSING'), lint.out)
})

test('(f) a LOCAL card blocked by an OPEN PROJECT card: no unknown/unresolved blocker, and both move paths refuse it as open', () => {
  card(PDD, BLK, { column: 'dev' })
  card(LDD, LCARD, { column: 'blocked', blockedBy: [BLK] })
  const lint = cli(LDD, ['lint', ...BLOCKER_RULES])
  for (const w of [UNKNOWN(BLK), UNRESOLVED, 'GRAPH-UNKNOWN-BLOCKER', 'BLOCKER-UNRESOLVED', 'BLOCKER-RELEASED']) {
    assert.ok(!lint.out.includes(w), `open PROJECT blocker read as ${JSON.stringify(w)}: ${lint.out}`)
  }
  // Lookup-only: the PROJECT blocker is neither counted nor linted (1 = the LOCAL card alone).
  assert.ok(lint.out.includes("✓ 1 TRDDs"), `scanned count is not the 1 LOCAL card: ${lint.out}`)
  // dev = advanceColumn's blocked-exit gate; complete (release-via none) = archiveTrdd's twin gate on opts.state.
  for (const target of ['dev', 'complete']) assertMoveRefused(LDD, LCARD, target, BLK, 'open PROJECT blocker')
})

/** A LOCAL card blocked by a DONE card that lives in PROJECT (inProject) or in LOCAL itself (the control). */
function doneBlocker(r, inProject, target) {
  card(inProject ? r.p : r.l, BLK, { column: 'complete', zone: 'archived' })
  card(r.l, LCARD, { column: 'blocked', blockedBy: [BLK] })
  const lint = cli(r.l, ['lint', ...BLOCKER_RULES])
  const move = cli(r.l, ['move', LCARD, target, '--approver', 'user'])
  return { lint, move, fields: move.status === 0 ? exitFields(r.l, LCARD) : null }
}
for (const target of ['dev', 'complete']) {
  test(`(g) a LOCAL card blocked by a DONE PROJECT card: danglingBlocker + BLOCKER-RELEASED as the same-root control, and move ${target} exits 0 like it`, () => {
    const x = doneBlocker(roots('cross'), true, target)
    const c = doneBlocker(roots('control'), false, target)
    for (const [label, run] of [['cross-root', x], ['control', c]]) {
      // A correct finding, not a regression: the block is stale and the release is owed.
      assert.ok(run.lint.out.includes(DANGLING(BLK)), `${label}: ${run.lint.out}`)
      assert.ok(run.lint.out.includes(RELEASED(BLK)), `${label}: ${run.lint.out}`)
      assert.ok(!run.lint.out.includes(UNRESOLVED) && !run.lint.out.includes(UNKNOWN(BLK)), `${label}: ${run.lint.out}`)
      // Sibling cards are lookup-only: the cross-root lint counts only its LOCAL card (the control keeps both in LOCAL).
      assert.ok(run.lint.out.includes(`\n${label === "control" ? 2 : 1} scanned ·`), `${label}: scanned count: ${run.lint.out}`)
      assert.equal(run.move.status, 0, `${label} move ${target} without --clear-blocker: ${run.move.out}`)
    }
    assert.deepEqual(x.fields, c.fields, 'the cross-root exit left different frontmatter than the same-root control')
  })
}

test('(h) a PROJECT card naming a LOCAL id in parent-trdd and blocked-by: still reported, and move dev refused', () => {
  card(LDD, LCARD, { column: 'complete', zone: 'archived' })
  card(PDD, PARENT, { column: 'blocked', parent: LCARD, blockedBy: [LCARD] })
  const lint = cli(PDD, ['lint', '--rule', 'GRAPH-CHILD-MISSING,GRAPH-UNKNOWN-BLOCKER,BLOCKER-UNRESOLVED'])
  for (const w of [`parent-trdd ${LCARD} not found`, UNKNOWN(LCARD), UNRESOLVED]) {
    assert.ok(lint.out.includes(w), `PROJECT lint resolved a LOCAL ref (${JSON.stringify(w)} missing): ${lint.out}`)
  }
  assertMoveRefused(PDD, PARENT, 'dev', LCARD, 'PROJECT -> LOCAL blocker')
})

test('(i) a blocker id present in BOTH roots is the LOCAL card: an open LOCAL blocker holds over a done PROJECT one', () => {
  card(LDD, BLK, { column: 'dev' })
  card(PDD, BLK, { column: 'complete', zone: 'archived' })
  card(LDD, LCARD, { column: 'blocked', blockedBy: [BLK] })
  const lint = cli(LDD, ['lint', ...BLOCKER_RULES])
  assert.ok(!lint.out.includes('BLOCKER-RELEASED') && !lint.out.includes(DANGLING(BLK)), `the PROJECT twin won: ${lint.out}`)
  assertMoveRefused(LDD, LCARD, 'dev', BLK, 'id collision')
})

test('(j) a USER design dir gets no PROJECT fallback: its blocker stays unresolved and move dev is refused', () => {
  const UDD = path.join(T, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design')
  zones(UDD)
  // Done twins where dirname arithmetic on the USER root would land: never consulted.
  for (const dd of [path.join(T, '.claude', 'plugins', 'data', 'design'), path.join(T, 'design')]) {
    zones(dd)
    card(dd, BLK, { column: 'complete', zone: 'archived' })
  }
  card(UDD, LCARD, { column: 'blocked', blockedBy: [BLK] })
  const lint = cli(UDD, ['lint', ...BLOCKER_RULES])
  assert.ok(lint.out.includes(UNKNOWN(BLK)) && lint.out.includes(UNRESOLVED), `USER root resolved outside itself: ${lint.out}`)
  assertMoveRefused(UDD, LCARD, 'dev', BLK, 'USER root')
})

test('(k) ORDER-NPT-VIOLATED sees an OPEN PROJECT npt of a LOCAL card past dev', () => {
  card(PDD, BLK, { column: 'dev' })
  card(LDD, LCARD, { column: 'testing', npt: [BLK] })
  const lint = cli(LDD, ['lint', '--rule', 'ORDER-NPT-VIOLATED'])
  assert.ok(lint.out.includes('ORDER-NPT-VIOLATED') && lint.out.includes(BLK), `open PROJECT npt not seen: ${lint.out}`)
})

test('(l) GRAPH-BLOCKED-BY-DEFINITIVE sees a PROJECT blocker archived undelivered', () => {
  card(PDD, BLK, { column: 'dev', zone: 'archived' })
  card(LDD, LCARD, { column: 'blocked', blockedBy: [BLK] })
  const lint = cli(LDD, ['lint', '--rule', 'GRAPH-BLOCKED-BY-DEFINITIVE'])
  assert.ok(lint.out.includes(`waits on TRDD-${BLK}, which was archived as 'dev'`), lint.out)
})

test('(m) DANGLING-REF: a LOCAL supersedes: naming a PROJECT card resolves; a PROJECT one naming a LOCAL card does not', () => {
  card(PDD, BLK, { column: 'complete', zone: 'archived' })
  card(LDD, LCARD, { extra: [`supersedes: [${BLK}]`] })
  const local = cli(LDD, ['lint', '--rule', 'DANGLING-REF'])
  assert.ok(!local.out.includes(`cites TRDD-${BLK}`), `LOCAL -> PROJECT supersedes read as dangling: ${local.out}`)
  card(PDD, PARENT, { extra: [`supersedes: [${LCARD}]`] })
  const project = cli(PDD, ['lint', '--rule', 'DANGLING-REF'])
  assert.ok(project.out.includes(`cites TRDD-${LCARD}`), `PROJECT resolved a LOCAL supersedes: ${project.out}`)
})
