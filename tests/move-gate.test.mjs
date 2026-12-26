// TRDD-GCHCG10O: `trddgrep move` into a completion-claiming column (complete, completed, published, live) refuses —
// exit 2, card byte-identical — while an npt/eht child is open or an acceptance box is unticked. Before, `move <id>
// complete` exited 0 straight from dev and only the post-hoc lint objected (GRAPH-FALSE-COMPLETE, TERMINAL-WITH-OPEN-BOX).
// Both write routes are covered: release-via none (archiveTrdd, the card goes to archived/) and release-via publish
// (advanceColumn, `complete` stays in tasks/). The flock half must agree with lint case for case, so one test runs the
// same scenarios through `move` and through `lint --rule GRAPH-FALSE-COMPLETE,GRAPH-CHILD-MISSING` and asserts the verdicts are equal.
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
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'move-gate-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id, zone = 'tasks') => path.join(DD, zone, `TRDD-20261103_120000+0100-${id}-probe.md`)
const list = (v = []) => `[${v.join(', ')}]`
/** Write one card. `boxes` is a list of marks (' ' open, 'x' ticked); [] writes no checklist at all. */
function card(id, o = {}) {
  const { column = 'ai_review', zone = 'tasks', via = 'none', npt = [], eht = [], boxes = ['x'], supersedes, supersededBy, parent } = o
  const lines = [
    '---', `trdd-id: ${id}`, 'title: move gate probe', `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    `release-via: ${via}`, `parent-trdd: ${parent ?? 'null'}`, `npt: ${list(npt)}`, `eht: ${list(eht)}`,
    'blocked-by: []', 'implementation-commits: []', 'created-by: main',
  ]
  if (parent) lines.push('derived: true')
  if (supersedes) lines.push(`supersedes: ${list(supersedes)}`)
  if (supersededBy) lines.push(`superseded-by: ${list(supersededBy)}`)
  lines.push('---', '', `# TRDD-${id} probe`, '')
  if (boxes.length) lines.push('## Done when', ...boxes.map((m, i) => `- [${m}] item ${i + 1}`), '')
  fs.writeFileSync(fileOf(id, zone), lines.join('\n'))
}
const child = (id, o = {}) => card(id, { parent: PARENT, ...o })
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const where = (id) => ['tasks', 'archived'].find((z) => fs.existsSync(fileOf(id, z)))
const column = (id) => fs.readFileSync(fileOf(id, where(id)), 'utf8').match(/^column: (.*)$/m)[1]
const moved = (r, label) => assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`)
/** A refusal: exit 2, the expected words on stderr, and the card byte-identical in the same folder. */
function refused(args, words, label) {
  const before = fs.readFileSync(fileOf(PARENT), 'utf8')
  const r = cli(args)
  assert.equal(r.status, 2, `${label}: ${r.stdout}${r.stderr}`)
  for (const w of words) assert.ok(r.stderr.includes(w), `${label}: stderr lacks ${JSON.stringify(w)}: ${r.stderr}`)
  assert.equal(where(PARENT), 'tasks', `${label}: the refused card left tasks/`)
  assert.equal(fs.readFileSync(fileOf(PARENT), 'utf8'), before, `${label}: a refused move wrote`)
}

for (const via of ['none', 'publish']) {
  const route = via === 'none' ? 'archive route' : 'in-place route'
  // The archive route records an approver, so a corpus with no project-id needs one named; the in-place route does not.
  const ap = via === 'none' ? ['--approver', 'user'] : []

  test(`${route}: move to complete refuses while an eht or an npt child is open, naming it`, () => {
    child('EEEE0001', { column: 'dev' })
    child('NNNN0001', { column: 'testing' })
    card(PARENT, { via, eht: ['EEEE0001'], npt: ['NNNN0001'] })
    refused(['move', PARENT, 'complete', '--reason', 'probe', ...ap], ['open npt/eht children', 'EEEE0001', 'NNNN0001'], 'both open')
    child('EEEE0001', { column: 'complete', zone: 'archived' })
    fs.rmSync(fileOf('EEEE0001'))
    refused(['move', PARENT, 'complete', ...ap], ['NNNN0001'], 'npt alone still open')
  })

  // TRDD-GCHCG10O: a ref that resolves to no card (lint childMissing) blocks a completion claim, through the SAME
  // predicate lint uses (missingFlockChildren); a v1 derived-task slug (lint danglingV1Slug, a WARN) does not.
  for (const kind of ['eht', 'npt']) {
    test(`${route}: move to complete refuses while an ${kind} ref resolves to no card, naming it`, () => {
      card(PARENT, { via, [kind]: ['ZZZZ9999'] })
      refused(['move', PARENT, 'complete', ...ap], ['resolve to no card', 'ZZZZ9999', 'Fix each ref'], `dangling ${kind}`)
    })
  }

  test(`${route}: a v1 derived-task slug in eht does NOT block the move to complete`, () => {
    card(PARENT, { via, eht: ['ABCDEF12-eht-legacy-followup'] })
    moved(cli(['move', PARENT, 'complete', ...ap]), 'v1 slug')
    assert.equal(column(PARENT), 'complete')
  })

  test(`${route}: move to complete refuses with an unticked box, and with no checklist at all`, () => {
    card(PARENT, { via, boxes: ['x', ' '] })
    refused(['move', PARENT, 'complete', ...ap], ['1 of 2 acceptance box(es) still unchecked'], 'open box')
    card(PARENT, { via, boxes: [] })
    refused(['move', PARENT, 'complete', ...ap], ['NO acceptance checklist'], 'no checklist')
  })

  test(`${route}: an archived child in a closing column and a recorded successor do NOT block the move to complete`, () => {
    child('AAAA0001', { column: 'complete', zone: 'archived' })
    card(PARENT, { via, eht: ['AAAA0001'] })
    moved(cli(['move', PARENT, 'complete', ...ap]), 'archived complete child')
  })

  // TRDD-DHFJ9WSD, choice (b): an archived card keeps its column, and only complete | published | live | superseded close a child.
  for (const col of ['dev', 'cancelled']) {
    test(`${route}: an archived ${col} child blocks the move to complete, in eht and in npt`, () => {
      child('AAAA0001', { column: col, zone: 'archived' })
      card(PARENT, { via, eht: ['AAAA0001'] })
      refused(['move', PARENT, 'complete', ...ap], ['AAAA0001'], `archived ${col} eht`)
      card(PARENT, { via, npt: ['AAAA0001'] })
      refused(['move', PARENT, 'complete', ...ap], ['AAAA0001'], `archived ${col} npt`)
    })
  }

  test(`${route}: a successor recorded by superseded-by on the parent, or by supersedes on the child, does not block`, () => {
    child('SSSS0001', { column: 'dev' })
    card(PARENT, { via, eht: ['SSSS0001'], supersededBy: ['SSSS0001'] })
    moved(cli(['move', PARENT, 'complete', ...ap]), 'superseded-by on the parent')
    for (const z of ['tasks', 'archived']) fs.rmSync(fileOf(PARENT, z), { force: true })
    child('SSSS0001', { column: 'dev', supersedes: [PARENT] })
    card(PARENT, { via, eht: ['SSSS0001'] })
    moved(cli(['move', PARENT, 'complete', ...ap]), 'supersedes on the child')
  })

  test(`${route}: a parent whose children are all terminal moves to complete`, () => {
    child('TTTT0001', { column: 'complete', zone: 'archived' })
    child('TTTT0002', { column: 'superseded', zone: 'archived' })
    child('TTTT0003', { column: 'live', zone: 'archived' })
    card(PARENT, { via, npt: ['TTTT0001'], eht: ['TTTT0002', 'TTTT0003'] })
    moved(cli(['move', PARENT, 'complete', ...ap]), 'all terminal')
    assert.equal(column(PARENT), 'complete')
    assert.equal(where(PARENT), via === 'none' ? 'archived' : 'tasks')
  })
}

test('the gate binds only completion-claiming columns: work columns, superseded and cancelled stay legal with open boxes and open children', () => {
  child('OOOO0001', { column: 'dev' })
  card(PARENT, { eht: ['OOOO0001'], boxes: [' ', ' '] })
  for (const col of ['testing', 'ai_review', 'human_review', 'dev']) {
    moved(cli(['move', PARENT, col, '--reason', 'walk']), col)
    assert.equal(column(PARENT), col)
  }
  moved(cli(['move', PARENT, 'superseded', '--superseded-by', 'OOOO0001', '--reason', 'replaced', '--approver', 'user']), 'superseded')
  assert.equal(column(PARENT), 'superseded')
  card('CCCC0001', { eht: ['OOOO0001'], boxes: [' '] })
  moved(cli(['archive', 'CCCC0001', '--approver', 'user', '--as', 'cancelled']), 'archive --as cancelled')
})

// TRDD-F5O7QBYD: only the superseded column records superseded-by. Every other move dropped the value and exited 0.
test('move refuses --superseded-by unless the target column is superseded, and writes nothing', () => {
  for (const [via, col] of [['none', 'complete'], ['publish', 'complete'], ['none', 'testing'], ['none', 'cancelled']]) {
    card(PARENT, { via })
    refused(['move', PARENT, col, '--superseded-by', 'OOOO0001', '--approver', 'user'], ['--superseded-by applies only to a move to superseded'], `${via} -> ${col}`)
  }
  card(PARENT)
  for (const as of [[], ['--as', 'cancelled'], ['--as', 'completed']]) {
    refused(['archive', PARENT, ...as, '--superseded-by', 'OOOO0001', '--approver', 'user'], ['--superseded-by applies only to archive --as superseded'], `archive ${as.join(' ')}`)
  }
})
// TRDD-TP2D0KV5: two sessions could read one column and both move the TRDD. The second move now says what it expected.
test('move --expect-column refuses with class STALE and exit 2 when the TRDD stands elsewhere, on every route', () => {
  fs.mkdirSync(path.join(DD, 'proposals'))
  const routes = [
    ['in-place', 'tasks', 'ai_review', 'testing', 'publish'],
    ['archive', 'tasks', 'ai_review', 'complete', 'none'],
    ['promote', 'proposals', 'proposal', 'planned', 'none'],
    ['refuse', 'proposals', 'proposal', 'refused', 'none'],
  ]
  for (const [route, zone, column, target, via] of routes) {
    const id = 'QQQQ0001'
    card(id, { zone, column, via })
    const before = fs.readFileSync(fileOf(id, zone), 'utf8')
    const stale = cli(['--error-class', 'move', id, target, '--expect-column', 'todo', '--approver', 'user'])
    assert.equal(stale.status, 2, `${route}: ${stale.stdout}${stale.stderr}`)
    assert.match(stale.stderr, new RegExp(`^STALE trddgrep: ${id} is in column ${column}, not todo as expected`), route)
    assert.match(stale.stderr, /^error-class: STALE$/m, route)
    assert.equal(fs.readFileSync(fileOf(id, zone), 'utf8'), before, `${route}: a refused move wrote`)
    moved(cli(['move', id, target, '--expect-column', column, '--approver', 'user']), route)
    fs.rmSync(fileOf(id, where(id) ?? 'proposals'))
  }
  // A refusal that the CLI makes on its own read, before the store, must not answer for a stale expectation.
  card('QQQQ0002', { zone: 'proposals', column: 'proposal' })
  const early = cli(['move', 'QQQQ0002', 'dev', '--expect-column', 'todo'])
  assert.match(early.stderr, /^STALE trddgrep: QQQQ0002 is in column proposal/, early.stderr)
  // An old header may have only status:. The refusal then says that there is no column.
  card(PARENT)
  fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace(/^column: .*$/m, 'status: not-started'))
  refused(['move', PARENT, 'testing', '--expect-column', 'todo'], [`${PARENT} is in no column, not todo as expected`], 'no column')
  card(PARENT)
  refused(['move', PARENT, 'testing', '--expect-column', 'nowhere'], ['is not a ratified column'], 'unknown expected column')
})
test('a dangling npt/eht ref does not block a move into a work column (human_review)', () => {
  card(PARENT, { eht: ['ZZZZ9999'], npt: ['YYYY9999'] })
  moved(cli(['move', PARENT, 'human_review', '--reason', 'walk']), 'human_review')
  assert.equal(column(PARENT), 'human_review')
})

test('lint still reports GRAPH-CHILD-MISSING for a dangling eht ref, and not for a v1 derived-task slug', () => {
  card(PARENT, { eht: ['ZZZZ9999'] })
  const bad = cli(['lint', '--rule', 'GRAPH-CHILD-MISSING'])
  assert.equal(bad.status, 1, `lint did not report the dangling ref: ${bad.stdout}${bad.stderr}`)
  assert.ok(`${bad.stdout}${bad.stderr}`.includes('eht names ZZZZ9999, which does not exist'), `${bad.stdout}${bad.stderr}`)
  card(PARENT, { eht: ['ABCDEF12-eht-legacy-followup'] })
  const slug = cli(['lint', '--rule', 'GRAPH-CHILD-MISSING'])
  assert.equal(slug.status, 0, `a v1 slug was reported as GRAPH-CHILD-MISSING: ${slug.stdout}${slug.stderr}`)
})

test('the one-column walk dev -> testing -> ai_review -> human_review -> complete passes once the flock and checklist are done', () => {
  child('WWWW0001', { column: 'complete', zone: 'archived' })
  card(PARENT, { column: 'dev', via: 'publish', eht: ['WWWW0001'], boxes: ['x', 'x'] })
  for (const col of ['testing', 'ai_review', 'human_review', 'complete']) {
    moved(cli(['move', PARENT, col]), col)
    assert.equal(column(PARENT), col)
  }
})

// TRDD-KU91EW63: the order of the columns is judged after the flock and the checklist; its own tests are in column-order.test.mjs.
test('dev -> complete is refused for the columns it skips once the flock and checklist gates pass', () => {
  card(PARENT, { via: 'publish', column: 'dev', boxes: ['x'] })
  refused(['move', PARENT, 'complete'], ['it would skip testing, ai_review'], 'dev -> complete')
})

test('move and lint agree on every flock case: the move refuses exactly where lint reports GRAPH-FALSE-COMPLETE or GRAPH-CHILD-MISSING', () => {
  const scenarios = [
    ['open eht child', () => child('XXXX0001', { column: 'dev' }), {}, true],
    ['open npt child', () => child('XXXX0001', { column: 'blocked' }), { npt: ['XXXX0001'], eht: [] }, true],
    // TRDD-DHFJ9WSD, choice (b): only the rules text columns close a child. An archived card keeps its column, so an archived
    // dev or cancelled child is still open for the parent; the recorded successor and a terminal child stay closed.
    ['archived dev child', () => child('XXXX0001', { column: 'dev', zone: 'archived' }), {}, true],
    ['archived cancelled child', () => child('XXXX0001', { column: 'cancelled', zone: 'archived' }), {}, true],
    ['archived cancelled npt child', () => child('XXXX0001', { column: 'cancelled', zone: 'archived' }), { npt: ['XXXX0001'], eht: [] }, true],
    ['archived superseded child', () => child('XXXX0001', { column: 'superseded', zone: 'archived' }), {}, false],
    ['superseded-by successor', () => child('XXXX0001', { column: 'dev' }), { supersededBy: ['XXXX0001'] }, false],
    ['supersedes successor', () => child('XXXX0001', { column: 'dev', supersedes: [PARENT] }), {}, false],
    ['terminal child', () => child('XXXX0001', { column: 'complete', zone: 'archived' }), {}, false],
    // A ref to no card is lint GRAPH-CHILD-MISSING, and the move refuses it too (TRDD-GCHCG10O).
    ['missing child', () => {}, {}, true],
  ]
  for (const [label, mkChild, extra, expectOpen] of scenarios) {
    for (const z of ['tasks', 'archived']) {
      for (const f of fs.readdirSync(path.join(DD, z))) fs.rmSync(path.join(DD, z, f))
    }
    mkChild()
    // lint's view: the parent already sits in `complete` (release-via publish keeps it in tasks/, no zone noise).
    card(PARENT, { via: 'publish', column: 'complete', eht: ['XXXX0001'], ...extra })
    const lint = cli(['lint', '--rule', 'GRAPH-FALSE-COMPLETE,GRAPH-CHILD-MISSING'])
    assert.ok(lint.status === 0 || lint.status === 1, `${label}: lint did not run: ${lint.stdout}${lint.stderr}`)
    const lintFires = lint.status === 1
    // move's view: the same parent, one step earlier.
    card(PARENT, { via: 'publish', column: 'human_review', eht: ['XXXX0001'], ...extra })
    const mv = cli(['move', PARENT, 'complete'])
    assert.ok(mv.status === 0 || mv.status === 2, `${label}: ${mv.stdout}${mv.stderr}`)
    assert.equal(lintFires, expectOpen, `${label}: lint ${lintFires ? 'fired' : 'stayed clean'}: ${lint.stdout}`)
    assert.equal(mv.status === 2, expectOpen, `${label}: move ${mv.status === 2 ? 'refused' : 'accepted'}: ${mv.stderr}`)
  }
})

// TRDD-4EXJC4GZ: the help of `move` says which moves need --approver. A caller met the rule only as a refusal (a move
// to `dev` passed, a move to `complete` was refused, with the same command shape), because the help named the flag
// and nothing else. Pinned like the help sentence of `set` (tests/set-title-rename.test.mjs).

// MBRMTQP5 (#42): in a corpus with NO PRRD project-id, a `main-agent@X` identity must name the corpus
// folder name normalized as prrdgrep init normalizes it, so an invented project name is refused instead of
// written permanently into an approval log. The corpus is <T>/proj, a git repo, so the accepted name is "proj".
test('no PRRD project-id: an invented main-agent@ approver is refused, the corpus folder name is accepted', () => {
  spawnSync('git', ['init', '--quiet', path.join(T, 'proj')])
  const corpus = path.basename(path.join(T, 'proj'))
  card(PARENT, { via: 'publish', boxes: ['x'] })
  const bad = cli(['move', PARENT, 'complete', '--approver', 'main-agent@invented-project'])
  assert.equal(bad.status, 2, `an invented project name was accepted: ${bad.stdout}${bad.stderr}`)
  assert.ok(bad.stderr.includes('main-agent@invented-project'), bad.stderr)
  assert.ok(bad.stderr.includes(`this corpus is "${corpus}"`), bad.stderr)
  assert.ok(bad.stderr.includes(`use \`main-agent@${corpus}\``), bad.stderr)
  assert.equal(column(PARENT), 'ai_review', 'the refused move changed the column')
  moved(cli(['move', PARENT, 'complete', '--approver', `main-agent@${corpus}`]), 'corpus name accepted')
  assert.equal(column(PARENT), 'complete')
})

