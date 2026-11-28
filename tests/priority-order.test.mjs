// TRDD-60F1KFYY: `board` and `next` order cards by priority as a NUMBER (0 = highest), unprioritised last.
// Both sorts compared String(priority ?? 9) as TEXT, so P10 sorted before P2 and a card with no priority tied with
// P9 and kept its walk position ahead of it. The fixture's walk order (filename order) is the WRONG order on purpose:
// none, P9, P10, P2, P1 — the text sort printed P1 P10 P2 none P9; the fix prints P1 P2 P9 P10 none.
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
// [id, priority line or null]. Filename order = walk order = this array's order.
const CARDS = [['PRIO0001', null], ['PRIO0002', 9], ['PRIO0003', 10], ['PRIO0004', 2], ['PRIO0005', 1]]
const WANT = ['1', '2', '9', '10', '?']
let T, DD

function card(id, priority) {
  return [
    '---', `trdd-id: ${id}`, 'title: priority probe', 'column: todo', 'status: tasked',
    'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    ...(priority === null ? [] : [`priority: ${priority}`]),
    'parent-trdd: null', 'npt: []', 'eht: []', 'blocked-by: []', 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [ ] one', '',
  ].join('\n')
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** The P-labels of the probe cards, in printed order. */
const order = (stdout) => [...stdout.matchAll(/^\s+PRIO000\d\s+P(\S+)/gm)].map((m) => m[1])

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'priority-order-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const [id, p] of CARDS) fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261104_100000+0100-${id}-probe.md`), card(id, p))
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('board: priority sorts numerically (P1 P2 P9 P10), unprioritised last', () => {
  const r = cli(['board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(order(r.stdout), WANT, r.stdout)
})

test('next: with unblocks tied, priority sorts numerically (P1 P2 P9 P10), unprioritised last', () => {
  const r = cli(['next'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(order(r.stdout), WANT, r.stdout)
})
