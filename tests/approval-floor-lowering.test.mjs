// TRDD-9WAVSETD: min-approval-requirement says who has to approve a TRDD. Any writer could lower it: `set <id> min-approval-requirement none`
// on a TRDD that asks for the user exited 0. Filling and raising it stay free. Lowering takes the user, named with --approver user, and a
// reason, and stands in the Approval log. Who runs the command is not proven, as with every approver of these tools; the log says who claimed it.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const ID = 'FLOR1111'
const FIELD = 'min-approval-requirement'
let T, DD, FILE

function card(...lines) {
  fs.writeFileSync(FILE, ['---', `trdd-id: ${ID}`, 'title: approval floor probe', 'column: todo', 'created: 2026-12-25T12:00:00+0100',
    'updated: 2026-12-25T12:00:00+0100', 'current-owner: main', 'task-type: feature', ...lines, '---', '', '# probe', '', '## Approval log', '', '- a line', ''].join('\n'))
}
const read = () => fs.readFileSync(FILE, 'utf8')
const floor = () => read().match(/^min-approval-requirement: (.*)$/m)?.[1]
const lineOf = (text) => String(read().split('\n').findIndex((l) => l.startsWith(text)) + 1)
function cli(...args) {
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs'), '--design-dir', DD, '--error-class', ...args], { encoding: 'utf8', cwd: T, env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { code: r.status, all: r.stdout + r.stderr }
}
const passes = (...args) => { const r = cli(...args); assert.equal(r.code, 0, `${args.join(' ')}: ${r.all}`) }
/** Refused by a rule, with the way through in the message, and not one byte written. */
function refused(args, errorClass = 'RULE', says = /--approver user/) {
  const text = read()
  const r = cli(...args)
  assert.equal(r.code, 2, `${args.join(' ')}: ${r.all}`)
  assert.match(r.all, says)
  assert.ok(r.all.endsWith(`error-class: ${errorClass}\n`), r.all)
  assert.equal(read(), text, `${args.join(' ')} wrote`)
}

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'approval-floor-'))
})
beforeEach(() => {
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  FILE = path.join(DD, 'tasks', `TRDD-20261225_120000+0100-${ID}-probe.md`)
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('set and edit refuse to lower it, to empty it and to take it away', () => {
  card(`${FIELD}: user`)
  refused(['set', ID, FIELD, 'none'])
  refused(['set', ID, FIELD, 'manager'])
  refused(['set', ID, FIELD, ''])
  const edit = (replace) => ['edit', ID, '--at-line', lineOf(FIELD), '--expect', `${FIELD}: user`, '--replace', replace]
  refused(edit(`${FIELD}: none`))
  refused(edit(`${FIELD}: "none"`), 'RULE', /governance title/)
  refused(edit('# gone'))
  card(`${FIELD}: chief-of-staff`)
  refused(['set', ID, FIELD, 'orchestrator'])
})

test('the retired number counts as the authority it meant', () => {
  card('approval-tier: 3')
  refused(['set', ID, FIELD, 'none'])
  refused(['edit', ID, '--at-line', lineOf('approval-tier'), '--expect', 'approval-tier: 3', '--replace', 'approval-tier: 0'])
  passes('set', ID, 'priority', '1')
  assert.equal(floor(), 'user')
})

test('a damaged header does not open a way around it', () => {
  card(`${FIELD}: user`, 'note: "never closed')
  const at = lineOf(FIELD)
  refused(['edit', ID, '--no-bump', '--at-line', at, '--expect', `${FIELD}: user`, '--replace', `${FIELD}: none`])
  // The repair of the broken line itself passes, and leaves the authority as it was.
  passes('edit', ID, '--no-bump', '--at-line', lineOf('note'), '--expect', 'note: "never closed', '--replace', 'note: closed')
  assert.equal(floor(), 'user')
})

test('a requirement that cannot be read itself still counts by the words in its lines', () => {
  // The stray line belongs to the value and breaks it, so no reader can say what the card asks for.
  card(`${FIELD}: user`, '  stray: indented')
  const edit = (from, to) => ['edit', ID, '--no-bump', '--at-line', lineOf(from), '--expect', from, '--replace', to]
  refused(edit(`${FIELD}: user`, `${FIELD}: none`))
  // Taking it away gives the stray line to the field above, which another rule of the guard answers.
  refused(edit(`${FIELD}: user`, '# gone'), 'RULE', /header guard/)
  // Without the stray line the requirement is the one that stood there.
  passes(...edit('  stray: indented', '# stray: indented'))
  assert.equal(floor(), 'user')
})

test('filling and raising it are free, and so is a word of the same rank', () => {
  card()
  passes('set', ID, FIELD, 'none')
  passes('set', ID, FIELD, 'manager')
  passes('set', ID, FIELD, 'user')
  passes('set', ID, FIELD, 'maestro')
  passes('set', ID, FIELD, 'user')
  passes('edit', ID, '--at-line', lineOf('title'), '--expect', 'title: approval floor probe', '--replace', 'title: approval floor test')
  assert.equal(floor(), 'user')
  // A stray line folded into the value does not hide what the card asked for.
  card(`${FIELD}: user`, '  more')
  refused(['set', ID, FIELD, 'none'])
  passes('set', ID, FIELD, 'user')
  // A word that names no authority says nothing about who had to approve, so its repair is no lowering.
  card(`${FIELD}: nobody`)
  passes('set', ID, FIELD, 'none')
})

test('it is lowered on a claimed order of the user with a reason, and the Approval log keeps the claim', () => {
  card(`${FIELD}: user`)
  refused(['set', ID, FIELD, 'none', '--approver', 'user'], 'USAGE', /--reason/)
  refused(['set', ID, FIELD, 'none', '--reason', 'said so'], 'USAGE')
  refused(['set', ID, FIELD, 'none', '--approver', 'main-agent@proj', '--reason', 'I think so'], 'RULE')
  refused(['set', ID, FIELD, 'none', '--approver', 'user', '--reason', 'two\nlines'], 'USAGE', /one line/)
  refused(['set', ID, 'priority', '1', '--approver', 'user', '--reason', 'x'], 'USAGE', /min-approval-requirement/)
  passes('set', ID, FIELD, 'none', '--approver', 'user', '--reason', 'the user: "no approval needed"')
  assert.equal(floor(), 'none')
  assert.match(read().split('\n').filter(Boolean).at(-1), /^- \S+ — min-approval-requirement changed from user to none by user\. the user: "no approval needed"/)
})

// TRDD-3QXDD87D (issue 77): mandated-by says who pre-approved a TRDD. A main agent holds no title and could claim one at `new`, and no verb
// could take the false claim back.
const MANDATE = (by, floor = 'manager') => [`${FIELD}: ${floor}`, 'mandate: true', `mandated-by: ${by}`, 'approved: true',
  'approval-judge: main-agent@proj', 'approval-datetime: 2026-12-25T12:00:00+0100']
const made = () => fs.readdirSync(path.join(DD, 'tasks')).filter((n) => n.endsWith('.md') && !n.includes(ID))
const create = (...extra) => ['new', '--title', 'mandate probe', '--task-type', 'bugfix', ...extra]
const fresh = () => {
  fs.rmSync(DD, { recursive: true, force: true })
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
}

test('new refuses every title to a main agent and writes nothing', () => {
  fresh()
  for (const title of ['orchestrator', 'chief-of-staff', 'manager']) {
    for (const extra of [[], ['--author', 'main-agent@proj']]) {
      const r = cli(...create(...extra, '--authority', title, '--min-approval', title))
      assert.equal(r.code, 2, r.all)
      assert.match(r.all, /holds no title/)
      assert.match(r.all, /Leave --authority out/)
      assert.ok(r.all.endsWith('error-class: AUTHOR\n'), r.all)
      assert.deepEqual(made(), [])
    }
  }
})

test('new still takes none from a main agent, and a title from an author of the form name#id', () => {
  fresh()
  passes(...create('--authority', 'none', '--min-approval', 'manager'))
  assert.equal(fs.readdirSync(path.join(DD, 'proposals')).length, 1)
  passes(...create('--author', 'bob#123e4567-e89b-12d3-a456-426614174000', '--authority', 'manager', '--min-approval', 'manager'))
  assert.match(fs.readFileSync(path.join(DD, 'tasks', made()[0]), 'utf8'), /^mandated-by: manager$/m)
})

const LOWER = ['--approver', 'main-agent@proj', '--reason', 'no manager issued it']

test('set lowers a false mandate, logs who and why, and touches nothing else', () => {
  card(...MANDATE('manager'))
  const was = read().split('\n')
  const r = cli('set', ID, 'mandated-by', 'none', ...LOWER)
  assert.equal(r.code, 0, r.all)
  const now = read().split('\n')
  const added = now.filter((l) => !was.includes(l))
  assert.equal(added.length, 2, added.join('\n'))
  assert.equal(added[0], 'mandated-by: none')
  assert.match(added[1], /^- \S+ — mandated-by lowered from manager to none by main-agent@proj\. no manager issued it\./)
  assert.match(added[1], /below min-approval-requirement: manager/)
  assert.deepEqual(was.filter((l) => !now.includes(l)), ['mandated-by: manager'])
  assert.equal(now.length, was.length + 1)
  // Below its floor the card is reported, so the gap does not go unseen.
  assert.match(cli('lint', ID).all, /MANDATE-FORGED/)
})

test('a lowering that reaches the floor says nothing about the floor', () => {
  card(...MANDATE('manager', 'none'))
  passes('set', ID, 'mandated-by', 'orchestrator', ...LOWER)
  assert.doesNotMatch(read(), /below min-approval/)
  assert.match(read(), /^mandated-by: orchestrator$/m)
})

test('the mandate of an archived TRDD is not lowered: nothing changes one (order of the USER, 2026-09-24)', () => {
  // An earlier test left its card in tasks/: two files with one id would not be written.
  fs.rmSync(FILE, { force: true })
  fs.mkdirSync(path.join(DD, 'archived'), { recursive: true })
  FILE = path.join(DD, 'archived', path.basename(FILE))
  try {
    card(...MANDATE('chief-of-staff', 'chief-of-staff'))
    refused(['set', ID, 'mandated-by', 'none', ...LOWER], 'RULE', /archived cards are immutable/)
  } finally {
    fs.rmSync(FILE, { force: true })
  }
})

test('set never raises a mandate, never moves it sideways, and takes no word without a title', () => {
  card(...MANDATE('manager'))
  for (const value of ['user', 'maestro', 'manager']) refused(['set', ID, 'mandated-by', value, ...LOWER], 'RULE', /not lower/)
  for (const value of ['boss', '', 'constructor']) refused(['set', ID, 'mandated-by', value, ...LOWER], 'USAGE', /none, orchestrator/)
  refused(['set', ID, 'mandated-by', 'none'], 'RULE', /--approver <who> --reason <why>/)
  refused(['set', ID, 'mandated-by', 'none', '--approver', 'main-agent@proj'], 'USAGE', /go together/)
  refused(['set', ID, 'mandated-by', 'none', '--reason', 'x'], 'USAGE', /go together/)
  refused(['set', ID, 'mandated-by', 'none', '--approver', 'main-agent@proj', '--reason', '  '], 'USAGE', /go together/)
  refused(['set', ID, 'mandated-by', 'none', '--approver', 'main-agent@proj', '--reason', 'two\nlines'], 'USAGE', /one line/)
  refused(['set', ID, 'mandated-by', 'none', '--approver', 'somebody', '--reason', 'x'], 'AUTHOR', /not an identity/)
  card(`${FIELD}: none`)
  refused(['set', ID, 'mandated-by', 'none', ...LOWER], 'RULE', /no mandated-by/)
})

test('an author user may name any title', () => {
  fresh()
  for (const title of ['orchestrator', 'chief-of-staff', 'manager', 'user']) passes(...create('--author', 'user', '--authority', title, '--min-approval', title))
  assert.equal(made().length, 4)
})

test('a mandated-by that is no title is lowered to none, and to nothing else', () => {
  card(...MANDATE('boss'))
  refused(['set', ID, 'mandated-by', 'orchestrator', ...LOWER], 'RULE', /only to none/)
  passes('set', ID, 'mandated-by', 'none', ...LOWER)
  assert.match(read(), /^mandated-by: none$/m)
  assert.match(read(), /mandated-by lowered from boss to none/)
})
