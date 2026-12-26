// C1 (TRDD-G8X0AJ8X): `index-verify --all` must verify ONE index once when one corpus is reached by two spellings.
// WHY these fixtures: corpora under the temp roots are never registered (C2), so a /tmp probe never puts a registry entry
// (stored under the realpath) beside an as-typed --design-dir. Fixtures live in the gitignored build/ instead, as in
// registry.test.mjs (not in a *_dev folder: TRDD-44VKC4GW). Runs the BUILT CLI under a Node 22-26; no such Node => FAIL, never skip.
import { test as nodeTest, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const BASE = path.join(ROOT, 'build')
// WHY (TRDD-T22R5QOK): the registry refuses a corpus under a temp root. When this checkout lies under one, a case that needs
// a registered corpus cannot work, and is skipped with this reason.
const underTemp = (dir) => [os.tmpdir(), '/tmp'].some((t) => fs.existsSync(t) && (dir + path.sep).startsWith(fs.realpathSync(t) + path.sep))
const NO_REGISTRY = underTemp(path.join(fs.realpathSync(ROOT), 'build')) && `build/ of this checkout lies under a temp folder, where no corpus is registered: ${ROOT}`
const test = (name, fn) => nodeTest(name, { skip: NO_REGISTRY }, fn)
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T

function putCard(designDir, id) {
  fs.mkdirSync(path.join(designDir, 'tasks'), { recursive: true })
  const card = [
    '---', `trdd-id: ${id}`, 'title: spelling probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'task-type: feature', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
  fs.writeFileSync(path.join(designDir, 'tasks', `TRDD-20261023_130000+0200-${id}-probe.md`), card)
}
// The USER root comes from HOME alone (no PILLARS_USER_DESIGN_DIR), so a symlinked HOME reaches it by a second spelling.
function cli(args, home) {
  const env = { ...process.env, HOME: home, NO_COLOR: '1' }
  delete env.PILLARS_USER_DESIGN_DIR
  const r = spawnSync(NODE, [CLI, ...args], { encoding: 'utf8', env })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  return { ...r, out: r.stdout.replace(/\x1b\[[0-9;]*m/g, '') }
}
const readReg = (realHome) => JSON.parse(fs.readFileSync(path.join(realHome, '.claude', '3-pillars', 'corpora.json'), 'utf8'))
const count = (out, re) => out.split('\n').filter((l) => re.test(l)).length

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  fs.mkdirSync(BASE, { recursive: true })
  T = fs.realpathSync(fs.mkdtempSync(path.join(BASE, 'spellings-')))
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test('a PROJECT corpus registered under its realpath and swept by a symlinked --design-dir is verified once', () => {
  const home = path.join(T, 'home')
  fs.mkdirSync(home)
  const proj = path.join(T, 'proj', 'design')
  putCard(proj, 'AAAA1111')
  fs.symlinkSync(path.join(T, 'proj'), path.join(T, 'projlink'))
  assert.equal(cli(['--design-dir', proj, 'board'], home).status, 0) // first sight registers it and builds its index
  assert.deepEqual(Object.keys(readReg(home).corpora), [proj])
  const r = cli(['index-verify', '--all', '--design-dir', path.join(T, 'projlink', 'design')], home)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(count(r.out, /^\s+project_scope_index_3ps\.db: ok$/), 1, r.out)
  assert.match(r.out, /^1 index\(es\) under /m)
})

test('the USER index is listed once when HOME itself is a symlink and the USER root was registered by both spellings', () => {
  const realHome = path.join(T, 'realhome')
  const linkHome = path.join(T, 'linkhome')
  fs.mkdirSync(realHome)
  fs.symlinkSync(realHome, linkHome)
  putCard(path.join(realHome, '.claude', '3-pillars', 'design'), 'UUUU1111')
  for (const d of [path.join(linkHome, '.claude', '3-pillars', 'design'), path.join(realHome, '.claude', '3-pillars', 'design')]) {
    assert.equal(cli(['--design-dir', d, 'board'], linkHome).status, 0)
  }
  const reg = readReg(realHome).corpora
  assert.deepEqual(Object.values(reg).map((e) => e.scope), ['user'])
  for (const home of [linkHome, realHome]) {
    // --design-dir names the USER root by this HOME's spelling: without it the corpus is <cwd>/design, the real repo's.
    const r = cli(['index-verify', '--all', '--design-dir', path.join(home, '.claude', '3-pillars', 'design')], home)
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.equal(count(r.out, /^\s+user_scope_index_3ps\.db: ok$/), 1, r.out)
    assert.match(r.out, /^1 index\(es\) under /m)
  }
})
