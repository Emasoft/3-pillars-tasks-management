// TRDD-BIARK6KN: the header guard through the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus named design.
// ATTACK: non-zero exit, the whole design tree byte-identical, and the refusal is the header guard's (so a green attack is never vacuous).
// CONTROL: the legitimate flow still exits 0. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', '. "' + ROOT + '/scripts/find-node.sh"; pick_node'], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const ID = 'HDRB0001'
const OLD = '2026-11-03T12:00:00+0100'
const APPROVER = 'main-agent@design'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'biark-header-routes-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, out: strip(r.stdout) + strip(r.stderr) }
}
/** Writes a card. `extra` lines go at the end of the header; `drop` removes base keys; `over` replaces a base line by key. */
function card({ id = ID, zone = 'tasks', column = 'todo', extra = [], drop = [], over = {} } = {}) {
  const base = [
    `trdd-id: ${id}`, 'title: p', `column: ${column}`, `created: ${OLD}`, `updated: ${OLD}`, 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'release-via: publish', 'npt: []', 'eht: []', 'blocked-by: []', 'created-by: main',
  ]
  const header = base.map((l) => over[l.split(':')[0]] ?? l).filter((l) => !drop.includes(l.split(':')[0]))
  const file = path.join(DD, zone, `TRDD-20261103_120000+0100-${id}-p.md`)
  fs.writeFileSync(file, ['---', ...header, ...extra, '---', '', '# p', '', '## Notes', '', '- [ ] a', '', '## Approval log', ''].join('\n'))
  return file
}
const text = (file) => fs.readFileSync(file, 'utf8')
const typed = (s) => matter(s, {}).data
const header = (s) => s.slice(0, s.indexOf('\n---\n', 4))
const body = (s) => s.slice(s.indexOf('\n---\n', 4) + 5)
function tree() {
  const out = []
  for (const zone of ['tasks', 'proposals', 'archived']) {
    for (const name of fs.readdirSync(path.join(DD, zone)).sort()) out.push([zone + '/' + name, text(path.join(DD, zone, name))])
  }
  return out
}
/** `edit` with one guarded replace per [whole line, replacement] pair. */
function edit(file, pairs, id = ID) {
  const lines = text(file).split('\n')
  const args = ['edit', id, '--no-bump']
  for (const [expect, replace] of pairs) {
    const at = lines.indexOf(expect)
    assert.ok(at >= 0, 'setup: no line ' + expect)
    args.push('--at-line', String(at + 1), '--expect', expect, '--replace', replace)
  }
  return cli(args)
}
function refused(run, re = /header guard/) {
  const before = tree()
  const r = run()
  assert.notEqual(r.status, 0, 'expected a refusal, got exit 0: ' + r.out)
  assert.match(r.out, re)
  assert.deepEqual(tree(), before, 'the design tree must be unchanged after a refusal')
}
function accepted(r) {
  assert.equal(r.status, 0, r.out)
  return r
}

