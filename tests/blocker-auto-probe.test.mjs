// TRDD-B0YBI1GC (option A): a verb that parks a card on EXACTLY ONE local card ref also writes the two probe header fields the doctor demands
// (blocker-probe, blocker-holds-if), and the clear path removes them. On SEVERAL local refs it writes a probe that asks
// lint whether all of them are done. A list with a gh:, decision: or cross-project ref, and cards that already carry their own probe keep
// today's behaviour. Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a scratch corpus. No Node 22-26 => FAIL loudly, never skip.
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
const DEP2 = 'EEEE0003'
// The exact fields the verbs must write. The tab is the escape `\t` (two characters), never a TAB: the doctor refuses a space right after `not-match:`.
const PROBE = (id) => `trddgrep show ${id} --porcelain`
const HOLDS_IF = 'not-match:\\t(complete|completed|cancelled|superseded|published|live)\\t'
const PROBE_ALL = (id) => `trddgrep lint ${id} --rule BLOCKER-RELEASED --porcelain`
const HOLDS_ALL = (id) => `not-match:ERROR\\tBLOCKER-RELEASED\\t${id}\\t`
const PROBE_RULES = 'BLOCKED-WITHOUT-PROBE,BLOCKER-PROBE-BAD-PREDICATE,BLOCKER-PROBE-NO-CANARY'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'blocker-auto-probe-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo', blockedBy = '[]', extra = [], title = 'blocker auto probe' } = o
  const lines = [
    '---', `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`,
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
const probeLint = () => { const l = cli(['lint', '--rule', PROBE_RULES]); return l.stdout + l.stderr }

test('set blocked-by with ONE open card ref parks the card and writes both probe fields; the doctor accepts them', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'blocker-probe'), PROBE(DEP))
  assert.equal(field(CARD, 'blocker-holds-if'), HOLDS_IF)
  const out = probeLint()
  assert.ok(!out.includes(CARD), `the doctor still flags the card: ${out}`)
})

test('move into blocked with ONE open card ref writes both probe fields too', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo', blockedBy: `[TRDD-${DEP}]` })
  const r = cli(['move', CARD, 'blocked'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'blocker-probe'), PROBE(DEP))
  assert.equal(field(CARD, 'blocker-holds-if'), HOLDS_IF)
})

test('the holds-if pattern reads only the tab-delimited column: an open blocker whose TITLE says " complete " and " live " does not match, a complete one does', () => {
  card(DEP, { column: 'dev', title: 'ship it complete and live now' })
  card(DEP2, { column: 'complete', title: 'done one' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`]).status, 0)
  const re = new RegExp(field(CARD, 'blocker-holds-if').replace(/^not-match:/, ''))
  const open = cli(['show', DEP, '--porcelain'])
  assert.equal(open.status, 0, `${open.stdout}${open.stderr}`)
  assert.ok(/ complete /.test(open.stdout) && / live /.test(open.stdout), `fixture row lacks the words: ${open.stdout}`)
  assert.ok(!re.test(open.stdout), `an OPEN blocker row matches the done pattern: ${JSON.stringify(open.stdout)}`)
  const done = cli(['show', DEP2, '--porcelain'])
  assert.equal(done.status, 0, `${done.stdout}${done.stderr}`)
  assert.ok(re.test(done.stdout), `a COMPLETE blocker row does not match the done pattern: ${JSON.stringify(done.stdout)}`)
})

test('negative control: a card parked on a card AND an issue carries no probe pair, and the doctor flags it (also proves the comma-list --rule is accepted)', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, gh:Emasoft/some-repo#12]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), undefined)
  const out = probeLint()
  assert.ok(out.includes(CARD) && out.includes('BLOCKED-WITHOUT-PROBE'), `the doctor did not flag the probe-less park: ${out}`)
})

test('archiving a parked card with --clear-blocker removes the auto probe pair from the archived card', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), PROBE(DEP))
  const r = cli(['move', CARD, 'cancelled', '--clear-blocker', '--approver', 'main-agent@design', '--reason', 'archive-clear probe test'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  const name = fs.readdirSync(path.join(DD, 'archived')).find((f) => f.includes(CARD))
  assert.ok(name, 'the card is not in archived/')
  const text = fs.readFileSync(path.join(DD, 'archived', name), 'utf8')
  assert.match(text, /^column: cancelled$/m)
  assert.doesNotMatch(text, /^blocker-probe:/m)
  assert.doesNotMatch(text, /^blocker-holds-if:/m)
})
test('two card refs: the probe asks about the parked card itself, the doctor accepts it, and clearing removes it', () => {
  card(DEP, { column: 'dev' })
  card(DEP2, { column: 'dev' })
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, TRDD-${DEP2}]`])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'blocker-probe'), PROBE_ALL(CARD))
  assert.equal(field(CARD, 'blocker-holds-if'), HOLDS_ALL(CARD))
  const out = probeLint()
  assert.ok(!out.includes(CARD), `the doctor still flags the card: ${out}`)
  assert.equal(cli(['move', CARD, 'todo', '--clear-blocker']).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), undefined)
  assert.equal(field(CARD, 'blocker-holds-if'), undefined)
})