test('an obsolete box closes in the form that the refusal and the help show', () => {
  const form = '- [~] ~~<text>~~ <reason>'
  card(PARENT, { boxes: ['x', ' '] })
  const line = fs.readFileSync(fileOf(PARENT), 'utf8').split('\n').indexOf('- [ ] item 2') + 1
  refused(['move', PARENT, 'complete', '--approver', 'user'], ['1 of 2 acceptance box(es)', form], 'the refusal shows the form')
  assert.ok(cli(['help']).stdout.includes(form), 'the help shows the form')
  // Struck text behind an open mark is still an open box: the mark decides, not the text.
  moved(cli(['edit', PARENT, '--at-line', String(line), '--expect', '- [ ] item 2', '--replace', '- [ ] ~~item 2~~ moved to another card']), 'strike the text only')
  refused(['move', PARENT, 'complete', '--approver', 'user'], ['1 of 2 acceptance box(es)'], 'an open mark stays open')
  moved(cli(['edit', PARENT, '--at-line', String(line), '--expect', '- [ ] ~~item 2~~ moved to another card', '--replace', '- [~] ~~item 2~~ moved to another card']), 'mark the box')
  moved(cli(['move', PARENT, 'complete', '--approver', 'user']), 'the move passes')
  assert.equal(column(PARENT), 'complete')
})

