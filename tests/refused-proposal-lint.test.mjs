// Issue 70: lint called a refused proposal unapproved work, though it stood where the rules want it; a cancelled one had the same warning.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs, or $TRDDGREP_DIST for a build under test) on a scratch corpus.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const DIST = process.env.TRDDGREP_DIST || path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
let T, DD
const cli = (...args) => {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') } })
  return { status: r.status, out: r.stdout + r.stderr }
}
const warned = (id) => cli('validate').out.split('\n').some((l) => l.includes('APPROVAL-UNAPPROVED-IN-WORK-ZONE') && l.includes(id))

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLI cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'refused-proposal-'))
  DD = path.join(T, 'proj', 'design')
  for (const zone of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, zone), { recursive: true })
})
after(() => fs.rmSync(T, { recursive: true, force: true }))

// Who refuses or cancels a proposal does not approve it, whether the command names them or not (TRDD-1D8GNEJM).
for (const [column, ...approver] of [['refused', '--approver', 'user'], ['cancelled'], ['cancelled', '--approver', 'user']]) {
  test(`a proposal moved to ${[column, ...approver].join(' ')} is no unapproved work`, () => {
    const made = cli('new', '--title', `probe ${column}`, '--task-type', 'feature', '--author', 'user', '--min-approval', 'user', '--authority', 'none')
    assert.equal(made.status, 0, made.out)
    const id = /created (\w{8})/.exec(made.out)[1]
    const moved = cli('move', id, column, ...approver, '--reason', 'no')
    assert.equal(moved.status, 0, moved.out)
    const zone = column === 'refused' ? 'proposals' : 'archived'
    const file = fs.readdirSync(path.join(DD, zone)).find((n) => n.includes(id))
    assert.ok(file, `${id} is not in ${zone}`)
    const text = fs.readFileSync(path.join(DD, zone, file), 'utf8')
    assert.match(text, /^approved: false$/m)
    assert.doesNotMatch(text, /^approval-judge:/m)
    if (approver.length) assert.match(text, /^- .*\buser\b.*no\.$/m, 'the log names who ruled')
    assert.ok(!warned(id))
  })
}

// TRDD-MY723WF9: a refused proposal stays in proposals/ to be proposed again. `move <id> planned` approved it without that step.
test('a refused proposal is not approved until it is proposed again', () => {
  const made = cli('new', '--title', 'probe refused again', '--task-type', 'feature', '--author', 'user', '--min-approval', 'user', '--authority', 'none')
  assert.equal(made.status, 0, made.out)
  const id = /created (\w{8})/.exec(made.out)[1]
  assert.equal(cli('move', id, 'refused', '--approver', 'user', '--reason', 'not now').status, 0)
  const file = path.join(DD, 'proposals', fs.readdirSync(path.join(DD, 'proposals')).find((n) => n.includes(id)))
  const was = fs.readFileSync(file, 'utf8')
  for (const column of ['planned', 'dev']) {
    const r = cli('move', id, column, '--approver', 'user')
    assert.equal(r.status, 2, r.out)
    assert.match(r.out, new RegExp(`was refused.*move ${id} proposal`, 's'))
    assert.equal(fs.readFileSync(file, 'utf8'), was)
  }
  const again = cli('move', id, 'proposal')
  assert.equal(again.status, 0, again.out)
  const approved = cli('move', id, 'planned', '--approver', 'user')
  assert.equal(approved.status, 0, approved.out)
  const text = fs.readFileSync(path.join(DD, 'tasks', path.basename(file)), 'utf8')
  assert.match(text, /^approved: true$/m)
  assert.match(text, /^- .* — REFUSED by user .*not now\.$/m, 'the log keeps the refusal')
})

test('a card nobody approved is still reported in a working column and in a completed one', () => {
  for (const [id, zone, column] of [['WORKING1', 'tasks', 'dev'], ['FINISHED', 'archived', 'complete']]) {
    fs.writeFileSync(path.join(DD, zone, `TRDD-20261220_120000+0100-${id}-a.md`), ['---', `trdd-id: ${id}`, 'title: a card', `column: ${column}`,
      'min-approval-requirement: user', 'approved: false', '---', '', '# a card', ''].join('\n'))
    assert.ok(warned(id), column)
  }
})
