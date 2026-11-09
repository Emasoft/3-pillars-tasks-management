// TRDD-TJ5EON8O: no plugin verb may write under ~/.aimaestro. Measured before the fix (2026-11-09): a REFUSED
// `archive` under a resolvable AID_AUTH still wrote governance.json, governance.ledger.json and a fresh Ed25519
// keypair (host-keys/{public,private}.hex) into the fake HOME, because the identity decision ran INSIDE withTrddLock,
// past those writes. The refusal now fires before the lock, so the same run must leave the state dir byte-identical.
//
// Three arms, each able to fail for its own reason:
//   1. NEGATIVE — an ai-maestro identity is refused with the exact message, and $HOME/.aimaestro is untouched.
//   2. CONTROL  — the same corpus with AID_AUTH unset archives fine, so arm 1 cannot pass by the verb being broken.
//   3. SWEEP    — every other verb runs under the same identity and leaves $HOME/.aimaestro untouched.
//
// Runs the BUILT CLI (dist/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly.
//
// PLATFORM: the isolation is done by REDIRECTING the state roots, not by skipping. HOME, USERPROFILE, TMPDIR,
// TEMP, TMP and XDG_CACHE_HOME all point at the temp dir, so whichever one a platform reads resolves inside the
// sandbox. Windows honours USERPROFILE rather than HOME, and that branch is UNVERIFIED (this repository has no
// Windows runner): a Windows green means the redirect worked, not that the arms were exercised — treat it as
// unproven rather than as evidence. Nothing here skips, because a skipped arm reports as green while proving
// nothing, and the one thing this file exists to prove is that no verb writes under ~/.aimaestro.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'dist', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

// The exact refusal the CLI emits (src/scripts/trddgrep.mjs, the `who.source === 'aid'` branch). Asserted by
// EQUALITY, not by a substring like "refused": an unrelated early exit must not be able to satisfy this arm.
const REFUSAL =
  'trddgrep: archive by an ai-maestro agent is refused here — this CLI runs no ai-maestro authority. ' +
  'Unset AID_AUTH and re-run with --approver user (or another explicit identity); an ai-maestro agent archives through the ai-maestro server, which owns that authority.'

// A session secret is `mst_` + hex; validateSessionSecret refuses any other prefix, so a token without it would
// never resolve and every arm below would pass while proving nothing.
const TOKEN = 'mst_' + crypto.randomBytes(32).toString('hex')
const TOKEN_HASH = 'sha256:' + crypto.createHash('sha256').update(TOKEN).digest('hex')
const AGENT_UUID = 'aaaa1111-2222-3333-4444-555555555555'
const AGENT_NAME = 'probeagent'

let T, DD, STATE

/** Every file under `dir` with its bytes, so a run that adds, removes or rewrites anything is visible. */
function snapshot(dir) {
  const out = new Map()
  const walk = (d) => {
    if (!fs.existsSync(d)) return
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else out.set(path.relative(dir, p), fs.readFileSync(p).toString('base64'))
    }
  }
  walk(dir)
  return out
}

function assertSame(actual, expected, label) {
  assert.deepEqual([...actual.keys()].sort(), [...expected.keys()].sort(), `${label}: the file SET changed`)
  for (const [k, v] of expected) assert.equal(actual.get(k), v, `${label}: ${k} changed`)
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  // WHY this runs before the first spawn: the arms below execute the BUILT bundle, so a stale dist/ would let them
  // pass against code the source no longer contains. `npm test` builds first, but run alone this file must not
  // validate yesterday's bundle — the refusal string must be IN the bundle the CLI actually runs.
  assert.ok(fs.existsSync(DIST), `dist/trddgrep.mjs is missing — run npm run build (looked at ${DIST})`)
  assert.ok(fs.readFileSync(DIST, 'utf8').includes('this CLI runs no ai-maestro authority'),
    'dist/trddgrep.mjs does not carry the TRDD-TJ5EON8O refusal — it is stale, run npm run build')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'no-aimaestro-'))
  DD = path.join(T, 'proj', 'design')
  STATE = path.join(T, '.aimaestro')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  // Seed ONE resolvable agent row. `deletedAt` must be absent and the hash must be the exact `sha256:` form.
  fs.mkdirSync(path.join(STATE, 'agents'), { recursive: true })
  fs.writeFileSync(
    path.join(STATE, 'agents', 'registry.json'),
    JSON.stringify([
      { id: AGENT_UUID, name: AGENT_NAME, metadata: { sessionSecretHash: TOKEN_HASH } },
    ]),
  )
})
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

/**
 * WHY the identity is stripped from a COPY of process.env: move-gate.test.mjs spreads the parent env, so a
 * developer shell that exports AID_AUTH leaks an ai-maestro identity into every child. Here the identity is
 * controlled explicitly — set in the ai-maestro arms, deleted in the control arm.
 */
