// TRDD-29ZW792X: every move kind writes the caller's reason to the card's Approval log with exactly one period at its end.
// Before, a column move wrote the reason with no period, and an archive wrote "<reason>." after a reason that already ended
// in "." (so ".."). The test runs each move kind twice on a fresh card: reason "done here." and reason "done here", and
// asserts the reason line reads "done here." followed by end of line or " Cleared…" (a space after the period).
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly, never skip.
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
const BASE = 'done here'
const SUCCESSOR = 'MVSUCC01'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'move-reason-period-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['proposals', 'tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  writeCard(SUCCESSOR, 'tasks', 'todo')
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

/** One valid card in a zone and column. */
function writeCard(id, zone, column, blockedBy = '[]') {
  const lines = [
    '---', `trdd-id: ${id}`, 'title: move reason probe', `column: ${column}`,
    'created: 2026-11-19T10:00:00+0100', 'updated: 2026-11-19T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'implementation-commits: []', 'created-by: main', `blocked-by: ${blockedBy}`, '---', '', `# TRDD-${id} probe`, '',
    '## Done when', '- [x] item 1', '',
  ]
  fs.writeFileSync(path.join(DD, zone, `TRDD-20261119_100000+0100-${id}-probe.md`), lines.join('\n'))
}

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

/** Where the card with this id sits now: its zone folder and file. */
function locate(id) {
  for (const zone of ['proposals', 'tasks', 'archived']) {
    const hit = fs.readdirSync(path.join(DD, zone)).find((f) => f.includes(`-${id}-`))
    if (hit) return { zone, file: path.join(DD, zone, hit) }
  }
  return null
}

/** The Approval log line that carries the reason. */
function reasonLine(text) { return text.split('\n').find((l) => l.startsWith('- ') && l.includes(BASE)) }

/** Exactly one period after the reason: the text after it is "." then end of line, or "." then " Cleared…". */
function assertOnePeriod(line, label) {
  assert.ok(line, `${label}: no Approval log line carries the reason`)
  const after = line.slice(line.indexOf(BASE) + BASE.length)
  assert.match(after, /^\.( Cleared.*)?$/, `${label}: text after the reason is ${JSON.stringify(after)} in ${JSON.stringify(line)}`)
}

// Each move kind: a card that starts in `zone`/`column`, the CLI args for it, and the zone it must end in.
// The id is 7 characters; the variant suffix (A = reason "done here.", B = reason "done here") makes it 8.
const KINDS = [
  { name: 'column move in place, no approver (design_ai_review -> todo)', id: 'MVCOLBK', zone: 'tasks', column: 'design_ai_review', dest: 'tasks',
    args: (id, r) => ['move', id, 'todo', '--reason', r] },
  { name: 'column move in place, with approver (design_ai_review -> todo)', id: 'MVCOLAP', zone: 'tasks', column: 'design_ai_review', dest: 'tasks',
    args: (id, r) => ['move', id, 'todo', '--approver', 'user', '--reason', r] },
  { name: 'move to complete (archives)', id: 'MVCOMPL', zone: 'tasks', column: 'human_review', dest: 'archived',
    args: (id, r) => ['move', id, 'complete', '--approver', 'user', '--reason', r] },
  { name: 'move to cancelled (archives)', id: 'MVCANCL', zone: 'tasks', column: 'todo', dest: 'archived',
    args: (id, r) => ['move', id, 'cancelled', '--approver', 'user', '--reason', r] },
  { name: 'move to superseded (archives)', id: 'MVSUPSD', zone: 'tasks', column: 'todo', dest: 'archived',
    args: (id, r) => ['move', id, 'superseded', '--superseded-by', SUCCESSOR, '--approver', 'user', '--reason', r] },
  { name: 'archive as-is (failed)', id: 'MVARCHV', zone: 'tasks', column: 'failed', dest: 'archived',
    args: (id, r) => ['archive', id, '--approver', 'user', '--reason', r] },
  { name: 'promote proposal to planned', id: 'MVPROMO', zone: 'proposals', column: 'proposal', dest: 'tasks',
    args: (id, r) => ['move', id, 'planned', '--approver', 'user', '--reason', r] },
  { name: 'refuse proposal', id: 'MVREFUS', zone: 'proposals', column: 'proposal', dest: 'proposals',
    args: (id, r) => ['move', id, 'refused', '--approver', 'user', '--reason', r] },
  // The blocked-by ref names the successor card (open, not archived), so the move needs --clear-blocker: the Cleared suffix joins the reason.
  { name: 'column move with --clear-blocker (blocked -> backburner)', id: 'MVCLRBK', zone: 'tasks', column: 'blocked', dest: 'tasks',
    blockedBy: `[${SUCCESSOR}]`,
    args: (id, r) => ['move', id, 'backburner', '--clear-blocker', '--reason', r] },
  { name: 're-propose a refused proposal (refused -> proposal)', id: 'MVREPRO', zone: 'proposals', column: 'refused', dest: 'proposals',
    args: (id, r) => ['move', id, 'proposal', '--reason', r] },
]

for (const kind of KINDS) {
  for (const [suffix, reason] of [['A', `${BASE}.`], ['B', BASE]]) {
    test(`${kind.name}, reason ${JSON.stringify(reason)}: the Approval log reason ends with exactly one period`, () => {
      const id = `${kind.id}${suffix}`
      writeCard(id, kind.zone, kind.column, kind.blockedBy)
      const r = cli(kind.args(id, reason))
      assert.equal(r.status, 0, `${kind.name} ${id}: ${r.stdout}${r.stderr}`)
      const found = locate(id)
      assert.ok(found, `${kind.name} ${id}: card not found after the move`)
      assert.equal(found.zone, kind.dest, `${kind.name} ${id}: card in ${found.zone}/, expected ${kind.dest}/`)
      assertOnePeriod(reasonLine(fs.readFileSync(found.file, 'utf8')), `${kind.name} reason ${JSON.stringify(reason)}`)
    })
  }
}

// The rule: a reason that does not already end in "." gets exactly one period appended, whatever its last mark, so "why?" becomes "why?.".
for (const reason of ['why?', 'why!']) {
  test(`column move in place, reason ${JSON.stringify(reason)}: the Approval log appends exactly one period`, () => {
    const id = reason.endsWith('?') ? 'MVQUESTQ' : 'MVQUESTE'
    writeCard(id, 'tasks', 'design_ai_review')
    const r = cli(['move', id, 'todo', '--reason', reason])
    assert.equal(r.status, 0, `${id}: ${r.stdout}${r.stderr}`)
    const found = locate(id)
    assert.equal(found.zone, 'tasks', `${id}: card in ${found.zone}/, expected tasks/`)
    const line = fs.readFileSync(found.file, 'utf8').split('\n').find((l) => l.startsWith('- ') && l.includes(reason))
    assert.ok(line?.endsWith(` ${reason}.`), `${id}: reason line is ${JSON.stringify(line)}, expected it to end with ${JSON.stringify(` ${reason}.`)}`)
  })
}
