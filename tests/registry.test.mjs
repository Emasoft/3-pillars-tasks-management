// C2 (TRDD-3Z8RW9PB): the host corpus registry at <home>/.claude/3-pillars/corpora.json (plan DD12 / 3P-CPY-05, supervisor rulings).
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
// FIXTURES LIVE OUTSIDE os.tmpdir() AND OUTSIDE *_dev folders: the registry refuses corpora under the temp roots and in a
// *_dev folder below a Git work tree (TRDD-44VKC4GW), so a fixture there would never register.
import { test as nodeTest, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const BASE = path.join(ROOT, 'build') // gitignored, inside the repo, in no *_dev folder
// WHY (TRDD-T22R5QOK): the registry refuses a corpus under a temp root. When this checkout lies under one, a case that needs
// a registered corpus cannot work, and is skipped with this reason.
const underTemp = (dir) => [os.tmpdir(), '/tmp'].some((t) => fs.existsSync(t) && (dir + path.sep).startsWith(fs.realpathSync(t) + path.sep))
const NO_REGISTRY = underTemp(path.join(fs.realpathSync(ROOT), 'build')) && `build/ of this checkout lies under a temp folder, where no corpus is registered: ${ROOT}`
const test = (name, fn) => nodeTest(name, { skip: NO_REGISTRY }, fn)
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T

function card(id) {
  return [
    '---', `trdd-id: ${id}`, 'title: registry probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}
function putCard(designDir, id) {
  fs.mkdirSync(path.join(designDir, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(designDir, 'tasks', `TRDD-20261023_130000+0200-${id}-probe.md`), card(id))
}
function corpus(name, id) {
  const designDir = path.join(T, name, 'design')
  putCard(designDir, id)
  return designDir
}
function cli(args, { userRoot = path.join(T, 'user', 'design'), home = T } = {}) {
  const env = { ...process.env, HOME: home, NO_COLOR: '1' }
  if (userRoot === null) delete env.PILLARS_USER_DESIGN_DIR
  else env.PILLARS_USER_DESIGN_DIR = userRoot
  return spawnSync(NODE, [CLI, ...args], { encoding: 'utf8', env })
}
const REG = () => path.join(T, '.claude', '3-pillars', 'corpora.json')
const readReg = () => JSON.parse(fs.readFileSync(REG(), 'utf8'))
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  fs.mkdirSync(BASE, { recursive: true })
  T = fs.realpathSync(fs.mkdtempSync(path.join(BASE, 'registry-')))
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test('two corpora both appear after one read run each', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  assert.equal(cli(['--design-dir', a, 'board']).status, 0)
  assert.equal(cli(['--design-dir', b, 'board']).status, 0)
  const reg = readReg()
  assert.deepEqual(Object.keys(reg.corpora).sort(), [a, b].sort())
  assert.match(reg.corpora[a].firstSeen, /^\d{4}-\d\d-\d\dT/)
  assert.equal(reg.corpora[a].missing, undefined)
})

test('the registry STORES the classified scope of each corpus (project, local, user)', () => {
  const proj = corpus('a', 'AAAA1111')
  const local = path.join(T, '.claude', 'projects', '-some-slug', 'design')
  putCard(local, 'LLLL1111')
  const user = path.join(T, 'user', 'design')
  putCard(user, 'UUUU1111')
  for (const d of [proj, local, user]) assert.equal(cli(['--design-dir', d, 'board']).status, 0)
  const c = readReg().corpora
  assert.equal(c[proj].scope, 'project')
  assert.equal(c[local].scope, 'local')
  assert.equal(c[user].scope, 'user')
})

test('a corpus under the temp root is never registered (fixtures and scratch copies stay out of the host list)', () => {
  const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'registry-tmpskip-')))
  try {
    putCard(path.join(scratch, 'design'), 'TTTT1111')
    const keep = corpus('a', 'AAAA1111')
    assert.equal(cli(['--design-dir', path.join(scratch, 'design'), 'board']).status, 0)
    assert.equal(fs.existsSync(REG()), false, 'a tmp-only run writes no registry at all')
    assert.equal(cli(['--design-dir', keep, 'board']).status, 0)
    assert.deepEqual(Object.keys(readReg().corpora), [keep])
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true })
  }
})