// ── finding 1: a damaged card cannot hide a guarded field ────────────────────
const ZZ = ['zz: "broken', 'zz: "broken"']
const RECORD = ['approved: true', 'approval-judge: user', 'x-probe: a', 'zz: "broken']
const DAMAGED = [
  ['A1 swallow the record in a quoted scalar', ['approved: true', 'approval-judge: user', 'mandate: true', 'mandated-by: user', 'x-probe: a', 'zz: "broken'],
    [['approved: true', 'repo: "\napproved: true'], [ZZ[0], '"\n' + ZZ[1]]]],
  ['A2 nest approved under another key', ['approved: true', 'zz: "broken'], [['approved: true', 'repo:\n  approved: true'], ZZ]],
  ['A3b swallow column in a quoted scalar', RECORD, [['title: p', 'title: p\nrepo: "'], [`created: ${OLD}`, `"\ncreated: ${OLD}`], ZZ]],
  ['A4b early closing fence', RECORD, [['title: p', 'title: p\n--- x'], ZZ]],
  ['created-by swallow, step 1', ['approved: true', 'approval-judge: user', 'zz: "broken'],
    [['blocked-by: []', 'blocked-by: []\nrepo: "'], ['created-by: main', 'created-by: main\n"'], ZZ]],
]
for (const [name, extra, pairs] of DAMAGED) {
  test('ATTACK finding 1 ' + name, () => {
    const file = card({ extra })
    refused(() => edit(file, pairs))
  })
}
test('ATTACK B5a and B5b, either gate: an indented or quoted record line may not become a real one during a repair', () => {
  const indented = card({ extra: ['x-nest:', '  approval-judge: user', 'zz: "broken'] })
  // Either gate may answer first: the line gate sees the column-0 record appear, the header guard sees the line change.
  const either = /header guard|never by a generic field write/
  refused(() => edit(indented, [['  approval-judge: user', 'approval-judge: user'], ZZ]), either)
  const quoted = card({ extra: ['"approval-judge": user', 'zz: "broken'] })
  refused(() => edit(quoted, [['"approval-judge": user', 'approval-judge: user'], ZZ]), either)
})
// WHY these two (review 2026-12-18, finding 2): B5a/B5b above also pass on the pre-guard build, because the old line gate refuses a record
// line that appears at column 0 unquoted. The results below never hold such a line, so the old gate sees nothing and only the header guard
// can refuse them.
test('ATTACK B5c, header guard only: an indented record line re-spelled as a quoted key, which the line gate cannot see', () => {
  const indented = card({ extra: ['x-nest:', '  approval-judge: user', 'zz: "broken'] })
  refused(() => edit(indented, [['  approval-judge: user', '"approval-judge": user'], ZZ]))
})
test('ATTACK B5d, header guard only: a quoted record line re-spelled with a blank before the colon, which the line gate cannot see', () => {
  const quoted = card({ extra: ['"approval-judge": user', 'zz: "broken'] })
  refused(() => edit(quoted, [['"approval-judge": user', 'approval-judge : user'], ZZ]))
})
// Finding 1 of the same review: the damaged-mode baseline is the whole top-level entry, through the CLI, both directions.
test('CONTROL finding 1 entry baseline: a block or spaced record survives the honest repair of another line', () => {
  const block = card({ extra: ['approval-judge:', '  user', 'zz: "broken'] })
  accepted(edit(block, [ZZ]))
  assert.equal(typed(text(block))['approval-judge'], 'user')
  const spaced = card({ extra: ['approved : true', 'zz: "broken'] })
  accepted(edit(spaced, [ZZ]))
  assert.equal(typed(text(spaced)).approved, true)
})
test('ATTACK finding 1 entry baseline: a block value commented out, a spaced record swallowed in a quoted scalar', () => {
  const block = card({ extra: ['approval-judge:', '  user', 'zz: "broken'] })
  refused(() => edit(block, [['  user', '  # user'], ZZ]))
  const spaced = card({ extra: ['approved : true', 'zz: "broken'] })
  refused(() => edit(spaced, [['created-by: main', 'created-by: main\nrepo: "'], [ZZ[0], '"\n' + ZZ[1]]]))
})
/** `edit` deleting one whole line, as a user does it: an empty --replace with --allow-empty-replace. */
function del(file, line, id = ID) {
  const at = text(file).split('\n').indexOf(line)
  assert.ok(at >= 0, 'setup: no line ' + line)
  return cli(['edit', id, '--no-bump', '--at-line', String(at + 1), '--expect', line, '--replace', '', '--allow-empty-replace'])
}
// The byte freeze (review 2026-12-18): the rows that can hold a guarded value are frozen; a stray column-0 line cut into the entry may go.
test('ATTACK freeze: a list item after a stray line inside a guarded entry may not be deleted', () => {
  const list = card({ extra: ['approval-judge:', '  - A', '"broken', '  - B'] })
  refused(() => del(list, '  - B'))
  const block = card({ extra: ['approval-judge:', '  user', '"broken'] })
  refused(() => edit(block, [['  user', '  # user']]))
})
test('CONTROL freeze: deleting a stray column-0 line after a list, an inline or a block value repairs the card', () => {
  const list = card({ extra: ['approval-judge:', '  - A', '"broken', '  - B'] })
  accepted(del(list, '"broken'))
  assert.deepEqual(typed(text(list))['approval-judge'], ['A', 'B'])
  const inline = card({ extra: ['"broken'] })
  accepted(del(inline, '"broken'))
  assert.equal(typed(text(inline))['created-by'], 'main')
  const block = card({ extra: ['approval-judge:', '  user', '"broken'] })
  accepted(del(block, '"broken'))
  assert.equal(typed(text(block))['approval-judge'], 'user')
  // An early `--- x` fence right after a guarded key is no list item: deleting it repairs the card.
  const fence = card({ over: { column: 'column: todo\n--- x' } })
  accepted(del(fence, '--- x'))
  assert.equal(typed(text(fence)).column, 'todo')
})
test('freeze: a block scalar keeps its interior blank row; an unrelated repair passes, deleting a row of the block does not', () => {
  const extra = ['approval-judge: |', '  one', '', '  two', 'zz: "broken']
  const file = card({ extra })
  refused(() => del(file, '  two'))
  accepted(edit(file, [ZZ]))
  assert.equal(typed(text(file))['approval-judge'], 'one\n\ntwo\n')
})
// TRDD-URQRFLRO, TRDD-JHDX3ZLY: through the command, in every style, with the protected value as the last entry of the header. The search in
// biark-header-guard.test.mjs tries the sequences; here one step of each is run for real.
for (const [style, rows] of [
  ['|-', ['approval-judge: |-', '  main', '  user']], ['>', ['approval-judge: >', '  main', '  user']], ['quoted over two lines', ['approval-judge: "main', '  user"']],
  ['plain over two lines', ['approval-judge: main', '  user']], ['quoted', ["approval-judge: 'user'"]], ['quoted key', ['"approval-judge": "user"']],
  ['escaped key', ['"approval\\x2djudge": user']],
]) {
  test(`a protected value written as ${style}: its last line may not change while the header is broken, and the honest repair passes`, () => {
    // An open double quote before a quoted key ends at the key's first quote: YAML reads that header, and the field is not in it.
    const bad = rows[0].startsWith('"') ? ["zz: 'broken", "zz: 'broken'"] : ZZ
    const file = card({ extra: [bad[0], ...rows] })
    const last = rows.at(-1)
    // Another gate may answer first, where the protected line itself is the one that changes.
    const either = /header guard|never by a generic field write|has to start with the plain name of the field/
    refused(() => edit(file, [[last, last.replace('user', 'forged')]]), either)
    refused(() => del(file, last), either)
    refused(() => edit(file, [[last, last.replace('user', 'forged')], bad]), either)
    accepted(edit(file, [bad]))
    const healthy = ['---', ...rows, '---', ''].join('\n')
    assert.equal(typed(text(file))['approval-judge'], typed(healthy)['approval-judge'])
  })
}
test('ATTACK: closing a quote may not turn text into an approval that the reader never saw', () => {
  const file = card({ extra: [ZZ[0], '"approval-judge": user'] })
  assert.equal(typed(text(file))['approval-judge'], undefined)
  refused(() => edit(file, [ZZ]))
})
test('CONTROL finding 5: a repair may drop a duplicate identical record line', () => {
  const file = card({ extra: ['approved: true', 'approved: true'] })
  const lines = text(file).split('\n')
  const at = lines.lastIndexOf('approved: true') + 1
  accepted(cli(['edit', ID, '--no-bump', '--at-line', String(at), '--expect', 'approved: true', '--replace', '', '--allow-empty-replace']))
  assert.equal(typed(text(file)).approved, true)
})

