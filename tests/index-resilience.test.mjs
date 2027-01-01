// C1 follow-ups (TRDD-G8X0AJ8X): index-dir failure handling (plan DD4), a missing design dir, and two spellings of one project.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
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

/** The index module and the sqlite loader, built from the sources into one file of the test folder. */
async function indexModule() {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'index-db.mjs')
  buildSync({
    stdin: { contents: "export * from './src/lib/pillar/index-db'\nexport * from './src/lib/pillar/index-verify'\nexport { loadSqlite } from './src/lib/pillar/sqlite-loader'\n", resolveDir: ROOT, loader: 'ts' },
    outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'), bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  return { out, ...(await import(pathToFileURL(out).href)) }
}
/** Runs a script of its own process that imports the built module. */
function child(source, args, onOutput) {
  const script = path.join(T, `child-${args.length}-${Math.random().toString(36).slice(2)}.mjs`)
  fs.writeFileSync(script, source)
  return new Promise((done) => {
    const p = spawn(NODE, [script, ...args], { env: { ...process.env, HOME: T } })
    let said = ''
    p.stdout.on('data', (d) => { said += d; onOutput?.(said) })
    p.stderr.on('data', (d) => { said += d })
    p.on('close', (status) => done({ status, said }))
  })
}

// TRDD-PNZNDW7K: the version was read before the write lock, so a step that another process had run was run again, failed, and the index was
// thrown away.
test('a migration step that another process ran while this one waited for the lock is passed over', async () => {
  const mod = await indexModule()
  const model = mod.openIndex(path.join(T, 'model.db'))
  const schema = model.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'records_fts_%'").all().map((r) => r.sql)
  const stamp = model.pragma('application_id', { simple: true })
  model.close()
  const file = path.join(T, 'shared.db')
  const holder = new (mod.loadSqlite())(file)
  holder.pragma('journal_mode = WAL')
  holder.exec('BEGIN IMMEDIATE')
  let released = false
  // The second process reads version 0, says so just before it asks for the lock, and then waits for it.
  const second = child([
    "const { migrate, loadSqlite } = await import(process.argv[2])",
    "const db = new (loadSqlite())(process.argv[3])",
    "db.pragma('busy_timeout = 60000')",
    "migrate({ pragma: (...a) => db.pragma(...a), exec: (s) => db.exec(s), prepare: (s) => db.prepare(s), transaction: (fn) => {",
    "  const tx = db.transaction(fn)",
    "  return { immediate: () => { process.stdout.write('asking\\n'); tx.immediate() } }",
    "} })",
    "db.close()",
  ].join('\n'), [mod.out, file], (said) => {
    if (released || !said.includes('asking')) return
    released = true
    for (const sql of schema) holder.exec(sql)
    holder.pragma(`user_version = ${mod.SCHEMA_VERSION}`)
    holder.pragma(`application_id = ${stamp}`)
    holder.exec("INSERT INTO files (path, kind, zone, identity, indexed_at) VALUES ('kept', 'trdd', 'tasks', 'x', 0)")
    holder.exec('COMMIT')
  })
  const { status, said } = await second
  assert.equal(status, 0, said)
  assert.equal(holder.prepare('SELECT COUNT(*) AS n FROM files').get().n, 1)
  holder.close()
})

test('a key phrase that points at no indexed file is damage', async () => {
  const mod = await indexModule()
  const file = path.join(T, 'orphan.db')
  const db = mod.openIndex(file)
  db.exec("INSERT INTO key_phrases (kind, phrase, id, path) VALUES ('trdd', 'a phrase', 'GONE0001', 'gone')")
  db.close()
  const verdict = mod.verifyIndexFile(file)
  assert.equal(verdict.state, 'damaged')
  assert.match(verdict.faults[0].detail, /key_phrases/)
})

test('two processes that record heals at once lose none', async () => {
  const mod = await indexModule()
  const ledger = path.join(T, 'both.db.heal.json')
  const go = path.join(T, 'go')
  const source = [
    "import fs from 'node:fs'",
    "const { recordHeal } = await import(process.argv[2])",
    "while (!fs.existsSync(process.argv[4])) await new Promise((r) => setTimeout(r, 5))",
    "for (let i = 0; i < 20; i++) recordHeal(process.argv[3], { at: 'now', reason: process.argv[5] + i, faults: [] })",
  ].join('\n')
  const both = ['a', 'b'].map((who) => child(source, [mod.out, ledger, go, who]))
  fs.writeFileSync(go, '')
  for (const r of await Promise.all(both)) assert.equal(r.status, 0, r.said)
  assert.equal(mod.readHealLedger(ledger).length, 40)
})

test('index-verify says when the index was last healed and why, and says so when the list cannot be read', () => {
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'HEAL0001')
  assert.equal(cli(['--design-dir', dd, 'board']).status, 0)
  const ledger = path.join(dd, 'project_scope_index_3ps.db.heal.json')
  const quiet = cli(['--design-dir', dd, 'index-verify'])
  assert.equal(quiet.status, 0, quiet.stdout + quiet.stderr)
  assert.doesNotMatch(quiet.stdout, /last healed|cannot be read/)
  fs.writeFileSync(ledger, JSON.stringify([{ at: '2026-12-01T10:00:00.000Z', reason: 'open failed', faults: ['file is not a database'] }]))
  assert.match(cli(['--design-dir', dd, 'index-verify']).stdout, /last healed 2026-12-01T10:00:00\.000Z: open failed \(file is not a database\)/)
  fs.writeFileSync(ledger, '{ not a list')
  const unread = cli(['--design-dir', dd, 'index-verify']).stdout
  assert.match(unread, /past heals cannot be read/)
  assert.match(unread, /heal\.json/)
})

// TRDD-0R9VX2LS: every error but a busy one was taken for damage, so an index that could not be opened was removed.
test('an index that cannot be opened and is not damaged is kept, and the answer comes from the files', () => {
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'KEEP0001')
  assert.equal(cli(['--design-dir', dd, 'board']).status, 0)
  const file = path.join(dd, 'project_scope_index_3ps.db')
  const was = fs.statSync(file).ino
  fs.chmodSync(file, 0o000)
  try {
    const r = cli(['--design-dir', dd, 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /KEEP0001/)
    assert.equal(r.stderr.match(/unable to open/g)?.length, 1, r.stderr)
    assert.equal(fs.statSync(file).ino, was, 'the index was removed and built again')
    assert.ok(!fs.existsSync(`${file}.heal.json`), 'a heal was recorded')
  } finally {
    fs.chmodSync(file, 0o600)
  }
})