function cli(args, { aidAuth } = {}) {
  // WHY every one of these: the CLI derives its state root from os.homedir() — POSIX reads HOME, Windows reads
  // USERPROFILE (not HOME), so all three are set. TEMP/TMP are Windows' TMPDIR. The Windows branch is UNVERIFIED
  // (this repo has no Windows runner): if it is wrong there, the arms stop being able to see the real state dir,
  // so treat a Windows green as unproven rather than as evidence.
  const env = {
    ...process.env, HOME: T, USERPROFILE: T, TMPDIR: T, TEMP: T, TMP: T,
    NO_COLOR: '1', XDG_CACHE_HOME: path.join(T, '.cache'),
  }
  delete env.AID_AUTH
  if (aidAuth !== undefined) env.AID_AUTH = aidAuth
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env })
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

const fileOf = (id, zone = 'tasks') => path.join(DD, zone, `TRDD-20260101_120000+0100-${id}-probe.md`)
function card(id, column = 'dev') {
  const lines = [
    '---', `trdd-id: ${id}`, 'title: no aimaestro writes probe', `column: ${column}`,
    'created: 2026-01-01T12:00:00+0100', 'updated: 2026-01-01T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: none', 'parent-trdd: null', 'npt: []', 'eht: []', 'blocked-by: []',
    'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '- [ ] item 2', '',
  ]
  fs.writeFileSync(fileOf(id), lines.join('\n'))
}

test('an ai-maestro identity is refused, and the refused run leaves ~/.aimaestro byte-identical', () => {
  card('AAAA0001')
  // The snapshot is taken AFTER seeding the registry row and BEFORE the run — taken earlier it could not fail.
  const before = snapshot(STATE)
  assert.ok(before.size > 0, 'the seeded registry must be in the snapshot, or this arm proves nothing')

  const r = cli(['archive', 'AAAA0001', '--approver', `${AGENT_NAME}#${AGENT_UUID}`], { aidAuth: TOKEN })

  assert.equal(r.status, 2, `expected exit 2, got ${r.status}: ${r.stdout}${r.stderr}`)
  // EQUALITY on the refusal line: the CLI prefixes nothing else, so a stray warning cannot sneak past it.
  const refusals = r.stderr.split('\n').filter((l) => l.startsWith('trddgrep:'))
  assert.deepEqual(refusals, [REFUSAL], `the refusal must be exactly the TRDD-TJ5EON8O message: ${r.stderr}`)
  // The card is still in tasks/: not vacuous, because the same arm already pinned the exit and the message.
  assert.ok(fs.existsSync(fileOf('AAAA0001')), 'the refused archive moved the card out of tasks/')
  assertSame(snapshot(STATE), before, 'the refused archive wrote under ~/.aimaestro')
})

test('control: the same corpus archives when AID_AUTH is unset, so the refusal is not just a broken verb', () => {
  card('BBBB0001')
  const r = cli(['archive', 'BBBB0001', '--approver', 'user'])
  assert.equal(r.status, 0, `expected exit 0, got ${r.status}: ${r.stdout}${r.stderr}`)
  assert.ok(fs.existsSync(fileOf('BBBB0001', 'archived')), 'the control archive did not move the card to archived/')
})

test('every other verb run under an ai-maestro identity leaves ~/.aimaestro untouched', () => {
  // The card's Done-when says "no plugin VERB", not "no archive". `set`, `append` and `fix` never resolve an
  // identity; `new` and `move` resolve one but never branch on 'aid'. Swept anyway: the card's claim covers the
  // whole CLI.
  //
  // NON-VACUITY: an unknown command also writes nothing, so a snapshot-only assertion would pass while every verb
  // here was silently gone. Each run must exit 0 and must not print an "unknown command" diagnostic, and the
  // fixtures are built so each verb genuinely has work to do (a second, unticked box; no pre-existing Notes).
  card('CCCC0001', 'dev')
  const before = snapshot(STATE)
  const runs = [
    ['new', '--title', 'probe card from the sweep', '--task-type', 'feature', '--author', `${AGENT_NAME}#${AGENT_UUID}`],
    ['set', 'CCCC0001', 'task-type', 'bugfix'],
    ['append', 'CCCC0001', 'Notes', 'swept by the no-aimaestro-writes test', '--create'],
    ['check-box', 'CCCC0001', '2'],
    ['fix', 'CCCC0001'],
    ['move', 'CCCC0001', 'testing', '--reason', 'sweep'],
  ]
  for (const args of runs) {
    const r = cli(args, { aidAuth: TOKEN })
    const out = `${r.stdout}${r.stderr}`
    assert.ok(!/unknown command|no TRDD matches|Unknown verb/i.test(out),
      `\`trddgrep ${args[0]}\` looks unimplemented: ${out.trim().split('\n')[0]}`)
    assert.equal(r.status, 0, `\`trddgrep ${args[0]}\` did not run: exit ${r.status} — ${out.trim()}`)
    assertSame(snapshot(STATE), before, `\`trddgrep ${args[0]}\` wrote under ~/.aimaestro`)
  }
})
