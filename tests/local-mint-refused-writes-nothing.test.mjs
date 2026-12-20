// TRDD-2GSI4RTK: a refused `new --local` mint must leave nothing behind. It used to append the ignore line to .gitignore
// (and create the zone dir) before the title round trip refused the card, although the refusal says 'nothing written'.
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
let T, PROJ

const git = (...args) => spawnSync('git', ['-C', PROJ, ...args], { encoding: 'utf8' })
function cli(args) {
  const r = spawnSync(NODE, [DIST, ...args], { cwd: PROJ, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.ok(r.status !== null, `trddgrep did not run: ${r.error}`)
  return r
}
const out = (r) => `${r.stdout}${r.stderr}`

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'local-mint-refused-'))
  PROJ = path.join(T, 'proj')
  fs.mkdirSync(path.join(PROJ, 'design'), { recursive: true })
  git('init', '-q')
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('a local mint refused for its title writes no .gitignore and no zone folder', () => {
  const r = cli(['new', '--local', '--title', '123', '--task-type', 'docs', '--author', 'user'])
  assert.equal(r.status, 2, out(r))
  assert.match(out(r), /nothing written/)
  assert.equal(fs.existsSync(path.join(PROJ, '.gitignore')), false, 'the refused mint left a .gitignore behind')
  assert.equal(fs.existsSync(path.join(PROJ, 'design', 'tasks')), false, 'the refused mint left a zone folder behind')
})

test('control: a valid local mint still appends the ignore line and writes the card', () => {
  const r = cli(['new', '--local', '--title', 'valid local card', '--task-type', 'docs', '--author', 'user'])
  assert.equal(r.status, 0, out(r))
  assert.ok(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8').includes(IGNORE_LINE))
  const names = fs.readdirSync(path.join(PROJ, 'design', 'tasks'))
  assert.equal(names.length, 1)
  assert.match(names[0], /_localscope\.md$/)
})
