// TRDD-1WZMAA99: the hook ended on a clean scan before it reached the secrets shield. Runs the real git-hooks/pre-commit in a
// throwaway repository, with a scanner and a shield whose exit codes the case sets.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const HOOK = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'git-hooks', 'pre-commit')

function runHook(t, scan, shieldExit) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pre-commit-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const bin = path.join(dir, 'bin')
  const shield = path.join(dir, 'shield')
  const repo = path.join(dir, 'repo')
  fs.mkdirSync(bin)
  fs.mkdirSync(repo)
  fs.writeFileSync(path.join(bin, 'ubs'), `#!/bin/sh\necho "Critical: ${scan.critical}"\nexit ${scan.exit}\n`, { mode: 0o755 })
  fs.writeFileSync(shield, `#!/bin/sh\necho "shield ran" >&2\nexit ${shieldExit}\n`, { mode: 0o755 })
  fs.writeFileSync(path.join(repo, 'a.txt'), 'a\n')
  // WHY no GIT_ variable: when this file runs inside a git hook, they would point at the real repository.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('GIT_')))
  Object.assign(env, { PATH: `${bin}${path.delimiter}${process.env.PATH}`, THREEP_SHIELD_HOOK: shield, TMPDIR: dir })
  for (const args of [['init', '-q'], ['add', 'a.txt']]) assert.equal(spawnSync('git', args, { cwd: repo, env }).status, 0)
  const run = spawnSync(HOOK, [], { cwd: repo, env, encoding: 'utf8', timeout: 60_000 })
  return { status: run.status, shieldRan: run.stderr.includes('shield ran'), stderr: run.stderr }
}

test('a clean scan runs the secrets shield, and the shield decides', (t) => {
  const passed = runHook(t, { exit: 0, critical: 0 }, 0)
  assert.deepEqual([passed.status, passed.shieldRan], [0, true], passed.stderr)
  assert.match(passed.stderr, /UBS found no critical issue \(staged files: 1\)/)
  const refused = runHook(t, { exit: 0, critical: 0 }, 7)
  assert.deepEqual([refused.status, refused.shieldRan], [7, true], refused.stderr)
})

test('a scan with warnings only runs the shield too', (t) => {
  const run = runHook(t, { exit: 1, critical: 0 }, 7)
  assert.deepEqual([run.status, run.shieldRan], [7, true], run.stderr)
})

test('a critical finding refuses the commit, whatever the shield would say', (t) => {
  const run = runHook(t, { exit: 1, critical: 2 }, 0)
  assert.equal(run.status, 1, run.stderr)
  assert.match(run.stderr, /UBS found CRITICAL issues/)
})
