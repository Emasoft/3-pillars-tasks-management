// TRDD-TJ5EON8O + TRDD-F541RZWA: the plugin reads and writes nothing of ai-maestro. No verb may touch $HOME/.aimaestro,
// and no verb may resolve the writer from it: the identity of `new`, `move` and `archive` is the flag value, else
// `main-agent@<project-id>`, even when a registry file sits under HOME and AID_AUTH is set (TRDD-F541RZWA removed both
// reads). Before TRDD-F541RZWA the same setup refused to default the identity, and an archive by an AID_AUTH agent was refused.
//
// Four arms, each able to fail for its own reason:
//   1. DEFAULT  — registry seeded + AID_AUTH set, `archive` with no --approver archives as main-agent@<project-id>.
//   2. FLAG     — the same setup, `--approver <name>#<uuid>` is recorded as given (no AID_AUTH agreement check).
//   3. SWEEP    — every other verb runs under the same setup and leaves $HOME/.aimaestro byte-identical.
//   4. ENV      — `env` prints the corpus lines only: no mode, agent, workdir or reason from the registry.
//
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly.
//
// PLATFORM: the isolation is done by REDIRECTING the state roots, not by skipping. HOME, USERPROFILE, TMPDIR,
// TEMP, TMP and XDG_CACHE_HOME all point at the temp dir, so whichever one a platform reads resolves inside the
// sandbox. Windows honours USERPROFILE rather than HOME, and that branch is UNVERIFIED (this repository has no
// Windows runner): a Windows green means the redirect worked, not that the arms were exercised — treat it as
// unproven rather than as evidence. Nothing here skips, because a skipped arm reports as green while proving
// nothing, and the one thing this file exists to prove is that no verb touches ~/.aimaestro.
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

// An AID_AUTH value in the shape the retired resolver accepted, and a registry row whose hash matches it: before
// TRDD-F541RZWA this pair resolved to the agent below, so every arm would behave differently if the read came back.
const TOKEN = 'mst_' + 'ab'.repeat(32)
const TOKEN_HASH = 'sha256:' + 'cd'.repeat(32)
const AGENT_UUID = 'aaaa1111-2222-3333-4444-555555555555'
const AGENT_NAME = 'probeagent'
const PROJECT_ID = 'probeproj'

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
  // WHY this runs before the first spawn: the arms below execute the BUILT bundle, so a stale bin/lib/ would let them
  // pass against code the source no longer contains. `npm test` builds first, but run alone this file must not
  // validate yesterday's bundle.
  assert.ok(fs.existsSync(DIST), `bin/lib/trddgrep.mjs is missing — run npm run build (looked at ${DIST})`)
  assert.ok(!fs.readFileSync(DIST, 'utf8').includes('this CLI runs no ai-maestro authority'),
    'bin/lib/trddgrep.mjs still carries the retired AID_AUTH refusal — it is stale, run npm run build')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'no-aimaestro-'))
  DD = path.join(T, 'proj', 'design')
  STATE = path.join(T, '.aimaestro')
  for (const z of ['tasks', 'archived', 'requirements']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  fs.writeFileSync(path.join(DD, 'requirements', 'PRRD.md'), `---\nproject-id: ${PROJECT_ID}\n---\n\n# PRRD probe\n`)
  // Seed ONE agent row whose workingDirectory is the corpus's project, so the retired env detection would have said agent.
  fs.mkdirSync(path.join(STATE, 'agents'), { recursive: true })
  fs.writeFileSync(
    path.join(STATE, 'agents', 'registry.json'),
    JSON.stringify([
      { id: AGENT_UUID, name: AGENT_NAME, workingDirectory: path.join(T, 'proj'), metadata: { sessionSecretHash: TOKEN_HASH } },
    ]),
  )
})
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

/**
 * WHY AID_AUTH is set on every call: move-gate.test.mjs spreads the parent env, so a developer shell that exports
 * AID_AUTH leaks into every child. Here it is set explicitly, to prove the CLI ignores it.
 */
function cli(args, { cwd } = {}) {
  // WHY every one of these: the CLI derives its state root from os.homedir() — POSIX reads HOME, Windows reads
  // USERPROFILE (not HOME), so all three are set. TEMP/TMP are Windows' TMPDIR.
  const env = {
    ...process.env, HOME: T, USERPROFILE: T, TMPDIR: T, TEMP: T, TMP: T,
    NO_COLOR: '1', XDG_CACHE_HOME: path.join(T, '.cache'), AID_AUTH: TOKEN,
  }
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env, cwd })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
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

