// TRDD-Z3M0IOWY: a title that YAML reads as a number or a boolean is refused by `new` and `set`, so typed readers
// never get a non-string title. Runs the BUILT CLI under a fake HOME and a mktemp corpus.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'title-scalar-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const cli = (args) => spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
const cards = () => fs.readdirSync(path.join(DD, 'tasks'))
const mint = (title) => cli(['new', '--title', title, '--task-type', 'bugfix', '--author', 'main-agent@design', '--assignee', 'main-agent@design', '--min-approval', 'none', '--body', 'x'])

test('new refuses a title YAML reads as a number or boolean, and writes nothing', () => {
  for (const title of ['123', 'true', '1.5']) {
    const r = mint(title)
    assert.notEqual(r.status, 0, `${title}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, /does not survive the header round trip/, title)
    assert.deepEqual(cards(), [], title)
  }
  const ok = mint('123 fixes')
  assert.equal(ok.status, 0, ok.stderr)
})

test('set title refuses a number and leaves the card byte-identical', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8')
  const r = cli(['set', name.split('-')[2], 'title', '123'])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /refusing title for/)
  assert.deepEqual(cards(), [name])
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})