test('TRDD-44VKC4GW: a corpus inside a *_dev folder below a Git work tree is never registered; the project corpus is', () => {
  const repo = path.join(T, 'repo')
  const probe = path.join(repo, 'reports_dev', 'agent', 'probe', 'design')
  const real = path.join(repo, 'design')
  putCard(probe, 'PPPP1111')
  putCard(real, 'AAAA1111')
  assert.equal(spawnSync('git', ['init', '-q', repo]).status, 0)
  assert.equal(cli(['--design-dir', probe, 'board']).status, 0)
  assert.equal(fs.existsSync(REG()), false, 'a scratch-only run writes no registry at all')
  assert.equal(cli(['--design-dir', real, 'board']).status, 0)
  assert.deepEqual(Object.keys(readReg().corpora), [real])
  // TRDD-16S4BFQT: an entry that an older version wrote is dropped by --prune, although its folder exists.
  const reg = readReg()
  reg.corpora[probe] = { path: probe, scope: 'project', firstSeen: '2026-10-23T13:00:00.000Z' }
  fs.writeFileSync(REG(), JSON.stringify(reg))
  assert.match(cli(['--design-dir', real, 'index-verify', '--prune']).stdout, /pruned 1 registry entries \(1 still listed\)/)
  assert.deepEqual(Object.keys(readReg().corpora), [real])
})

test('a write verb does NOT mark a vanished corpus missing; only index-verify does, with one warning at the transition', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const before = fs.readFileSync(REG())
  const w = cli(['--design-dir', a, 'append', 'AAAA1111', 'Notes', 'a line', '--create'])
  assert.equal(w.status, 0, w.stdout + w.stderr)
  assert.deepEqual(fs.readFileSync(REG()), before, 'a write verb leaves the registry untouched')
  assert.doesNotMatch(w.stderr, /no longer exists/)
  const v = cli(['--design-dir', a, 'index-verify'])
  assert.equal(v.status, 0, v.stdout + v.stderr)
  assert.equal(v.stderr.match(/no longer exists/g)?.length, 1, v.stderr)
  assert.match(v.stderr, new RegExp(esc(b)))
  const reg = readReg()
  assert.ok(reg.corpora[b], 'a vanished corpus is never dropped')
  assert.match(reg.corpora[b].missing, /^\d{4}-\d\d-\d\dT/)
  assert.equal(reg.corpora[a].missing, undefined)
  const again = cli(['--design-dir', a, 'index-verify'])
  assert.doesNotMatch(again.stderr, /no longer exists/, 'warned ONCE: the second run is silent')
})

test('index-verify clears the mark when the root returns; no other verb does', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.renameSync(path.join(T, 'b'), path.join(T, 'b-away'))
  cli(['--design-dir', a, 'index-verify'])
  assert.ok(readReg().corpora[b].missing)
  fs.renameSync(path.join(T, 'b-away'), path.join(T, 'b'))
  cli(['--design-dir', a, 'board'])
  assert.ok(readReg().corpora[b].missing, 'a read verb does not clear the mark')
  cli(['--design-dir', a, 'index-verify'])
  assert.equal(readReg().corpora[b].missing, undefined)
})

test('index-verify --all finds the *_index_3ps.db of this corpus, of every registry corpus and of the USER corpus, and lists a missing one', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  const c = corpus('c', 'CCCC3333')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  cli(['--design-dir', c, 'board'])
  const u = path.join(T, 'user', 'design')
  putCard(u, 'UUUU0001')
  cli(['--design-dir', u, 'board'])
  fs.writeFileSync(path.join(a, 'notes.sqlite'), 'not an index')
  const r = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /4 index\(es\) under/)
  assert.match(r.stdout, /user_scope_index_3ps\.db: .*ok/)
  assert.equal(r.stdout.match(/project_scope_index_3ps\.db: .*ok/g)?.length, 3, r.stdout)
  assert.doesNotMatch(r.stdout, /notes\.sqlite/)
  fs.rmSync(path.join(T, 'c'), { recursive: true })
  const r2 = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.match(r2.stdout, new RegExp(`registry corpus ${esc(c)} is missing`))
})

