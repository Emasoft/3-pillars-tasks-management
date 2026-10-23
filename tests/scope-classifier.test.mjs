// C4 (TRDD-YBJCY913): scopeOfDesignDir classifies the real USER root (userDesignRoot()) as 'user'.
// Runs the BUILT CLI (dist/trddgrep.mjs): run `npm run build` first, or the test sees a stale bundle.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'trddgrep.mjs')
let tmp
let userRoot

function card(scope, id) {
  return [
    '---', `trdd-id: ${id}`, 'title: scope classifier probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature', `scope: ${scope}`,
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}

function put(root, id, body) {
  const dir = path.join(root, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261023_130000+0200-${id}-probe.md`)
  fs.writeFileSync(file, body)
  return file
}

function cli(args) {
  // HOME=tmp and --no-index keep every run off the real ~/.aimaestro, ~/.cache and ~/.claude state.
  return spawnSync(process.execPath, [CLI, ...args, '--no-index'], {
    encoding: 'utf8',
    env: { ...process.env, HOME: tmp, PILLARS_USER_DESIGN_DIR: userRoot, NO_COLOR: '1' },
  })
}

const lint = (root) => cli(['--design-dir', root, 'lint', '--rule', 'SCOPE-CONTRADICTS-PATH'])

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-classifier-'))
  userRoot = path.join(tmp, 'user-root', 'design')
})
after(() => fs.rmSync(tmp, { recursive: true, force: true }))

test('A: scope: user card in the real USER root is not flagged', () => {
  put(userRoot, 'AAAA1111', card('user', 'AAAA1111'))
  const r = lint(userRoot)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('B: scope: user card in a PROJECT corpus is flagged', () => {
  const proj = path.join(tmp, 'proj', 'design')
  put(proj, 'BBBB2222', card('user', 'BBBB2222'))
  const r = lint(proj)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('C: a card FILE path under the USER root classifies user (doctor repair call shape)', () => {
  const file = put(userRoot, 'DDDD4444', '# no frontmatter\nbody\n')
  const r = cli(['--design-dir', userRoot, 'fix', '--path', file])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(fs.readFileSync(file, 'utf8'), /^scope: user$/m)
})

test('D: a corpus nested under the USER root (sub/design) is classified on its own and flagged', () => {
  const nested = path.join(userRoot, 'sub', 'design')
  put(nested, 'CCCC3333', card('user', 'CCCC3333'))
  const r = lint(nested)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})
