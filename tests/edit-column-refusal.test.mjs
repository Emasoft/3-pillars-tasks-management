// TRDD-QY8C91GH (owner golden rule 82): `trddgrep edit` must not change the frontmatter `column:` value. Before, `edit <id>
// --at-line 4 --expect "column: backburner" --replace "column: dev"` exited 0 and moved the card with no npt gate, no completion
// gate and no zone move — the bypass of `move` that `set <id> column ...` already refuses.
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
const ID = 'EEEE0001'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-column-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  fs.writeFileSync(file(), [
    '---', `trdd-id: ${ID}`, 'title: edit column probe', 'column: backburner',
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${ID} probe`, '', 'the column: word in a body line is only prose', '',
  ].join('\n'))
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function file() { return path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${ID}-probe.md`) }
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const lineOf = (text) => fs.readFileSync(file(), 'utf8').split('\n').indexOf(text) + 1
const column = () => fs.readFileSync(file(), 'utf8').match(/^column: (.*)$/m)[1]

test('edit that changes the column: value refuses like set does, and writes nothing', () => {
  const before = fs.readFileSync(file(), 'utf8')
  const r = cli(['edit', ID, '--at-line', String(lineOf('column: backburner')), '--expect', 'column: backburner', '--replace', 'column: dev'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('refusing to set `column:` directly'), r.stderr)
  assert.ok(r.stderr.includes('move <id> <column>'), r.stderr)
  assert.equal(fs.readFileSync(file(), 'utf8'), before, 'a refused edit wrote')
})

test('edit that deletes the column: line refuses and writes nothing', () => {
  const before = fs.readFileSync(file(), 'utf8')
  const r = cli(['edit', ID, '--at-line', String(lineOf('column: backburner')), '--expect', 'column: backburner', '--replace', 'status: tasked'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('refusing to set `column:` directly'), r.stderr)
  assert.equal(fs.readFileSync(file(), 'utf8'), before, 'a refused edit wrote')
})

test('edit of another frontmatter field passes and leaves the column alone', () => {
  const r = cli(['edit', ID, '--at-line', String(lineOf('task-type: feature')), '--expect', 'task-type: feature', '--replace', 'task-type: bugfix'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.ok(fs.readFileSync(file(), 'utf8').includes('task-type: bugfix'))
  assert.equal(column(), 'backburner')
})

test('edit of a body line that merely contains the word column passes', () => {
  const r = cli(['edit', ID, '--at-line', String(lineOf('the column: word in a body line is only prose')), '--expect', 'the column: word in a body line is only prose', '--replace', 'the column: word in a body line, edited'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.ok(fs.readFileSync(file(), 'utf8').includes('the column: word in a body line, edited'))
})

test('edit that leaves the column value unchanged (spacing only) still works', () => {
  const r = cli(['edit', ID, '--at-line', String(lineOf('column: backburner')), '--expect', 'column: backburner', '--replace', 'column:   backburner'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(column().trim(), 'backburner')
})

test('edit that adds a second column: line is refused, so a duplicate cannot open the repair exemption (two-step bypass)', () => {
  const before = fs.readFileSync(file(), 'utf8')
  const r = cli(['edit', ID, '--at-line', String(lineOf('release-via: publish')), '--expect', 'release-via: publish', '--replace', 'column: backburner'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('refusing to set `column:` directly'), r.stderr)
  assert.equal(fs.readFileSync(file(), 'utf8'), before, 'a refused edit wrote')
})

test('edit that repairs a header already carrying two column: lines still works (the only repair route)', () => {
  fs.writeFileSync(file(), fs.readFileSync(file(), 'utf8').replace('release-via: publish', 'column: dev'))
  const r = cli(['edit', ID, '--at-line', String(lineOf('column: dev')), '--expect', 'column: dev', '--replace', 'release-via: publish'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(fs.readFileSync(file(), 'utf8').split('\n').filter((l) => l.startsWith('column:')).length, 1)
})
