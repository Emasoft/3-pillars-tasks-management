// C1 (TRDD-G8X0AJ8X) open boxes, plan 0.2.12 C1 row: the DD2 exit-128 and step-(2) cases, the seeded-failure order, the
// dotfiles ~/.claude, the USER cards in the janitor DATA folder, the no-old-location sweep over four verbs, the LOCAL
// slug against literal expected slugs (DD14), and two characterization snapshots (alias spellings, prrdgrep/specgrep env).
// Runs the BUILT CLI (dist/*.mjs) under a Node 22-25 (better-sqlite3 ABI). No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = (tool) => path.join(ROOT, 'dist', `${tool}.mjs`)
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const IGNORE_LINE = '*_index_3ps.db*'
let T

function card(id) {
  return [
    '---', `trdd-id: ${id}`, 'title: index location probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}
function put(designDir, id) {
  const dir = path.join(designDir, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, `TRDD-20261023_130000+0200-${id}-probe.md`), card(id))
}
function run(tool, args, { env = {}, cwd, userDir = path.join(T, 'user', 'design') } = {}) {
  const e = { ...process.env, HOME: T, NO_COLOR: '1', ...env }
  if (userDir === null) delete e.PILLARS_USER_DESIGN_DIR
  else e.PILLARS_USER_DESIGN_DIR = userDir
  if (e.CLAUDE_PROJECT_DIR === undefined) delete e.CLAUDE_PROJECT_DIR
  return spawnSync(NODE, [DIST(tool), ...args], { encoding: 'utf8', env: e, ...(cwd ? { cwd } : {}) })
}
const cli = (args, opts) => run('trddgrep', args, opts)
const gitInit = (dir) => assert.equal(spawnSync('git', ['init', '-q', dir]).status, 0)
const dbsIn = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('_index_3ps.db')) : [])
const lines = (s) => s.split('\n').filter(Boolean)
const indexLine = (out) => out.split('\n').find((l) => l.startsWith('index='))
function everything(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    out.push(path.relative(T, p))
    if (e.isDirectory() && e.name !== '.git') everything(p, out)
  }
  return out.sort()
}
const gitignoresUnder = (dir) => everything(dir).filter((p) => path.basename(p) === '.gitignore')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'index-gaps-'))
  // The old locations exist, so a surviving ~/.aimaestro or ~/.cache rung would fire.
  fs.mkdirSync(path.join(T, '.aimaestro'))
  fs.mkdirSync(path.join(T, '.cache'))
})
// WHY the guard: when beforeEach fails (no Node 22-25) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('DD2 exit 128: a repository whose .git/HEAD is garbage builds the PROJECT index with one loud warning', () => {
  const bad = path.join(T, 'bad')
  fs.mkdirSync(path.join(bad, '.git'), { recursive: true })
  fs.writeFileSync(path.join(bad, '.git', 'HEAD'), 'garbage\n')
  const dd = path.join(bad, 'design')
  put(dd, 'BBBB2222')
  const r = cli(['--design-dir', dd, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /BBBB2222/)
  assert.equal(lines(r.stderr).length, 1, r.stderr)
  assert.match(r.stderr, /git could not answer `check-ignore` for .*project_scope_index_3ps\.db although a \.git entry exists/)
  assert.deepEqual(dbsIn(dd), ['project_scope_index_3ps.db'])
  assert.equal(fs.readFileSync(path.join(dd, '.gitignore'), 'utf8'), `${IGNORE_LINE}\n`)
})