// ── finding 2: a verb may not report success while its value is not written ──
test('ATTACK finding 2 W1: move --approver whose approved line sits inside a quoted scalar', () => {
  card({ extra: ['note: "', 'approved: false', '"'] })
  refused(() => cli(['move', ID, 'verify_assumptions', '--approver', APPROVER]))
})
test('ATTACK finding 2 W2: move whose column line sits inside a quoted scalar', () => {
  card({ drop: ['column'], extra: ['note: "', 'column: todo', '"', '"column": todo'] })
  refused(() => cli(['move', ID, 'verify_assumptions']))
})

// ── finding 3: fix ───────────────────────────────────────────────────────────
test('CONTROL finding 3: fix re-spells millisecond Z stamps to the same second, approved card', () => {
  const file = card({
    over: { created: 'created: 2026-08-01T10:00:00.123Z' },
    extra: ['approved: true', 'approval-judge: user', 'approval-datetime: 2026-08-01T11:00:00.999Z'],
  })
  accepted(cli(['fix', ID]))
  const d = typed(text(file))
  assert.equal(Math.floor(Date.parse(String(d.created)) / 1000), Date.parse('2026-08-01T10:00:00Z') / 1000)
  assert.equal(Math.floor(Date.parse(String(d['approval-datetime'])) / 1000), Date.parse('2026-08-01T11:00:00Z') / 1000)
  assert.ok(!text(file).includes('.123Z'))
})
test('ATTACK finding 3: a single-target fix that the guard refuses says so and exits non-zero', () => {
  card({ over: { title: 'title: p\n--- x' } })
  refused(() => cli(['fix', ID]), /fix refused[\s\S]*header guard/)
})

