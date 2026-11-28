// TRDD-I9WKZKLN: one id with two copies in one corpus. `next` listed every copy that passed its zone and column filter,
// while its blocker check (`isDone`) and the id lookup behind `show` use only the LAST copy in walk order (zones
// proposals, tasks, archived; then file names; design/specs/kanbangrep/cross-corpus.md section 3). So one id read as
// `todo` in `next` and as `complete` in `show` in the same run. The fix keeps one row per id, from that same last copy.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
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
let T, DD

function card(id, column, title, npt = []) {
  return [
    '---', `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`, 'status: tasked',
    'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'parent-trdd: null', `npt: [${npt.join(', ')}]`, 'eht: []', 'blocked-by: []', 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [ ] one', '',
  ].join('\n')
}
function put(zone, name, text) {
  fs.mkdirSync(path.join(DD, zone), { recursive: true })
  fs.writeFileSync(path.join(DD, zone, name), text)
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** The `next` rows of one id: [column, title] per row. */
const rows = (stdout, id) => [...stdout.matchAll(new RegExp(`^\\s+${id}\\s+P\\S+\\s+(\\S+)\\s+unblocks \\d+\\s+(.*)$`, 'gm'))].map((m) => [m[1], m[2].trim()])

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'next-duplicate-id-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('next: an id with a tasks/ todo copy and an archived/ complete copy shows no row, and its dependent is READY', () => {
  put('tasks', 'TRDD-20261104_100000+0100-DUPX0001-probe.md', card('DUPX0001', 'todo', 'tasks copy of x'))
  put('archived', 'TRDD-20261104_100000+0100-DUPX0001-probe.md', card('DUPX0001', 'complete', 'archived copy of x'))
  put('tasks', 'TRDD-20261104_100000+0100-DEPZ0001-probe.md', card('DEPZ0001', 'todo', 'waits on x', ['TRDD-DUPX0001']))
  const show = cli(['show', 'DUPX0001', '--json'])
  assert.equal(show.status, 0, show.stdout + show.stderr)
  assert.equal(JSON.parse(show.stdout).column, 'complete', show.stdout)
  const r = cli(['next', '--limit', '0'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(rows(r.stdout, 'DUPX0001'), [], r.stdout)
  assert.deepEqual(rows(r.stdout, 'DEPZ0001'), [['todo', 'waits on x']], r.stdout)
})

test('next: an id with two tasks/ todo copies shows exactly one row, from the copy `show` prints', () => {
  put('tasks', 'TRDD-20261104_100000+0100-DUPY0001-a.md', card('DUPY0001', 'todo', 'copy a of y'))
  put('tasks', 'TRDD-20261104_100000+0100-DUPY0001-b.md', card('DUPY0001', 'todo', 'copy b of y'))
  const show = cli(['show', 'DUPY0001', '--json'])
  assert.equal(show.status, 0, show.stdout + show.stderr)
  const shown = JSON.parse(show.stdout)
  // The last file name in walk order wins the lookup: the -b copy.
  assert.equal(shown.title, 'copy b of y', show.stdout)
  const r = cli(['next', '--limit', '0'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(rows(r.stdout, 'DUPY0001'), [[shown.column, shown.title]], r.stdout)
})