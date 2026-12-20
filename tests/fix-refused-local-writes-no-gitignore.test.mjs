// TRDD-1X5MAUMW: a header-guard-refused `fix` of a LOCAL card (no _localscope suffix yet) must not append the ignore line to
// .gitignore. The append used to run while the rename was planned, before the guard could refuse the card.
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
const IGNORE_LINE = '**/design/**/*_localscope.md'
let T, PROJ, DD

const cli = (args) => spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { cwd: PROJ, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
const out = (r) => `${r.stdout}${r.stderr}`
const HEADER = (fence) => [
  '---', 'trdd-id: ABCD1234', 'title: probe card', fence, 'column: todo', 'status: tasked',
  'created: 2026-12-20T10:00:00+0100', 'updated: 2026-12-20T10:00:00+0100', 'current-owner: user', 'created-by: user',
  'task-type: bugfix', 'min-approval-requirement: none', '---', '', '# probe card', '',
].join('\n')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-refused-local-'))
  PROJ = path.join(T, 'proj')
  DD = path.join(PROJ, '.claude', 'local', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  spawnSync('git', ['-C', PROJ, 'init', '-q'])
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const cardName = 'TRDD-20261220_100000+0100-ABCD1234-probe-card.md'

test('a refused fix of a local card without the suffix writes no .gitignore and does not rename it', () => {
  fs.writeFileSync(path.join(DD, 'tasks', cardName), HEADER('--- x'))
  const r = cli(['fix', 'ABCD1234'])
  assert.equal(r.status, 2, out(r))
  assert.equal(fs.existsSync(path.join(PROJ, '.gitignore')), false, 'the refused fix left a .gitignore behind')
  assert.deepEqual(fs.readdirSync(path.join(DD, 'tasks')), [cardName])
})

test('control: a fix the guard accepts still renames the card and appends the ignore line', () => {
  fs.writeFileSync(path.join(DD, 'tasks', cardName), HEADER('priority: 1'))
  const r = cli(['fix', 'ABCD1234'])
  assert.equal(r.status, 0, out(r))
  assert.ok(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8').includes(IGNORE_LINE))
  assert.deepEqual(fs.readdirSync(path.join(DD, 'tasks')), [cardName.replace(/\.md$/, '_localscope.md')])
})