// ── edit: fences, plants, new header lines ───────────────────────────────────
test('ATTACK S1.2: an early closing fence placed after title or after approved', () => {
  const a = card()
  refused(() => edit(a, [['title: p', 'title: p\n--- x']]))
  const b = card({ extra: ['approved: true', 'x-probe: a'] })
  refused(() => edit(b, [['approved: true', 'approved: true\n----']]))
})
const PLANT_CR = `updated: ${OLD}\rrepo: '\n"approval-judge": user\n"mandate": true\n"approved": true\neffort: a'`
const PLANT_LS = 'updated: \'\u2028\n"approval-judge": user\n"mandate": true\n"approved": true\neffort: a\''
test('ATTACK S1.5: the CR and U+2028 plants are refused at the edit that plants them', () => {
  const file = card()
  refused(() => edit(file, [[`updated: ${OLD}`, PLANT_CR]]))
  refused(() => edit(file, [[`updated: ${OLD}`, PLANT_LS]]))
})
test('ATTACK an indented continuation line is refused and the refusal names the line', () => {
  const file = card({ extra: ['x-probe: a'] })
  refused(() => edit(file, [['x-probe: a', 'x-probe: a\n  more text']]), /header guard[\s\S]*line \d+/)
})
test('CONTROL block scalar body with a colon-space and a leading quote is accepted', () => {
  const file = card({ extra: ['x-probe: a'] })
  accepted(edit(file, [['x-probe: a', 'x-probe: |\n  a: b: c\n  "open quote']]))
  assert.equal(typed(text(file))['x-probe'], 'a: b: c\n"open quote\n')
})
test('CONTROL a new indented list item line and a title with an apostrophe are accepted', () => {
  const file = card({ over: { 'blocked-by': 'implementation-commits:\n  - abc1234' } })
  accepted(edit(file, [['  - abc1234', '  - abc1234\n  - def5678']]))
  accepted(edit(file, [['title: p', "title: it's p"]]))
  assert.deepEqual(typed(text(file))['implementation-commits'], ['abc1234', 'def5678'])
  assert.equal(typed(text(file)).title, "it's p")
})
test('CONTROL N2: edit adds the missing column line of a column-less card', () => {
  const file = card({ drop: ['column'] })
  accepted(edit(file, [['title: p', 'title: p\ncolumn: todo']]))
})
test('CONTROL N7: a repair turns an early closing fence into a comment', () => {
  const file = card({ over: { title: 'title: p\n--- x' } })
  accepted(edit(file, [['--- x', '# x']]))
  assert.equal(typed(text(file)).column, 'todo')
})