// A registered corpus whose folder vanished must not cost the --all sweep the verdicts of every other corpus: the startup
// registry hook (verify mode) marks it missing BEFORE the sweep reads the registry, so it is listed, never placed.
test('index-verify --all over a registered corpus whose folder vanished: it is marked missing with one warning, every other corpus is still verified, exit 0', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  const c = corpus('c', 'CCCC3333')
  const u = path.join(T, 'user', 'design')
  putCard(u, 'UUUU0001')
  for (const d of [a, b, c, u]) assert.equal(cli(['--design-dir', d, 'board']).status, 0)
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const r = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stderr.match(/no longer exists; marked missing/g)?.length, 1, r.stderr)
  assert.match(r.stderr, new RegExp(`registry corpus ${esc(b)} no longer exists`))
  assert.doesNotMatch(r.stderr, /cannot place|could not run/)
  assert.match(r.stdout, new RegExp(`registry corpus ${esc(b)} is missing`))
  assert.match(r.stdout, /3 index\(es\) under/)
  assert.equal(r.stdout.match(/project_scope_index_3ps\.db: .*ok/g)?.length, 2, r.stdout)
  assert.match(r.stdout, /user_scope_index_3ps\.db: .*ok/)
  assert.match(readReg().corpora[b].missing, /^\d{4}-\d\d-\d\dT/)
  const again = cli(['--design-dir', a, 'index-verify', '--all'])
  assert.equal(again.status, 0, again.stdout + again.stderr)
  assert.doesNotMatch(again.stderr, /no longer exists/, 'warned ONCE: the second run is silent')
})