test('DD2 exit 128: git absent from PATH builds loudly inside a repository and silently outside one; with git, outside a repository is silent too', () => {
  const noGitPath = path.dirname(NODE)
  assert.equal(fs.existsSync(path.join(noGitPath, 'git')), false, `precondition: ${noGitPath} must not hold a git binary`)
  // Inside a repository: a .git entry exists, git cannot answer -> build behind the re-read line, one loud warning.
  gitInit(path.join(T, 'proj'))
  const inRepo = path.join(T, 'proj', 'design')
  put(inRepo, 'AAAA1111')
  const a = cli(['--design-dir', inRepo, 'board'], { env: { PATH: noGitPath } })
  assert.equal(a.status, 0, a.stdout + a.stderr)
  assert.match(a.stdout, /AAAA1111/)
  assert.equal(lines(a.stderr).length, 1, a.stderr)
  assert.match(a.stderr, /git could not answer `check-ignore` .*although a \.git entry exists/)
  assert.deepEqual(dbsIn(inRepo), ['project_scope_index_3ps.db'])
  // Outside any repository: no .git entry, the build is silent and still writes the .gitignore.
  for (const [label, env] of [['git absent', { PATH: noGitPath }], ['git present', {}]]) {
    const out = path.join(T, `plain-${label.replace(' ', '-')}`, 'design')
    put(out, 'CCCC3333')
    const b = cli(['--design-dir', out, 'board'], { env })
    assert.equal(b.status, 0, label + b.stdout + b.stderr)
    assert.match(b.stdout, /CCCC3333/)
    assert.equal(b.stderr, '', label)
    assert.deepEqual(dbsIn(out), ['project_scope_index_3ps.db'], label)
    assert.equal(fs.readFileSync(path.join(out, '.gitignore'), 'utf8'), `${IGNORE_LINE}\n`, label)
  }
})