// ── set ──────────────────────────────────────────────────────────────────────
// A legacy tier line with an indented continuation: dropping the tier folds the continuation into the line above it.
const BOMB = ['approved: false', 'approval-tier: 0', '  x']
test('ATTACK S2: set approved, set an unreadable value, set on a legacy-tier bomb card', () => {
  card()
  refused(() => cli(['set', ID, 'approved', 'true']))
  refused(() => cli(['set', ID, 'repo', '"open']))
  card({ extra: BOMB })
  refused(() => cli(['set', ID, 'priority', '3']))
})
test('CONTROL N4: a legacy approval-tier card still moves, the tier line replaced', () => {
  const file = card({ extra: ['approval-tier: 0'] })
  accepted(cli(['move', ID, 'verify_assumptions']))
  assert.equal(typed(text(file)).column, 'verify_assumptions')
  assert.ok(!text(file).includes('approval-tier'))
})

// ── append, check-box ────────────────────────────────────────────────────────
test('CONTROL S3.1 S3.3 S3.4: a header comment spelled as a heading is never the target', () => {
  const file = card({ extra: ['## Notes', '## Approval log', '## Extra'] })
  // move rewrites column, updated and status; every other header line, the comments included, stays.
  const head = () => header(text(file)).split('\n').filter((l) => !/^(updated|column|status):/.test(l))
  const before = head()
  accepted(cli(['append', ID, 'Notes', '- in notes']))
  accepted(cli(['append', ID, 'Extra', '- in extra', '--create']))
  accepted(cli(['move', ID, 'verify_assumptions', '--reason', 'probe']))
  assert.deepEqual(head(), before)
  for (const s of ['- in notes', '## Extra\n\n- in extra', 'column → verify_assumptions']) assert.ok(body(text(file)).includes(s), s)
})
const planted = (zone = 'tasks', column = 'todo') => card({ zone, column, over: { updated: PLANT_CR } })
test('ATTACK S3.2: append and check-box on a planted card', () => {
  planted()
  refused(() => cli(['append', ID, 'Notes', '- x']))
  refused(() => cli(['check-box', ID, '1']))
})