test('lint shows the form for an obsolete box too', () => {
  card(PARENT, { column: 'complete', via: 'publish', boxes: ['x', ' '] })
  assert.ok(cli(['lint', '--rule', 'TERMINAL-WITH-OPEN-BOX']).stdout.includes('- [~] ~~<text>~~ <reason>'))
})

test('the help text of move says which moves need --approver and what a main session passes', () => {
  const r = cli(['help'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  // The help wraps its prose over several indented lines; compare with the whitespace collapsed.
  const flat = r.stdout.replace(/\s+/g, ' ')
  assert.ok(flat.includes('--approver is needed by a move that RECORDS an approver: into archived/, to `refused`, or a proposal to `planned`.'), r.stdout)
  assert.ok(flat.includes('A project main session passes `--approver main-agent@<project-id>`. Any other move needs no approver.'), r.stdout)
  // TRDD-F541RZWA: the identity is the flag or main-agent@<project-id>, nothing else. The whole sentence is pinned so a
  // help that still described an AID_AUTH or registry route (or lost the refusal clause) fails here.
  assert.ok(flat.includes('Without the flag such a move takes the identity main-agent@<project-id>, and is REFUSED when the corpus declares no PRRD project-id.'), r.stdout)
  assert.ok(!/AID_AUTH|agent registry/.test(flat), `the help still names AID_AUTH or an agent registry: ${r.stdout}`)
})

// TRDD-OBBPY6IC (spec clause 3P-KAN-05): a return from a design review to design bumps last-design-revision.
test('move from either design review back to design writes last-design-revision, other moves do not', () => {
  const revision = () => fs.readFileSync(fileOf(PARENT), 'utf8').match(/^last-design-revision: (.*)$/m)?.[1]
  const updated = () => fs.readFileSync(fileOf(PARENT), 'utf8').match(/^updated: (.*)$/m)[1]
  for (const from of ['design_ai_review', 'design_human_review']) {
    card(PARENT, { column: from })
    moved(cli(['move', PARENT, 'design', '--reason', 'rejected']), `${from} -> design`)
    assert.equal(revision(), updated(), from)
  }
  // A second rejection replaces the earlier stamp.
  card(PARENT, { column: 'design_ai_review' })
  fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace(/^updated: .*$/m, (l) => `${l}\nlast-design-revision: 2026-11-03T12:00:00+0100`))
  moved(cli(['move', PARENT, 'design', '--reason', 'rejected again']), 'second rejection')
  assert.equal(revision(), updated())
  assert.notEqual(revision(), '2026-11-03T12:00:00+0100')
  for (const [from, to] of [['todo', 'design'], ['design_ai_review', 'design_human_review']]) {
    card(PARENT, { column: from })
    moved(cli(['move', PARENT, to]), `${from} -> ${to}`)
    assert.equal(revision(), undefined, `${from} -> ${to}`)
  }
})

// TRDD-0PT9YJC7: a card held in blocked or failed returns from the review it was taken out of, so that return is stamped too.
test('a design review sends the card back to design through blocked or failed: last-design-revision is written', () => {
  const field = (k) => fs.readFileSync(fileOf(PARENT), 'utf8').match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1]
  const move = (to, ...flags) => moved(cli(['move', PARENT, to, '--reason', 'probe', ...flags]), `-> ${to}`)
  for (const from of ['design_ai_review', 'design_human_review', 'todo']) {
    for (const held of ['blocked', 'failed']) {
      card(PARENT, { column: from })
      fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace('blocked-by: []', 'blocked-by: [decision:probe]'))
      move(held)
      assert.equal(field('last-design-revision'), undefined, `${from} -> ${held}`)
      move('design', '--clear-blocker')
      assert.equal(field('last-design-revision'), from === 'todo' ? undefined : field('updated'), `${from} -> ${held} -> design`)
    }
  }
})

