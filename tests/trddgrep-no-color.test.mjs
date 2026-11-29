// trddgrep colours its human output only for a person at a terminal: a pipe, a test spawn or NO_COLOR gets clean bytes
// (TRDD-YTMZIMXM, the NO_COLOR box). Before the fix its palette C (src/scripts/trddgrep.mjs) coloured unconditionally, while
// src/lib/pillar/cli.ts already gated prrdgrep and specgrep on isTTY and NO_COLOR. Runs the BUILT CLI (bin/lib/trddgrep.mjs)
// over a scratch corpus under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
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
const ESC = '\x1b'
let T, DD

/** The env of a run: a fake HOME, and NO_COLOR set or removed as the case asks. */
function envFor(noColor) {
  const env = { ...process.env, HOME: T }
  delete env.NO_COLOR
  delete env.FORCE_COLOR
  if (noColor) env.NO_COLOR = '1'
  return env
}

/** A card with an assignee but no min-approval-requirement: lint reports it, so lint has a finding to colour. */
function putCard(id) {
  const lines = [
    '---', `trdd-id: ${id}`, `title: fixture ${id}`, 'column: todo', 'status: tasked',
    'created: 2026-11-29T12:00:00+0100', 'updated: 2026-11-29T12:00:00+0100', 'current-owner: user', 'assignee: user', 'task-type: bugfix',
    '---', '', `# fixture ${id}`, '',
  ]
  fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261129_120000+0100-${id}-fixture.md`), lines.join('\n'))
}

const VERBS = [['board'], ['show', 'NC000001'], ['lint'], ['fix', 'NC000001', '--dry-run']]

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'no-color-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  putCard('NC000001')
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test('a non-TTY stdout gets no ANSI codes, with or without NO_COLOR', () => {
  for (const noColor of [false, true]) {
    for (const args of VERBS) {
      const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: envFor(noColor) })
      assert.notEqual(r.status, 2, `${args.join(' ')} could not run: ${r.stdout}${r.stderr}`)
      const label = `${args.join(' ')} (NO_COLOR ${noColor ? 'set' : 'unset'})`
      assert.ok(!r.stdout.includes(ESC), `ESC byte on stdout of ${label}:\n${JSON.stringify(r.stdout)}`)
      assert.ok(!r.stderr.includes(ESC), `ESC byte on stderr of ${label}:\n${JSON.stringify(r.stderr)}`)
    }
  }
})

/** Runs trddgrep with a pseudo-terminal as stdout, through Python's pty.spawn. WHY not script(1): under spawnSync its stdin
 * is a pipe, and macOS script then stopped with "tcgetattr/ioctl: Operation not supported on socket" before trddgrep ran;
 * pty.spawn catches that error and runs the command anyway (checked 2026-11-29 on macOS: a child saw isTTY=true). */
function onTty(args, noColor) {
  const argv = [NODE, DIST, '--design-dir', DD, ...args]
  return spawnSync('python3', ['-I', '-c', 'import pty, sys; pty.spawn(sys.argv[1:])', ...argv], { encoding: 'utf8', env: envFor(noColor) })
}

test('a TTY stdout is coloured, and NO_COLOR turns the colour off', { skip: process.platform === 'win32' ? 'no pty.spawn on Windows' : false }, () => {
  for (const args of [['board'], ['lint']]) {
    const coloured = onTty(args, false)
    assert.ok(coloured.stdout.includes(ESC), `${args.join(' ')} on a TTY printed no colour (positive control):\n${JSON.stringify(coloured.stdout)}${coloured.stderr}`)
    const plain = onTty(args, true)
    assert.ok(plain.stdout.length > 0, `${args.join(' ')} on a TTY with NO_COLOR printed nothing: ${plain.stderr}`)
    assert.ok(!plain.stdout.includes(ESC), `${args.join(' ')} on a TTY with NO_COLOR set printed colour:\n${JSON.stringify(plain.stdout)}`)
  }
})