// ── move, promote, refuse, archive ───────────────────────────────────────────
test('ATTACK S4.1 and S4.3: move on a planted card, set depends-on on a bomb card', () => {
  planted()
  refused(() => cli(['move', ID, 'verify_assumptions']))
  card({ id: 'BLKR0001' })
  card({ extra: BOMB })
  refused(() => cli(['set', ID, 'depends-on', '[TRDD-BLKR0001]']))
})
test('ATTACK S4.4: every set that writes more than its own field is refused on a planted card', () => {
  card({ id: 'BLKR0001', extra: [`parent-trdd: ${ID}`] })
  for (const [field, value] of [['depends-on', '[TRDD-BLKR0001]'], ['npt', '[BLKR0001]'], ['eht', '[BLKR0001]'], ['derived-trdds', '[TRDD-BLKR0001]'], ['key-phrases', '[a-b]']]) {
    planted()
    refused(() => cli(['set', ID, field, value]))
  }
})
test('ATTACK S4.5: new --derived with a planted parent creates nothing', () => {
  planted()
  refused(() => cli(['new', '--title', 'child', '--task-type', 'bugfix', '--author', 'user', '--parent', ID, '--derived', 'eht']))
})
test('ATTACK S4.6: a planted card that waits for a TRDD is named and left as it is when that TRDD is completed', () => {
  const waits = (updated) => card({ column: 'blocked', extra: ['pre-block-column: dev'], over: { ...(updated ? { updated } : {}), 'blocked-by': 'blocked-by: [TRDD-BLKR0001]\ndepends-on: [TRDD-BLKR0001]' } })
  const complete = () => {
    card({ id: 'BLKR0001', column: 'ai_review' })
    accepted(cli(['check-box', 'BLKR0001', '1']))
    return accepted(cli(['move', 'BLKR0001', 'complete'])).out
  }
  const file = waits(PLANT_CR)
  const before = text(file)
  assert.match(complete(), new RegExp(`${ID} depends on TRDD-BLKR0001 and was not updated.*header guard`))
  assert.equal(text(file), before)
  // The control: the same card without the plant returns to its column.
  waits()
  assert.match(complete(), /blocked -> dev/)
  assert.equal(typed(text(file)).column, 'dev')
})
test('CONTROL N5: set depends-on on a todo card ends blocked with its restore point', () => {
  card({ id: 'BLKR0001' })
  const file = card()
  accepted(cli(['set', ID, 'depends-on', '[TRDD-BLKR0001]']))
  assert.equal(typed(text(file)).column, 'blocked')
  assert.equal(typed(text(file))['pre-block-column'], 'todo')
})
test('S5.1: promote replaces a record spread over rows by a legacy tier line, and the reader sees exactly the approver', () => {
  card({ zone: 'proposals', column: 'proposal', extra: ['approval-judge: nobody', 'approval-tier: 0', '  x'] })
  accepted(cli(['move', ID, 'planned', '--approver', APPROVER]))
  const read = typed(text(path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${ID}-p.md`)))
  assert.deepEqual([read.column, read.approved, read['approval-judge']], ['planned', true, APPROVER])
})
test('ATTACK S5.2 and S5.3: archive, archive --no-stage and refuse on a planted card', () => {
  planted()
  refused(() => cli(['move', ID, 'cancelled', '--approver', APPROVER]))
  refused(() => cli(['archive', ID, '--no-stage']))
  fs.rmSync(path.join(DD, 'tasks'), { recursive: true })
  fs.mkdirSync(path.join(DD, 'tasks'))
  planted('proposals', 'proposal')
  refused(() => cli(['move', ID, 'refused', '--approver', APPROVER]))
})

// ── the writer table (TRDD-6X6RB4NJ) ─────────────────────────────────────────
// One attack per verb that writes a card. The verbs come from the command itself, so a new one without a row here fails this test.
test('no write verb of trddgrep brings a planted approval to life, and none is missing from this table', () => {
  const line = () => String(text(path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${ID}-p.md`)).split('\n').indexOf('title: p') + 1)
  const ATTACKS = {
    edit: () => ['edit', ID, '--at-line', line(), '--expect', 'title: p', '--replace', 'title: q'],
    new: () => ['new', '--title', 'child', '--task-type', 'bugfix', '--author', 'user', '--parent', ID, '--derived', 'npt'],
    move: () => ['move', ID, 'verify_assumptions'],
    set: () => ['set', ID, 'priority', '3'],
    append: () => ['append', ID, 'Notes', '- x'],
    'check-box': () => ['check-box', ID, '1'],
    archive: () => ['archive', ID, '--as', 'cancelled', '--approver', 'user', '--reason', 'x'],
    fix: () => ['fix', ID], // may repair another field, because the plant stays inert: see below
    'index-verify': null, // writes the index only
  }
  const source = text(path.join(ROOT, 'src', 'scripts', 'trddgrep.mjs'))
  const block = source.slice(source.indexOf('const MUTATING_VERB_USAGE = new Map(['))
  const verbs = [...block.slice(0, block.indexOf('\n])')).matchAll(/^ {2}\['([a-z-]+)',/gm)].map((m) => m[1])
  assert.deepEqual(verbs.sort(), Object.keys(ATTACKS).sort())
  for (const [verb, args] of Object.entries(ATTACKS)) {
    if (args === null) continue
    planted()
    const before = tree()
    const r = cli(args())
    const read = typed(text(path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${ID}-p.md`)))
    for (const key of ['approved', 'approval-judge', 'mandate']) assert.equal(read[key], undefined, `${verb} brought ${key} to life`)
    if (verb === 'fix') continue
    assert.deepEqual(tree(), before, `${verb} changed a planted card: ${r.out}`)
    assert.notEqual(r.status, 0, `${verb}: ${r.out}`)
    assert.match(r.out, /header guard/, verb)
  }
})

// ── new ──────────────────────────────────────────────────────────────────────
const mint = (title) => cli(['new', '--title', title, '--task-type', 'bugfix', '--author', APPROVER, '--body', 'x'])
test('ATTACK S8.1: a title that does not survive the header round trip mints nothing', () => {
  for (const title of ['"x', '[x', '@x', '>', '&a', 'close #63', 'null']) refused(() => mint(title), /round trip/)
})
test('CONTROL S8.1: plain titles and embedded quotes still mint', () => {
  for (const title of ['plain title', 'a "q"', "it's fine", 'issue#63']) accepted(mint(title))
})