test('DD2 step (2): an unwritable design/ writes no .gitignore, builds nothing, never reaches check-ignore and answers from the walk', () => {
  assert.notEqual(process.getuid?.(), 0, 'precondition: root ignores the permission bits this test relies on')
  gitInit(path.join(T, 'proj'))
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  fs.chmodSync(dd, 0o555)
  try {
    const r = cli(['--design-dir', dd, 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /AAAA1111/)
    assert.equal(lines(r.stderr).length, 1, r.stderr)
    // The step-(2) warning, not the check-ignore one: the build stopped before step (3).
    assert.match(r.stderr, /cannot write .*\.gitignore .*the index is NOT built and this answer comes from the full card walk/)
    assert.doesNotMatch(r.stderr, /git does not ignore|could not answer/)
    assert.deepEqual(fs.readdirSync(dd), ['tasks'])
  } finally {
    fs.chmodSync(dd, 0o755)
  }
})

test('DD2 order: a seeded failure at each step (corpus test, write, re-read, check-ignore) stops the later steps', () => {
  assert.notEqual(process.getuid?.(), 0, 'precondition: root ignores the permission bits this test relies on')
  const seeds = {
    // (1) corpus test fails: no zone folder, no card.
    corpus: (dd) => fs.mkdirSync(path.join(dd, 'specs'), { recursive: true }),
    // (2) the write fails.
    write: (dd) => { put(dd, 'AAAA1111'); fs.chmodSync(dd, 0o555) },
    // (2) the write succeeds but the re-read does not find the line (the .gitignore swallows writes).
    reread: (dd) => { put(dd, 'AAAA1111'); fs.symlinkSync('/dev/null', path.join(dd, '.gitignore')) },
    // (3) check-ignore answers 1: the index path is tracked.
    checkIgnore: (dd) => {
      put(dd, 'AAAA1111')
      fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db'), '')
      assert.equal(spawnSync('git', ['-C', path.dirname(dd), 'add', '-f', 'design/project_scope_index_3ps.db']).status, 0)
    },
  }
  const expectStderr = {
    corpus: /^$/,
    write: /cannot write .*\.gitignore/,
    reread: /does not hold the line \*_index_3ps\.db\* after writing it/,
    checkIgnore: /git does not ignore .*project_scope_index_3ps\.db/,
  }
  for (const [step, seed] of Object.entries(seeds)) {
    const proj = path.join(T, step)
    gitInit(proj)
    const dd = path.join(proj, 'design')
    fs.mkdirSync(dd, { recursive: true })
    seed(dd)
    try {
      const r = cli(['--design-dir', dd, 'board'])
      assert.equal(r.status, 0, step + r.stdout + r.stderr)
      assert.match(r.stderr, expectStderr[step], step)
      // No step after the failing one ran: no index was built (the tracked one stays the zero-byte placeholder).
      if (step === 'checkIgnore') assert.equal(fs.statSync(path.join(dd, 'project_scope_index_3ps.db')).size, 0, step)
      else assert.deepEqual(dbsIn(dd), [], step)
      if (step === 'corpus' || step === 'write') assert.equal(fs.existsSync(path.join(dd, '.gitignore')), false, step)
    } finally {
      fs.chmodSync(dd, 0o755)
    }
  }
})

test('a ~/.claude kept inside a git repository (dotfiles): USER and LOCAL builds warn once naming the line, write no .gitignore, build no index and answer from the walk', () => {
  gitInit(T)
  const user = path.join(T, 'user', 'design')
  put(user, 'UUUU0001')
  const slug = path.join(T, '.claude', 'projects', '-some-slug', 'design')
  put(slug, 'LLLL0001')
  for (const [dd, id, indexDir] of [[user, 'UUUU0001', path.join(T, '.claude', '3-pillars', 'design')], [slug, 'LLLL0001', slug]]) {
    const r = cli(['--design-dir', dd, 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, new RegExp(id))
    assert.equal(lines(r.stderr).length, 1, r.stderr)
    assert.ok(r.stderr.includes(`add the line ${IGNORE_LINE} to a .gitignore that covers `), r.stderr)
    assert.match(r.stderr, /the index is NOT built and this answer comes from the full card walk/)
    assert.deepEqual(dbsIn(indexDir), [], dd)
  }
  assert.deepEqual(gitignoresUnder(T), [])
})

test('USER cards in the janitor DATA design folder (userDesignRoot rung b): the USER index still lands in ~/.claude/3-pillars/design', () => {
  const janitor = path.join(T, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design')
  put(janitor, 'JJJJ0001')
  const r = cli(['--design-dir', janitor, 'board'], { userDir: null })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /JJJJ0001/)
  assert.equal(r.stderr, '')
  assert.deepEqual(dbsIn(path.join(T, '.claude', '3-pillars', 'design')), ['user_scope_index_3ps.db'])
  assert.deepEqual(fs.readdirSync(janitor), ['tasks'], 'the USER cards folder holds no index')
  assert.deepEqual(gitignoresUnder(T), [])
})

test('the ~/.aimaestro rung is gone: validate, show, set and index-verify --all leave ~/.aimaestro and ~/.cache empty and make no pillar-index folder (positive control: the USER and LOCAL index files appear)', () => {
  const user = path.join(T, 'user', 'design')
  put(user, 'UUUU0001')
  const slug = path.join(T, '.claude', 'projects', '-some-slug', 'design')
  put(slug, 'LLLL0001')
  for (const [dd, id] of [[user, 'UUUU0001'], [slug, 'LLLL0001']]) {
    for (const args of [['validate'], ['show', id], ['set', id, 'priority', '2'], ['index-verify', '--all']]) {
      const r = cli(['--design-dir', dd, ...args])
      assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    }
  }
  // Positive control: the redirect took effect, so the empty old locations below are not vacuous.
  assert.deepEqual(dbsIn(path.join(T, '.claude', '3-pillars', 'design')), ['user_scope_index_3ps.db'])
  assert.deepEqual(dbsIn(slug), ['local_scope_index_3ps.db'])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.cache')), [])
  assert.deepEqual(everything(T).filter((p) => path.basename(p) === 'pillar-index'), [])
})

test('an in-tree LOCAL corpus with no slug design folder: show, validate and index-verify --all create no slug design folder', () => {
  const proj = path.join(T, 'proj')
  const dd = path.join(proj, '.claude', 'local', 'design')
  put(dd, 'DDDD4444')
  for (const args of [['show', 'DDDD4444'], ['validate'], ['index-verify', '--all']]) {
    const r = cli(['--design-dir', dd, ...args])
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
  }
  assert.equal(fs.existsSync(path.join(T, '.claude', 'projects')), false, 'no ~/.claude/projects/<slug>/design is created')
  assert.deepEqual(fs.readdirSync(dd), ['tasks'])
})

// DD14 + box 44: the LOCAL slug equals the LOCAL wikimem slug of the same session. The janitor derives it in
// scripts/lib/memory_scopes.py project_slug (re.sub(r"[^A-Za-z0-9]", "-", CLAUDE_PROJECT_DIR or cwd), no realpath), and Claude
// Code names ~/.claude/projects/<slug> the same way from the path the session was opened with. Each expected slug below
// is a LITERAL (only the pid is interpolated, digits pass through the rule), never a second call of slugOf. The fixture
// lives under /tmp so the prefix is literal; Code -> Volumes mirrors ~/Code -> /Volumes/<disk>/Code. The name holds an
// underscore and a dot, so a separators-only rule reddens. Not covered: the harness's 200-character truncate+hash regime.
test('the LOCAL slug is the as-typed spelling, asserted against a literal slug for the ~/Code-like and the /Volumes-like spelling', () => {
  const base = `/tmp/c1slug-${process.pid}`
  fs.rmSync(base, { recursive: true, force: true })
  try {
    const real = path.join(base, 'Volumes', 'my_proj.v2')
    put(path.join(real, '.claude', 'local', 'design'), 'SLUG0044')
    fs.symlinkSync(path.join(base, 'Volumes'), path.join(base, 'Code'))
    const expected = {
      [`${base}/Code/my_proj.v2`]: `-tmp-c1slug-${process.pid}-Code-my-proj-v2`,
      [`${base}/Volumes/my_proj.v2`]: `-tmp-c1slug-${process.pid}-Volumes-my-proj-v2`,
    }
    const slugIn = (out) => {
      const m = out.match(/\/\.claude\/projects\/([^/]+)\/design\/local_scope_index_3ps\.db/)
      assert.ok(m, out)
      return m[1]
    }
    for (const [proj, slug] of Object.entries(expected)) {
      // The tool opened with the path as typed.
      const typed = cli(['--design-dir', path.join(proj, '.claude', 'local', 'design'), 'index-verify'])
      assert.equal(typed.status, 0, typed.stdout + typed.stderr)
      assert.equal(slugIn(typed.stdout), slug, `--design-dir ${proj}`)
      // A session opened at that spelling: cwd is the kernel realpath, CLAUDE_PROJECT_DIR keeps the spelling.
      const session = cli(['index-verify'], { cwd: path.join(proj, '.claude', 'local'), env: { CLAUDE_PROJECT_DIR: proj } })
      assert.equal(session.status, 0, session.stdout + session.stderr)
      assert.equal(slugIn(session.stdout), slug, `session at ${proj}`)
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
  }
})

// The LOCAL slug as index-verify reports it (the folder name under ~/.claude/projects).
const slugOfIndexPath = (out) => {
  const m = out.match(/\/\.claude\/projects\/([^/]+)\/design\/local_scope_index_3ps\.db/)
  assert.ok(m, out)
  return m[1]
}

// typedProjectDir: a STALE CLAUDE_PROJECT_DIR (ENOENT: a removed folder; ENOTDIR: a path through a file) is a legal
// "not this project" answer, so the slug stays the as-typed --design-dir project path. Literal slugs, as above.
test('a stale CLAUDE_PROJECT_DIR (ENOENT, ENOTDIR) leaves the LOCAL slug at the as-typed project path', () => {
  const base = `/tmp/c1stale-${process.pid}`
  fs.rmSync(base, { recursive: true, force: true })
  try {
    const dd = path.join(base, 'proj', '.claude', 'local', 'design')
    put(dd, 'STAL0001')
    fs.writeFileSync(path.join(base, 'a-file'), '')
    for (const stale of [path.join(base, 'gone'), path.join(base, 'a-file', 'x')]) {
      const r = cli(['--design-dir', dd, 'index-verify'], { env: { CLAUDE_PROJECT_DIR: stale } })
      assert.equal(r.status, 0, stale + r.stdout + r.stderr)
      assert.equal(slugOfIndexPath(r.stdout), `-tmp-c1stale-${process.pid}-proj`, stale)
    }
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
  }
})

// typedProjectDir fails fast on any other resolve error. WHERE IT LANDS (traced 2026-11-03): only index-verify reaches the
// in-tree LOCAL slug (resolveIndex returns not-a-corpus for that layout before indexFileFor, so tryIndex never sees it),
// and both index-verify paths catch the throw and exit 2 with `trddgrep: <message>`. A board run is unaffected.
test('a CLAUDE_PROJECT_DIR whose realpath fails with ELOOP: index-verify and index-verify --all exit 2 naming ELOOP; board is unaffected', () => {
  const proj = path.join(T, 'proj')
  const dd = path.join(proj, '.claude', 'local', 'design')
  put(dd, 'LOOP0001')
  fs.symlinkSync(path.join(T, 'loop-b'), path.join(T, 'loop-a'))
  fs.symlinkSync(path.join(T, 'loop-a'), path.join(T, 'loop-b'))
  const env = { CLAUDE_PROJECT_DIR: path.join(T, 'loop-a') }
  for (const args of [['index-verify'], ['index-verify', '--all']]) {
    const r = cli(['--design-dir', dd, ...args], { env })
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, /^trddgrep: ELOOP: too many symbolic links encountered/m, args.join(' '))
  }
  const b = cli(['--design-dir', dd, 'board'], { env })
  assert.equal(b.status, 0, b.stdout + b.stderr)
  assert.match(b.stdout, /LOOP0001/)
  assert.doesNotMatch(b.stderr, /ELOOP/)
})

// CHARACTERIZATION (pending a decision, not a judgment), measured 2026-11-03: CLAUDE_PROJECT_DIR names an ANCESTOR of the
// corpus project. The realpaths differ, so typedProjectDir keeps the found path: the slug is per-corpus (the inner project),
// not the session's. Via --design-dir the found path is as typed (literal slug); from a cwd it is the kernel realpath (on
// macOS /tmp is /private/tmp), whose slug here is the realpath with each / turned into - (every other character is alnum).
test('characterization: a CLAUDE_PROJECT_DIR naming an ANCESTOR of the corpus project keeps the per-corpus slug', () => {
  const base = `/tmp/c1anc-${process.pid}`
  fs.rmSync(base, { recursive: true, force: true })
  try {
    put(path.join(base, 'Volumes', 'outer', 'inner', '.claude', 'local', 'design'), 'ANCS0001')
    fs.symlinkSync(path.join(base, 'Volumes'), path.join(base, 'Code'))
    const env = { CLAUDE_PROJECT_DIR: path.join(base, 'Code', 'outer') }
    const typed = cli(['--design-dir', path.join(base, 'Code', 'outer', 'inner', '.claude', 'local', 'design'), 'index-verify'], { env })
    assert.equal(typed.status, 0, typed.stdout + typed.stderr)
    assert.equal(slugOfIndexPath(typed.stdout), `-tmp-c1anc-${process.pid}-Code-outer-inner`)
    const session = cli(['index-verify'], { cwd: path.join(base, 'Code', 'outer', 'inner', '.claude', 'local'), env })
    assert.equal(session.status, 0, session.stdout + session.stderr)
    assert.equal(slugOfIndexPath(session.stdout), `${fs.realpathSync(base).split('/').join('-')}-Volumes-outer-inner`)
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
  }
})

// CHARACTERIZATION (snapshot, not a judgment), measured 2026-11-03 when C1 shipped: the same PROJECT corpus opened via a
// symlinked spelling (~/Code-like) and via its realpath (/Volumes-like). Normal case: one index file at the realpath
// (env prints the realpath), and the file rows are rekeyed to whichever spelling opened it last (a rebuild of the rows,
// same file, same inode). Tracked case: both spellings warn and walk with the same warning, the tracked file untouched.
// A change in either direction turns this red and forces a decision; accepting the rebuild is recorded on the C1 card.
test('alias characterization: ~/Code-like and /Volumes-like spellings, normal and tracked-database cases', () => {
  const vol = path.join(T, 'vol')
  fs.mkdirSync(path.join(T, 'home'))
  fs.symlinkSync(vol, path.join(T, 'home', 'Code'))
  gitInit(path.join(vol, 'proj'))
  put(path.join(vol, 'proj', 'design'), 'AAAA1111')
  const spellings = [path.join(T, 'home', 'Code', 'proj', 'design'), path.join(vol, 'proj', 'design')]
  const db = path.join(vol, 'proj', 'design', 'project_scope_index_3ps.db')
  const realDb = path.join(fs.realpathSync(vol), 'proj', 'design', 'project_scope_index_3ps.db')
  const Database = createRequire(path.join(ROOT, 'package.json'))('better-sqlite3')
  const rowPaths = () => { const d = new Database(db, { readonly: true }); try { return d.prepare('SELECT path FROM files').all().map((r) => r.path) } finally { d.close() } }
  const cardRel = 'tasks/TRDD-20261023_130000+0200-AAAA1111-probe.md'
  let inode
  for (const sp of [...spellings, spellings[0]]) {
    const b = cli(['--design-dir', sp, 'board'])
    assert.equal(b.status, 0, b.stdout + b.stderr)
    assert.equal(b.stderr, '')
    assert.match(b.stdout, /AAAA1111/)
    assert.equal(indexLine(cli(['--design-dir', sp, 'env']).stdout), `index=${realDb}`)
    assert.deepEqual(rowPaths(), [path.join(sp, cardRel)], 'rows follow the spelling that opened the index')
    inode ??= fs.statSync(db).ino
    assert.equal(fs.statSync(db).ino, inode, 'one file, never replaced')
  }
  fs.rmSync(db)
  for (const side of ['-wal', '-shm']) fs.rmSync(db + side, { force: true })
  fs.writeFileSync(db, '')
  assert.equal(spawnSync('git', ['-C', path.join(vol, 'proj'), 'add', '-f', 'design/project_scope_index_3ps.db']).status, 0)
  for (const sp of spellings) {
    const b = cli(['--design-dir', sp, 'board'])
    assert.equal(b.status, 0, b.stdout + b.stderr)
    assert.match(b.stdout, /AAAA1111/)
    assert.equal(b.stderr, `trddgrep: git does not ignore ${realDb} (it is tracked or un-ignored); the index is NOT built and this answer comes from the full card walk\n`)
    assert.equal(indexLine(cli(['--design-dir', sp, 'env']).stdout), 'index=none not-ignored')
    assert.equal(fs.statSync(db).size, 0)
  }
})

// CHARACTERIZATION (DD2: the corpus test never gates the resolver prrdgrep and specgrep may share), measured 2026-11-03:
// on a specs-only design/ both env verbs print the same lines with --design-dir and from the project cwd, write nothing.
// PRE-C1 PROVENANCE (plan C1 done-when, 2026-11-03): the pre-C1 tree (git archive 1cd9282, built with its own scripts/build.mjs)
// printed byte-identical stdout, stderr and exit codes to the C1 build for all four runs (prrdgrep/specgrep x flag/cwd) on this
// fixture, same fake HOME and flags; the pinned lines below are therefore the pre-C1 output too.
test('prrdgrep env and specgrep env on a specs-only design/: pinned output, nothing written', () => {
  const proj = path.join(T, 'proj')
  gitInit(proj)
  const dd = path.join(proj, 'design')
  fs.mkdirSync(path.join(dd, 'specs'), { recursive: true })
  fs.writeFileSync(path.join(dd, 'specs', 's.md'), '# spec\n')
  const before = everything(T)
  const reason = `reason=no ai-maestro agent registry on this host (${path.join(T, '.aimaestro', 'agents', 'registry.json')})`
  for (const [tool, sub] of [['prrdgrep', 'requirements'], ['specgrep', 'specs']]) {
    const flag = run(tool, ['--design-dir', dd, 'env'])
    assert.equal(flag.status, 0, flag.stdout + flag.stderr)
    assert.equal(flag.stderr, '')
    assert.deepEqual(lines(flag.stdout), ['mode=standalone', reason, `corpus=${path.join(dd, sub)}`, 'corpus_rule=flag'], tool)
    const cwd = run(tool, ['env'], { cwd: proj })
    assert.equal(cwd.status, 0, cwd.stdout + cwd.stderr)
    assert.equal(cwd.stderr, '')
    assert.deepEqual(lines(cwd.stdout), ['mode=standalone', reason, `corpus=${path.join(fs.realpathSync(dd), sub)}`, 'corpus_rule=cwd'], tool)
  }
  assert.deepEqual(everything(T), before, 'env writes nothing')
})
