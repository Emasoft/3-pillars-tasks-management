// TRDD-1XHRBNVU: a FAILED `git status` must make the freshness check stat every file, never trust staged shas.
// Seeding: a real `git` wrapper first on PATH that execs the real git for everything except `status`, which
// exits 1. A corrupt .git/index cannot seed this: it breaks `git ls-files` too, so the defect path is never reached.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
// Resolved BEFORE any PATH change, so the wrapper can exec the real binary.
const REAL_GIT = spawnSync('bash', ['-c', 'command -v git'], { encoding: 'utf8' }).stdout.trim()
let T

function run(cmd, args, cwd) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, HOME: T } })
  assert.equal(r.status, 0, `${cmd} ${args.join(' ')}: ${r.stdout}${r.stderr}`)
}
function cli(designDir, args, extraPath) {
  const env = { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' }
  if (extraPath) env.PATH = `${extraPath}:${process.env.PATH}`
  return spawnSync(NODE, [CLI, '--design-dir', designDir, ...args], { encoding: 'utf8', env })
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  assert.ok(REAL_GIT, 'no git on PATH: this test must not be skipped')
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'freshness-git-status-')))
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test('a failed git status re-indexes a card edited in the working tree instead of trusting its staged sha', () => {
  const repo = path.join(T, 'proj')
  const design = path.join(repo, 'design')
  const tasks = path.join(design, 'tasks')
  fs.mkdirSync(tasks, { recursive: true })
  const card = path.join(tasks, 'TRDD-20261104_100000+0100-GGGG7777-probe.md')
  fs.writeFileSync(card, [
    '---', 'trdd-id: GGGG7777', 'title: freshness probe', 'column: backburner',
    'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', '# TRDD-GGGG7777 probe', '', 'original body', '',
  ].join('\n'))
  run(REAL_GIT, ['init', '-q'], repo)
  run(REAL_GIT, ['add', card], repo)
  run(REAL_GIT, ['-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-q', '-m', 'probe'], repo)

  // Build the index with the REAL git, so the card is recorded under its git:<blob-sha> identity.
  // `board` answers from the index (titles are indexed; a pattern search greps bodies live and would not discriminate).
  const first = cli(design, ['board'])
  assert.equal(first.status, 0, first.stdout + first.stderr)
  assert.doesNotMatch(first.stderr, /falling back to the corpus walk/, 'the index must be built: ' + first.stderr)
  assert.match(first.stdout, /freshness probe/, first.stdout + first.stderr)
  assert.doesNotMatch(first.stderr, /git status failed/, 'a working git status must not warn: ' + first.stderr)

  // Edit the title in the working tree, unstaged: the staged blob sha is now NOT what is on disk.
  fs.writeFileSync(card, fs.readFileSync(card, 'utf8').replace('title: freshness probe', 'title: freshness zebraquokka'))

  const bin = path.join(T, 'bin')
  fs.mkdirSync(bin)
  fs.writeFileSync(path.join(bin, 'git'), [
    '#!/bin/bash',
    '# Fails ONLY status (it is not argv 1: the call is git --no-optional-locks status ...); all else is real git.',
    'for a in "$@"; do [ "$a" = status ] && exit 1; done',
    `exec "${REAL_GIT}" "$@"`, '',
  ].join('\n'), { mode: 0o755 })
  const probe = spawnSync('git', ['--no-optional-locks', 'status'], { cwd: repo, env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } })
  assert.notEqual(probe.status, 0, 'the wrapper must make git status fail')

  const r = cli(design, ['board'], bin)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stderr, /falling back to the corpus walk/, 'the INDEX must answer, or the test proves nothing')
  assert.match(r.stdout, /zebraquokka/, 'the edited card must be re-indexed, not served stale: ' + r.stdout + r.stderr)
  // The fallback must be VISIBLE (fail-fast rule): one stderr line, never on stdout.
  assert.match(r.stderr, /\[PillarFreshness\] git status failed \(exit 1\); identifying files by stat/, 'the stat fallback must be announced on stderr: ' + r.stderr)
  assert.doesNotMatch(r.stdout, /git status failed/, 'the warning must not reach stdout')
})