test('a read-only verb leaves the registry byte-identical and is silent about a vanished corpus', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  const before = fs.readFileSync(REG())
  assert.equal(cli(['--design-dir', a, 'board']).status, 0)
  assert.deepEqual(fs.readFileSync(REG()), before)
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  const r = cli(['--design-dir', a, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(fs.readFileSync(REG()), before)
  assert.doesNotMatch(r.stderr, /no longer exists/)
})

test('env prints the registry line and writes nothing to the registry', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  const fresh = corpus('fresh', 'FFFF1111')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  cli(['--design-dir', a, 'index-verify'])
  const before = fs.readFileSync(REG())
  const r = cli(['--design-dir', a, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, new RegExp(`^registry=${esc(REG())} 2 corpora \\(1 missing\\)$`, 'm'))
  assert.equal(cli(['--design-dir', fresh, 'env']).status, 0)
  assert.deepEqual(fs.readFileSync(REG()), before, 'env neither registers an unseen corpus nor touches the file')
})

test('an unwritable registry dir is one stderr warning and the verb still succeeds', () => {
  const a = corpus('a', 'AAAA1111')
  fs.writeFileSync(path.join(T, '.claude'), 'not a directory')
  const r = cli(['--design-dir', a, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stderr, /corpus registry not updated/)
})

// ---- the corpus test (DD2/DD3): a folder that is not a corpus is never registered, under a read and a write verb ----
const VERBS = [['next'], ['set', 'ZZZZ9999', 'column', 'todo']] // the second adds no card: the registry block runs before it fails
const ARMS = [
  { name: 'no janitor DATA design/ folder', janitor: false },
  { name: 'a janitor DATA design/ folder present and empty', janitor: true },
]
function armHome(arm, i, verb) {
  const home = path.join(T, `home-${i}-${verb[0]}`)
  fs.mkdirSync(home, { recursive: true })
  if (arm.janitor) fs.mkdirSync(path.join(home, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design'), { recursive: true })
  return home
}

test('a specs-only design/ is not registered under a read or a write verb', () => {
  const d = path.join(T, 'specsonly', 'design')
  fs.mkdirSync(path.join(d, 'specs'), { recursive: true })
  fs.writeFileSync(path.join(d, 'specs', 's.md'), '# spec\n')
  VERBS.forEach((verb, i) => {
    const home = path.join(T, `h-specs-${i}`)
    fs.mkdirSync(home)
    cli(['--design-dir', d, ...verb], { home, userRoot: null })
    assert.equal(fs.existsSync(path.join(home, '.claude', '3-pillars', 'corpora.json')), false, verb[0])
  })
})

test('a ~/.claude/3-pillars/design/ holding only the zero-byte USER index is not registered; with one card it is (positive control)', () => {
  ARMS.forEach((arm, i) => {
    for (const verb of VERBS) {
      const home = armHome(arm, i, verb)
      const d = path.join(home, '.claude', '3-pillars', 'design')
      fs.mkdirSync(d, { recursive: true })
      fs.writeFileSync(path.join(d, 'user_scope_index_3ps.db'), '')
      cli(['--design-dir', d, ...verb], { home, userRoot: null })
      assert.equal(fs.existsSync(path.join(home, '.claude', '3-pillars', 'corpora.json')), false, `${arm.name} ${verb[0]}: index-only folder`)
      const homeP = path.join(T, `homep-${i}-${verb[0]}`)
      fs.mkdirSync(homeP, { recursive: true })
      if (arm.janitor) fs.mkdirSync(path.join(homeP, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design'), { recursive: true })
      const dp = path.join(homeP, '.claude', '3-pillars', 'design')
      fs.mkdirSync(dp, { recursive: true })
      fs.writeFileSync(path.join(dp, 'user_scope_index_3ps.db'), '')
      putCard(dp, 'PPPP1111')
      cli(['--design-dir', dp, ...verb], { home: homeP, userRoot: null })
      const reg = JSON.parse(fs.readFileSync(path.join(homeP, '.claude', '3-pillars', 'corpora.json'), 'utf8'))
      assert.equal(reg.corpora[fs.realpathSync(dp)]?.scope, 'user', `${arm.name} ${verb[0]}: positive control`)
    }
  })
})

// ---- index-verify --prune (#40, TRDD-CY4QWRLD): the registry keeps every corpus forever, so the one deletion path ----
test('index-verify --prune drops a missing entry whose root is still gone and a temp-root entry, clears a mark whose corpus returned, keeps a live one, and names the count', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  const c = corpus('c', 'CCCC3333')
  for (const d of [a, b, c]) assert.equal(cli(['--design-dir', d, 'board']).status, 0)
  // b vanishes and is marked missing by a verify run; c vanishes, is marked, then returns.
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  fs.renameSync(path.join(T, 'c'), path.join(T, 'c-away'))
  assert.equal(cli(['--design-dir', a, 'index-verify']).status, 0)
  assert.ok(readReg().corpora[b].missing)
  assert.ok(readReg().corpora[c].missing)
  fs.renameSync(path.join(T, 'c-away'), path.join(T, 'c'))
  // d sits under a temp root (never a host corpus) and is not even marked missing.
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'registry-prune-')))
  fs.mkdirSync(path.join(d, 'design'), { recursive: true })
  const reg = readReg()
  reg.corpora[d] = { path: d, scope: 'project', firstSeen: '2026-10-23T13:00:00.000Z' }
  fs.writeFileSync(REG(), JSON.stringify(reg))
  const r = cli(['--design-dir', a, 'index-verify', '--prune'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /pruned 2 registry entries \(2 still listed\)/)
  const after = readReg().corpora
  assert.equal(after[b], undefined, 'a missing entry whose root is still absent is pruned')
  assert.equal(after[d], undefined, 'a temp-root entry is pruned even when unmarked')
  assert.equal(after[c].missing, undefined, 'a returned corpus is cleared, not pruned')
  assert.ok(after[a], 'a live corpus stays')
})

test('index-verify --prune without --all still prunes, and a clean registry is left byte-identical', () => {
  const a = corpus('a', 'AAAA1111')
  const b = corpus('b', 'BBBB2222')
  cli(['--design-dir', a, 'board'])
  cli(['--design-dir', b, 'board'])
  fs.rmSync(path.join(T, 'b'), { recursive: true })
  // no --all: the prune runs anyway (the registry is host-wide), the sweep stays on this corpus
  assert.equal(cli(['--design-dir', a, 'index-verify']).status, 0)
  assert.ok(readReg().corpora[b].missing)
  const r = cli(['--design-dir', a, 'index-verify', '--prune'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /pruned 1 registry entries \(1 still listed\)/)
  assert.equal(readReg().corpora[b], undefined)
  const before = fs.readFileSync(REG())
  const again = cli(['--design-dir', a, 'index-verify', '--prune'])
  assert.equal(again.status, 0, again.stdout + again.stderr)
  assert.match(again.stdout, /pruned 0 registry entries \(1 still listed\)/)
  assert.deepEqual(fs.readFileSync(REG()), before, 'nothing to prune: the registry is untouched')
})
