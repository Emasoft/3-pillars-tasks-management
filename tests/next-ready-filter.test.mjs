// TRDD-G16IRDB1: `next` is the agent work queue, so it must not list a card the agent cannot move.
// backburner (not yet approved), design_human_review and human_review (the USER's columns) and an approval card whose
// min-approval-requirement is `user` (the owner decides) stay out; design, todo and an approval card with
// min-approval-requirement none stay in (the main agent expands design in place and approves inside its mandate).
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME, once through the index path and once with --no-index.
// No Node 22-26 => FAIL loudly, never skip.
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

function card(id, column, minApproval = 'none') {
  return [
    '---', `trdd-id: ${id}`, `title: probe ${id}`, `column: ${column}`, 'status: tasked',
    'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', `min-approval-requirement: ${minApproval}`,
    'parent-trdd: null', 'npt: []', 'eht: []', 'blocked-by: []', 'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [ ] one', '',
  ].join('\n')
}
function put(id, column, minApproval) {
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261104_100000+0100-${id}-probe.md`), card(id, column, minApproval))
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** The ids `next` lists, from the `ID P<n> column unblocks N title` rows. */
const listed = (stdout) => [...stdout.matchAll(/^\s+([0-9A-Z]{8})\s+P\S+\s+\S+\s+unblocks \d+/gm)].map((m) => m[1]).sort()

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'next-ready-filter-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

for (const mode of [[], ['--no-index']]) {
  test(`next ${mode.join(' ') || '(index path)'}: backburner, design_human_review, human_review and an approval+user card are absent; design, todo and approval+none are listed`, () => {
    put('BBRN0001', 'backburner')
    put('DHRV0001', 'design_human_review')
    put('HRVW0001', 'human_review')
    put('APRU0001', 'approval', 'user')
    put('DSGN0001', 'design')
    put('TODO0001', 'todo')
    put('APRN0001', 'approval', 'none')
    const r = cli([...mode, 'next', '--limit', '0'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.deepEqual(listed(r.stdout), ['APRN0001', 'DSGN0001', 'TODO0001'], r.stdout)
  })
}