test('with a registry row and AID_AUTH set, archive without --approver archives as main-agent@<project-id> and leaves ~/.aimaestro byte-identical', () => {
  card('AAAA0001')
  // The snapshot is taken AFTER seeding the registry row and BEFORE the run — taken earlier it could not fail.
  const before = snapshot(STATE)
  assert.ok(before.size > 0, 'the seeded registry must be in the snapshot, or this arm proves nothing')

  const r = cli(['archive', 'AAAA0001'])

  assert.equal(r.status, 0, `expected exit 0, got ${r.status}: ${r.stdout}${r.stderr}`)
  assert.ok(fs.existsSync(fileOf('AAAA0001', 'archived')), 'the card did not move to archived/')
  const text = fs.readFileSync(fileOf('AAAA0001', 'archived'), 'utf8')
  assert.ok(text.includes(`main-agent@${PROJECT_ID}`), `the archive did not record main-agent@${PROJECT_ID}:\n${text}`)
  assert.ok(!text.includes(AGENT_UUID) && !text.includes(AGENT_NAME), `the registry agent leaked into the card:\n${text}`)
  assertSame(snapshot(STATE), before, 'archive touched ~/.aimaestro')
})

test('an explicit --approver <name>#<uuid> is recorded as given under AID_AUTH: no AID_AUTH agreement check, no refusal', () => {
  card('BBBB0001')
  const before = snapshot(STATE)
  const r = cli(['archive', 'BBBB0001', '--approver', `othername#${AGENT_UUID}`])
  assert.equal(r.status, 0, `expected exit 0, got ${r.status}: ${r.stdout}${r.stderr}`)
  assert.ok(!/AID_AUTH|ai-maestro/.test(`${r.stdout}${r.stderr}`), `output still names AID_AUTH or ai-maestro: ${r.stdout}${r.stderr}`)
  assert.ok(fs.readFileSync(fileOf('BBBB0001', 'archived'), 'utf8').includes(`othername#${AGENT_UUID}`), 'the flag identity was not recorded')
  assertSame(snapshot(STATE), before, 'archive touched ~/.aimaestro')
})

test('every other verb run with a registry row and AID_AUTH set leaves ~/.aimaestro untouched and records the flag or main-agent@<project-id>', () => {
  // NON-VACUITY: an unknown command also writes nothing, so a snapshot-only assertion would pass while every verb
  // here was silently gone. Each run must exit 0 and must not print an "unknown command" diagnostic, and the
  // fixtures are built so each verb genuinely has work to do (a second, unticked box; no pre-existing Notes).
  card('CCCC0001', 'dev')
  const before = snapshot(STATE)
  const runs = [
    ['new', '--title', 'probe card from the sweep', '--task-type', 'feature', '--author', `${AGENT_NAME}#${AGENT_UUID}`],
    ['new', '--title', 'probe card with the default author', '--task-type', 'feature'],
    ['set', 'CCCC0001', 'task-type', 'bugfix'],
    ['append', 'CCCC0001', 'Notes', 'swept by the no-aimaestro-writes test', '--create'],
    ['check-box', 'CCCC0001', '2'],
    ['fix', 'CCCC0001'],
    ['move', 'CCCC0001', 'testing', '--reason', 'sweep'],
  ]
  for (const args of runs) {
    const r = cli(args)
    const out = `${r.stdout}${r.stderr}`
    assert.ok(!/unknown command|no TRDD matches|Unknown verb/i.test(out),
      `\`trddgrep ${args[0]}\` looks unimplemented: ${out.trim().split('\n')[0]}`)
    assert.equal(r.status, 0, `\`trddgrep ${args[0]}\` did not run: exit ${r.status} — ${out.trim()}`)
    assertSame(snapshot(STATE), before, `\`trddgrep ${args[0]}\` touched ~/.aimaestro`)
  }
  const created = fs.readdirSync(path.join(DD, 'tasks')).filter((f) => f.includes('probe-card')).map((f) => fs.readFileSync(path.join(DD, 'tasks', f), 'utf8'))
  const proposals = fs.existsSync(path.join(DD, 'proposals')) ? fs.readdirSync(path.join(DD, 'proposals')).filter((f) => f.includes('probe-card')).map((f) => fs.readFileSync(path.join(DD, 'proposals', f), 'utf8')) : []
  const cards = [...created, ...proposals]
  assert.equal(cards.length, 2, `expected the two new cards, found ${cards.length}`)
  assert.ok(cards.some((t) => t.includes(`created-by: ${AGENT_NAME}#${AGENT_UUID}`)), 'the --author value was not recorded')
  assert.ok(cards.some((t) => t.includes(`created-by: main-agent@${PROJECT_ID}`)), `the default author is not main-agent@${PROJECT_ID}`)
})

test('env prints the corpus lines only: no mode, agent, workdir or reason is read from a registry row naming this very project', () => {
  const before = snapshot(STATE)
  // cwd is the registered workdir: the retired detection answered mode=agent here.
  const r = cli(['env'], { cwd: path.join(T, 'proj') })
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  const keys = r.stdout.split('\n').filter(Boolean).map((l) => l.split('=')[0])
  assert.deepEqual(keys.filter((k) => ['mode', 'agent', 'workdir', 'reason'].includes(k)), [], `env still prints registry-derived lines: ${r.stdout}`)
  assert.ok(keys.includes('corpus') && keys.includes('corpus_rule'), `env lost its corpus lines: ${r.stdout}`)
  assertSame(snapshot(STATE), before, 'env touched ~/.aimaestro')
})