test('the probe for several refs, run as written, holds until every blocker is done, and holds when it cannot tell', () => {
  card(DEP, { column: 'dev' })
  card(DEP2, { column: 'dev' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, TRDD-${DEP2}]`]).status, 0)
  const argv = field(CARD, 'blocker-probe').split(' ')
  assert.equal(argv.shift(), 'trddgrep')
  const re = new RegExp(field(CARD, 'blocker-holds-if').replace(/^not-match:/, ''))
  const holds = () => !re.test(cli(argv).stdout)
  assert.ok(holds(), 'both open')
  const put = (id, column) => fs.writeFileSync(fileOf(id), fs.readFileSync(fileOf(id), 'utf8').replace(/^column: .*$/m, `column: ${column}`))
  put(DEP, 'complete')
  assert.ok(holds(), 'one of two done')
  // An older trddgrep on the PATH ignores the id and lints the whole board: the finding of another card must not end this block.
  card('FFFF0004', { column: 'blocked', blockedBy: `[TRDD-${DEP}]`, extra: ['pre-block-column: todo'] })
  const board = cli(argv.filter((arg) => arg !== CARD)).stdout
  assert.match(board, /BLOCKER-RELEASED\tFFFF0004\t/, 'control: another card of the board is released')
  assert.ok(!re.test(board), 'the released card is not this one')
  for (const column of ['failed', 'blocked', 'cancelled', 'superseded']) {
    put(DEP2, column)
    assert.ok(holds(), `the second ${column}`)
  }
  put(DEP2, 'published')
  assert.ok(!holds(), 'all done: the block is over')
  fs.rmSync(fileOf(DEP2))
  assert.ok(holds(), 'a blocker that is gone is not a finished one')
  fs.rmSync(fileOf(CARD))
  assert.ok(!re.test(cli(argv).stdout), 'a failed probe prints nothing that releases')
})

test('a gh: ref: parked as today, no probe fields written', () => {
  card(CARD, { column: 'todo' })
  const r = cli(['set', CARD, 'blocked-by', '[gh:Emasoft/some-repo#12]'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'blocked')
  assert.equal(field(CARD, 'blocker-probe'), undefined)
  assert.equal(field(CARD, 'blocker-holds-if'), undefined)
})

test('clearing the blocker (move back with --clear-blocker) removes both probe fields', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`]).status, 0)
  assert.ok(field(CARD, 'blocker-probe'))
  const r = cli(['move', CARD, 'todo', '--clear-blocker'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(field(CARD, 'column'), 'todo')
  assert.equal(field(CARD, 'blocker-probe'), undefined)
  assert.equal(field(CARD, 'blocker-holds-if'), undefined)
})

test('a card that already carries its own probe fields keeps them on park and on clear', () => {
  card(DEP, { column: 'dev' })
  card(CARD, { column: 'todo', extra: ['blocker-probe: ./check.sh', 'blocker-holds-if: exit-0'] })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), './check.sh')
  assert.equal(field(CARD, 'blocker-holds-if'), 'exit-0')
  assert.equal(cli(['move', CARD, 'todo', '--clear-blocker']).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), './check.sh')
  assert.equal(field(CARD, 'blocker-holds-if'), 'exit-0')
})

test('set blocked-by on an already blocked card keeps the auto probe on the NEW blocker, changes it for several refs, and drops it for an issue', () => {
  card(DEP, { column: 'dev' })
  card(DEP2, { column: 'dev' })
  card(CARD, { column: 'todo' })
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}]`]).status, 0)
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP2}]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), PROBE(DEP2))
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, TRDD-${DEP2}]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), PROBE_ALL(CARD))
  assert.equal(field(CARD, 'blocker-holds-if'), HOLDS_ALL(CARD))
  assert.equal(cli(['set', CARD, 'blocked-by', `[TRDD-${DEP}, gh:Emasoft/some-repo#12]`]).status, 0)
  assert.equal(field(CARD, 'blocker-probe'), undefined)
  assert.equal(field(CARD, 'blocker-holds-if'), undefined)
})
