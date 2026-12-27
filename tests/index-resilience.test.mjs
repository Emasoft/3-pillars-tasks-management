// C1 follow-ups (TRDD-G8X0AJ8X): index-dir failure handling (plan DD4), a missing design dir, and two spellings of one project.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
let T

function put(designDir, id) {
  const dir = path.join(designDir, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, `TRDD-20261023_130000+0200-${id}-probe.md`), [
    '---', `trdd-id: ${id}`, 'title: resilience probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n'))
}
function cli(args) {
  return spawnSync(NODE, [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'index-resilience-')))
})
afterEach(() => {
  // chmod back so the cleanup can descend into the directory a test made unwritable.
  const locked = path.join(T, 'proj', 'design')
  if (fs.existsSync(locked)) fs.chmodSync(locked, 0o700)
  fs.rmSync(T, { recursive: true, force: true })
})

test('an unwritable index dir prints one loud stderr warning and the board answers from the walk', () => {
  put(path.join(T, 'proj', 'design'), 'EEEE5555')
  // The PROJECT index sits in design/ itself, so an unwritable design/ is the unwritable index dir.
  const local = path.join(T, 'proj', 'design')
  fs.chmodSync(local, 0o500)
  const r = cli(['--design-dir', path.join(T, 'proj', 'design'), 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /EEEE5555/)
  assert.equal(r.stderr.match(/cannot write .*\.gitignore/g)?.length, 1, r.stderr)
  assert.match(r.stderr, /answer comes from the full card walk/)
  assert.equal(fs.readdirSync(path.join(T, 'proj', 'design')).filter((f) => f.endsWith('_index_3ps.db')).length, 0, 'no index is built')
  assert.match(r.stderr, /EACCES/)
})

test('a design dir that does not exist exits 2 with the corpus-not-found message and no stack trace', () => {
  const r = cli(['--design-dir', path.join(T, 'proj', 'design'), 'board'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /no TRDD corpus at/)
  assert.doesNotMatch(r.stderr, / {4}at /)
})

test('two spellings of one project (symlinked parent) share exactly one index file', () => {
  put(path.join(T, 'proj', 'design'), 'FFFF6666')
  fs.symlinkSync(T, path.join(T, 'alias'))
  for (const root of [T, path.join(T, 'alias')]) {
    const r = cli(['--design-dir', path.join(root, 'proj', 'design'), 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.doesNotMatch(r.stderr, /could not answer/)
  }
  const dir = path.join(T, 'proj', 'design')
  assert.deepEqual(fs.readdirSync(dir).filter((f) => f.endsWith('_index_3ps.db')), ['project_scope_index_3ps.db'])
})

// TRDD-YTMZIMXM: two processes that healed at once wrote through one `<ledger>.tmp` and took each other's file.
test('recordHeal writes through a name of its own: a file that stands at <ledger>.tmp is left alone', async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'index-db.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'pillar', 'index-db.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { recordHeal, readHealLedger } = await import(pathToFileURL(out).href)
  const ledger = path.join(T, 'probe.db.heal.json')
  fs.writeFileSync(`${ledger}.tmp`, 'another writer')
  recordHeal(ledger, { at: 'now', reason: 'probe', faults: [] })
  assert.equal(fs.readFileSync(`${ledger}.tmp`, 'utf8'), 'another writer')
  assert.deepEqual(readHealLedger(ledger).map((e) => e.reason), ['probe'])
})