// TRDD-FMHX7E2W: the failed and blocked records name the last lifecycle column the card held.
test('entering failed records the column left, and blocked and failed carry it over', () => {
  const field = (k) => fs.readFileSync(fileOf(PARENT), 'utf8').match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1]
  const park = () => fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace('blocked-by: []', 'blocked-by: [decision:probe]'))
  card(PARENT, { column: 'testing' })
  moved(cli(['move', PARENT, 'failed', '--reason', 'probe']), 'testing -> failed')
  assert.equal(field('pre-fail-column'), 'testing')
  park()
  moved(cli(['move', PARENT, 'blocked', '--reason', 'probe']), 'failed -> blocked')
  assert.equal(field('pre-block-column'), 'testing')
  assert.equal(field('pre-fail-column'), undefined)
  moved(cli(['move', PARENT, 'failed', '--reason', 'probe', '--clear-blocker']), 'blocked -> failed')
  assert.equal(field('pre-fail-column'), 'testing')
  moved(cli(['move', PARENT, 'dev', '--reason', 'probe']), 'failed -> dev')
  assert.equal(field('pre-fail-column'), undefined)
})

// TRDD-FMHX7E2W: each entry into blocked writes the column the card left, whatever an older record said.
test('a stale record is replaced, and a column with no record falls back to backburner', () => {
  const field = (k) => fs.readFileSync(fileOf(PARENT), 'utf8').match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1]
  const add = (line) => fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace(/^blocked-by: .*$/m, line))
  const move = (to, ...flags) => moved(cli(['move', PARENT, to, '--reason', 'probe', ...flags]), `-> ${to}`)
  card(PARENT, { column: 'testing' })
  add('blocked-by: [decision:probe]\npre-block-column: dev')
  move('failed')
  move('blocked')
  assert.equal(field('pre-block-column'), 'testing')
  card(PARENT, { column: 'failed' })
  add('blocked-by: [decision:probe]')
  move('blocked')
  assert.equal(field('pre-block-column'), 'backburner')
  card(PARENT, { column: 'superseded' })
  move('failed')
  assert.equal(field('pre-fail-column'), undefined)
})

// TRDD-FMHX7E2W: earlier releases could record an exception column; it must not be handed on as a restore point.
test('an old record naming an exception column is treated as no record', () => {
  const field = (k) => fs.readFileSync(fileOf(PARENT), 'utf8').match(new RegExp(`^${k}: (.*)$`, 'm'))?.[1]
  const add = (lines) => fs.writeFileSync(fileOf(PARENT), fs.readFileSync(fileOf(PARENT), 'utf8').replace(/^blocked-by: .*$/m, lines))
  for (const old of ['failed', 'blocked', 'superseded', 'cancelled']) {
    card(PARENT, { column: 'blocked' })
    add(`blocked-by: [decision:probe]\npre-block-column: ${old}`)
    moved(cli(['move', PARENT, 'failed', '--reason', 'probe', '--clear-blocker']), `pre-block ${old}`)
    assert.equal(field('pre-fail-column'), undefined, old)
    card(PARENT, { column: 'failed' })
    add(`blocked-by: [decision:probe]\npre-fail-column: ${old}`)
    moved(cli(['move', PARENT, 'blocked', '--reason', 'probe']), `pre-fail ${old}`)
    assert.equal(field('pre-block-column'), 'backburner', old)
  }
})
