// C1 (TRDD-G8X0AJ8X): the pillar index lives in a `design` folder per scope (project_scope_/local_scope_/user_scope_index_3ps.db), never under ~/.aimaestro or ~/.cache.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a Node 22-26. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// WHY (TRDD-J5KNKAPR): the fixtures under os.tmpdir() must have no Git repository above them. A TMPDIR inside one would give
// them one, so /tmp is taken then.
const inRepository = (dir) => fs.existsSync(path.join(dir, '.git')) || (path.dirname(dir) !== dir && inRepository(path.dirname(dir)))
if (inRepository(fs.realpathSync(os.tmpdir()))) process.env.TMPDIR = '/tmp'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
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
function cli(args) {
  return spawnSync(NODE, [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
}
const git = (...a) => spawnSync('git', ['-C', path.join(T, 'proj'), ...a], { encoding: 'utf8' })
const dbsIn = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('_index_3ps.db'))
function findGitignores(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== '.git') findGitignores(p, out) } else if (e.name === '.gitignore') out.push(p)
  }
  return out
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'index-location-'))
  // The old locations exist, so a surviving ~/.aimaestro or ~/.cache rung would fire.
  fs.mkdirSync(path.join(T, '.aimaestro'))
  fs.mkdirSync(path.join(T, '.cache'))
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

function projectRun() {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  put(path.join(T, 'proj', 'design'), 'AAAA1111')
  return cli(['--design-dir', path.join(T, 'proj', 'design'), 'board'])
}

// ONE line covers .db, -wal, -shm, -journal and .db.heal.json (plan DD2); .db.lock is checked too because the plan's C1 row lists it, though no index code creates one.
const IGNORE_LINES = ['*_index_3ps.db*']
const CARD_STATUS = '?? design/tasks/TRDD-20261023_130000+0200-AAAA1111-probe.md'

test('project index lands in design/project_scope_index_3ps.db and is git-ignored', () => {
  const r = projectRun()
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stderr, /could not answer/)
  const dir = path.join(T, 'proj', 'design')
  assert.deepEqual(dbsIn(dir), ['project_scope_index_3ps.db'])
  const ignore = path.join(dir, '.gitignore')
  assert.deepEqual(fs.readFileSync(ignore, 'utf8').split('\n'), [...IGNORE_LINES, ''])
  // The ignore file is written BEFORE the index, so a crash in between never leaves an untracked index.
  const gi = fs.statSync(ignore)
  const db = fs.statSync(path.join(dir, 'project_scope_index_3ps.db'))
  assert.ok(gi.mtimeMs <= db.mtimeMs, 'gitignore mtime must be <= db mtime')
  assert.ok(gi.birthtimeMs <= db.birthtimeMs, 'gitignore birthtime must be <= db birthtime')
  // The tool's own design/.gitignore is the one new untracked file; the index and its sidecars are not listed.
  const st = git('status', '--porcelain', '--untracked-files=all').stdout.trim().split('\n').sort()
  assert.deepEqual(st, ['?? design/.gitignore', CARD_STATUS], st.join('\n'))
  for (const f of ['project_scope_index_3ps.db', 'project_scope_index_3ps.db-wal', 'project_scope_index_3ps.db-shm', 'project_scope_index_3ps.db-journal', 'project_scope_index_3ps.db.heal.json', 'project_scope_index_3ps.db.lock']) {
    assert.equal(git('check-ignore', '-q', path.join('design', f)).status, 0, f)
  }
  assert.equal(fs.existsSync(path.join(T, 'proj', '.claude')), false, 'nothing may be created under the project .claude/')
  // git check-ignore -v names the tool's one line as the rule for the index and its three SQLite sidecars; the card is not ignored.
  const sidecars = ['', '-wal', '-shm', '-journal'].map((s) => path.join('design', `project_scope_index_3ps.db${s}`))
  const v = git('check-ignore', '-v', ...sidecars)
  assert.equal(v.status, 0, v.stdout + v.stderr)
  assert.deepEqual(v.stdout.trim().split('\n').map((l) => l.split('\t')[0]), sidecars.map(() => 'design/.gitignore:1:*_index_3ps.db*'))
  assert.equal(git('check-ignore', '-q', path.join('design', 'tasks', 'TRDD-20261023_130000+0200-AAAA1111-probe.md')).status, 1)
})

test('NEUTER: without the design/.gitignore the same index is NOT git-ignored (the test above can fail)', () => {
  const r = projectRun()
  assert.equal(r.status, 0, r.stdout + r.stderr)
  fs.rmSync(path.join(T, 'proj', 'design', '.gitignore'))
  assert.notEqual(git('check-ignore', '-q', path.join('design', 'project_scope_index_3ps.db')).status, 0)
  assert.match(git('status', '--porcelain', '--untracked-files=all').stdout, /\?\? design\/project_scope_index_3ps\.db\n/)
})

test('an existing design/.gitignore keeps its content and only the missing lines are appended (no trailing newline too)', () => {
  const dd = path.join(T, 'proj', 'design')
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  put(dd, 'AAAA1111')
  fs.writeFileSync(path.join(dd, '.gitignore'), 'keep-me\n*_index_3ps.db')
  for (let i = 0; i < 2; i++) assert.equal(cli(['--design-dir', dd, 'board']).status, 0)
  assert.deepEqual(fs.readFileSync(path.join(dd, '.gitignore'), 'utf8').split('\n'), ['keep-me', '*_index_3ps.db', ...IGNORE_LINES, ''])
})

test('lint and validate stay clean and unchanged with the index, its -wal/-shm and design/.gitignore present', () => {
  const dd = path.join(T, 'proj', 'design')
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  put(dd, 'AAAA1111')
  const run = (tool, verb) => spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), '--design-dir', dd, verb], {
    encoding: 'utf8', env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
  const tools = [['trddgrep', 'lint'], ['trddgrep', 'validate'], ['prrdgrep', 'lint'], ['specgrep', 'lint']]
  const before = tools.map(([t, v]) => run(t, v))
  assert.equal(cli(['--design-dir', dd, 'board']).status, 0)
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db-wal'), 'x')
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db-shm'), 'x')
  assert.ok(fs.existsSync(path.join(dd, '.gitignore')))
  tools.forEach(([t, v], i) => {
    const after = run(t, v)
    assert.equal(after.status, before[i].status, `${t} ${v}`)
    assert.equal(after.stdout, before[i].stdout, `${t} ${v}`)
    assert.equal(after.stderr, before[i].stderr, `${t} ${v}`)
    assert.doesNotMatch(after.stdout + after.stderr, /_index_3ps|\.gitignore/)
  })
  assert.equal(before[0].status, 0, before[0].stdout + before[0].stderr)
  assert.equal(before[1].status, 0, before[1].stdout + before[1].stderr)
})

test('user index lands in ~/.claude/3-pillars/design/user_scope_index_3ps.db under a redirected HOME', () => {
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  const r = cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(dbsIn(path.join(T, '.claude', '3-pillars', 'design')), ['user_scope_index_3ps.db'])
  assert.deepEqual(fs.readdirSync(path.join(T, 'user', 'design')).sort(), ['tasks'])
})

test('a changed USER root rebuilds the one USER index instead of answering from the old root', () => {
  const userCli = (root, args) => spawnSync(NODE, [CLI, '--design-dir', root, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: root, NO_COLOR: '1' },
  })
  const a = path.join(T, 'userA', 'design')
  const b = path.join(T, 'userB', 'design')
  put(a, 'BBBB2222')
  put(b, 'CCCC3333')
  const ra = userCli(a, ['board'])
  assert.match(ra.stdout, /BBBB2222/)
  const rb = userCli(b, ['board'])
  assert.equal(rb.status, 0, rb.stdout + rb.stderr)
  assert.match(rb.stdout, /CCCC3333/)
  assert.doesNotMatch(rb.stdout, /BBBB2222/)
  assert.deepEqual(dbsIn(path.join(T, '.claude', '3-pillars', 'design')), ['user_scope_index_3ps.db'])
})

test('no index under ~/.aimaestro or ~/.cache even when they exist', () => {
  projectRun()
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.cache')), [])
})

test('a .gitignore is written only for the PROJECT index, in the project design folder', () => {
  projectRun()
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  put(path.join(T, '.claude', 'projects', '-some-slug', 'design'), 'CCCC3333')
  cli(['--design-dir', path.join(T, '.claude', 'projects', '-some-slug', 'design'), 'board'])
  const found = findGitignores(T).map((p) => path.relative(T, p)).sort()
  assert.deepEqual(found, [path.join('proj', 'design', '.gitignore')])
})

// DD14: the LOCAL slug is the AS-TYPED path with every non-alphanumeric character turned into a dash.
const slugOf = (p) => p.replace(/[^A-Za-z0-9]/g, '-')

test('LOCAL slug-layout corpus indexes into its own design folder, nowhere else', () => {
  const slugDir = path.join(T, '.claude', 'projects', '-some-slug')
  put(path.join(slugDir, 'design'), 'CCCC3333')
  fs.mkdirSync(path.join(T, 'proj'))
  const r = cli(['--design-dir', path.join(slugDir, 'design'), 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /CCCC3333/)
  assert.doesNotMatch(r.stderr, /could not answer/)
  assert.deepEqual(dbsIn(path.join(slugDir, 'design')), ['local_scope_index_3ps.db'])
  assert.deepEqual(fs.readdirSync(slugDir), ['design'])
  assert.deepEqual(fs.readdirSync(path.join(T, 'proj')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.cache')), [])
  assert.deepEqual(findGitignores(T), [])
  // index-verify now resolves the same file instead of failing.
  const v = cli(['--design-dir', path.join(slugDir, 'design'), 'index-verify'])
  assert.equal(v.status, 0, v.stdout + v.stderr)
  assert.match(v.stdout, /local_scope_index_3ps\.db/)
})


test('in-tree LOCAL corpus (cards only in-tree): no index, no slug folder, exit 0, walk results, no warning', () => {
  const proj = path.join(T, 'proj')
  put(path.join(proj, '.claude', 'local', 'design'), 'DDDD4444')
  const link = path.join(T, 'link')
  fs.symlinkSync(proj, link)
  for (const spelling of [proj, link]) {
    const r = cli(['--design-dir', path.join(spelling, '.claude', 'local', 'design'), 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /DDDD4444/)
    assert.equal(r.stderr, '', 'silent by design')
  }
  assert.equal(fs.existsSync(path.join(T, '.claude')), false, 'no ~/.claude/projects/<slug>/design (nor anything else) is created')
  assert.deepEqual(fs.readdirSync(path.join(proj, '.claude', 'local', 'design')), ['tasks'])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
})
test('LOCAL board output is byte-identical with and without --no-index', () => {
  const dd = path.join(T, '.claude', 'projects', '-some-slug', 'design')
  put(dd, 'EEEE5555')
  const a = cli(['--design-dir', dd, 'board'])
  const b = cli(['--design-dir', dd, 'board', '--no-index'])
  assert.equal(a.status, 0, a.stderr)
  assert.equal(b.status, 0, b.stderr)
  assert.equal(a.stdout, b.stdout)
  assert.match(a.stdout, /EEEE5555/)
  assert.deepEqual(dbsIn(dd), ['local_scope_index_3ps.db'])
})

test('board output is byte-identical with and without --no-index', () => {
  const a = projectRun()
  const b = cli(['--design-dir', path.join(T, 'proj', 'design'), 'board', '--no-index'])
  assert.equal(b.status, 0, b.stderr)
  assert.equal(a.stdout, b.stdout)
  assert.match(a.stdout, /AAAA1111/)
})

// ---- C1 fixes (plan 0.2.12): corpus test, LOCAL build rule, USER classification, env prediction, fail-closed ignore check ----
const ownHome = (extra = {}) => ({ ...process.env, HOME: T, NO_COLOR: '1', ...extra })
function cliNoUserDir(args) {
  const env = ownHome()
  delete env.PILLARS_USER_DESIGN_DIR
  return spawnSync(NODE, [CLI, ...args], { encoding: 'utf8', env })
}
const everything = (dir, out = []) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    out.push(path.relative(T, p))
    if (e.isDirectory() && e.name !== '.git') everything(p, out)
  }
  return out.sort()
}

test('a specs-only design/ gets no index and no .gitignore, and board still exits 0', () => {
  const dd = path.join(T, 'proj', 'design')
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  fs.mkdirSync(path.join(dd, 'specs'), { recursive: true })
  fs.writeFileSync(path.join(dd, 'specs', 's.md'), '# spec\n')
  const before = everything(T)
  const r = cli(['--design-dir', dd, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(everything(T), before)
})

test('LOCAL slug design/ without cards (fails the corpus test): nothing created, no warning', () => {
  const dd = path.join(T, '.claude', 'projects', '-some-slug', 'design')
  fs.mkdirSync(path.join(dd, 'specs'), { recursive: true })
  const before = everything(T)
  const r = cli(['--design-dir', dd, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stderr, '')
  assert.deepEqual(everything(T), before)
})

test('cards in both the in-tree and the slug folder: the slug folder builds the LOCAL index, the in-tree folder builds none', () => {
  const proj = path.join(T, 'proj')
  put(path.join(proj, '.claude', 'local', 'design'), 'INTR0001')
  const slugDd = path.join(T, '.claude', 'projects', slugOf(proj), 'design')
  put(slugDd, 'SLUG0001')
  const inTree = cli(['--design-dir', path.join(proj, '.claude', 'local', 'design'), 'board'])
  assert.match(inTree.stdout, /INTR0001/)
  assert.deepEqual(dbsIn(slugDd), [])
  const slug = cli(['--design-dir', slugDd, 'board'])
  assert.match(slug.stdout, /SLUG0001/)
  assert.doesNotMatch(slug.stdout, /INTR0001/)
  assert.deepEqual(dbsIn(slugDd), ['local_scope_index_3ps.db'])
})

for (const [rung, janitor] of [['no janitor DATA design/ folder', false], ['a janitor DATA design/ folder present', true]]) {
  test(`~/.claude/3-pillars/design is classed USER on userDesignRoot() with ${rung}: user index, no .gitignore`, () => {
    if (janitor) fs.mkdirSync(path.join(T, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design'), { recursive: true })
    const dd = path.join(T, '.claude', '3-pillars', 'design')
    put(dd, 'USER0001')
    const env = cliNoUserDir(['--design-dir', dd, 'env'])
    assert.equal(env.status, 0, env.stdout + env.stderr)
    assert.ok(env.stdout.split('\n').includes(`index=${path.join(fs.realpathSync(T), '.claude', '3-pillars', 'design', 'user_scope_index_3ps.db')}`) || env.stdout.split('\n').includes(`index=${path.join(T, '.claude', '3-pillars', 'design', 'user_scope_index_3ps.db')}`), env.stdout)
    const r = cliNoUserDir(['--design-dir', dd, 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.deepEqual(dbsIn(dd), ['user_scope_index_3ps.db'])
    assert.deepEqual(findGitignores(T), [])
  })
}

test('env predicts the index decision for each reason and writes nothing', () => {
  const idx = (out) => out.split('\n').find((l) => l.startsWith('index='))
  const run = (dd) => { const before = everything(T); const r = cli(['--design-dir', dd, 'env']); assert.equal(r.status, 0, r.stdout + r.stderr); assert.deepEqual(everything(T), before, 'env writes nothing'); return idx(r.stdout) }
  // not-a-corpus
  const specs = path.join(T, 'specsproj', 'design')
  fs.mkdirSync(path.join(specs, 'specs'), { recursive: true })
  assert.equal(run(specs), 'index=none not-a-corpus')
  // PROJECT, line not yet present, then plain path after a build
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  const real = fs.realpathSync(dd)
  assert.equal(run(dd), `index=${path.join(real, 'project_scope_index_3ps.db')} (ignore line not yet present)`)
  assert.equal(cli(['--design-dir', dd, 'board']).status, 0)
  assert.equal(run(dd), `index=${path.join(real, 'project_scope_index_3ps.db')}`)
  // git-unavailable: a .git entry that git cannot read (garbage HEAD); PROJECT builds behind the re-read line
  const bad = path.join(T, 'bad')
  fs.mkdirSync(path.join(bad, '.git'), { recursive: true })
  fs.writeFileSync(path.join(bad, '.git', 'HEAD'), 'garbage\n')
  put(path.join(bad, 'design'), 'BBBB2222')
  fs.writeFileSync(path.join(bad, 'design', '.gitignore'), '*_index_3ps.db*\n')
  assert.equal(run(path.join(bad, 'design')), `index=${path.join(fs.realpathSync(bad), 'design', 'project_scope_index_3ps.db')} git-unavailable`)
  // not-ignored: the USER index folder lies inside a git work tree that does not ignore it
  assert.equal(spawnSync('git', ['init', '-q', T]).status, 0)
  put(path.join(T, 'user', 'design'), 'UUUU0002')
  assert.equal(run(path.join(T, 'user', 'design')), 'index=none not-ignored')
})

test('fail-closed: a tracked index prints the warning, writes no new index and answers from the walk', () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db'), '')
  assert.equal(git('add', '-f', 'design/project_scope_index_3ps.db').status, 0)
  const r = cli(['--design-dir', dd, 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /AAAA1111/)
  assert.match(r.stderr, /git does not ignore .*project_scope_index_3ps\.db/)
  assert.equal(fs.statSync(path.join(dd, 'project_scope_index_3ps.db')).size, 0, 'the tracked file is untouched')
  assert.equal(cli(['--design-dir', dd, 'env']).stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none not-ignored')
})

// TRDD-YEQ6XT3E: env must predict what the build reaches when the PROJECT ignore line is absent, with read-only checks only.
test('a tracked PROJECT index with no ignore line: env predicts not-ignored and writes nothing; the build refuses it the same way', () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db'), '')
  assert.equal(git('add', '-f', 'design/project_scope_index_3ps.db').status, 0)
  const before = everything(T)
  const e = cli(['--design-dir', dd, 'env'])
  assert.equal(e.status, 0, e.stdout + e.stderr)
  assert.equal(e.stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none not-ignored')
  assert.deepEqual(everything(T), before, 'env writes nothing')
  const b = cli(['--design-dir', dd, 'board'])
  assert.equal(b.status, 0, b.stdout + b.stderr)
  assert.match(b.stdout, /AAAA1111/)
  assert.match(b.stderr, /git does not ignore .*project_scope_index_3ps\.db/)
  assert.equal(fs.statSync(path.join(dd, 'project_scope_index_3ps.db')).size, 0, 'the tracked file is untouched')
  assert.equal(cli(['--design-dir', dd, 'env']).stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none not-ignored')
})

test('an unwritable design/ with no .gitignore: env predicts ignore-unwritable and writes nothing', { skip: process.getuid?.() === 0 && 'running as root: chmod 555 does not stop root from writing' }, () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  const before = everything(T)
  fs.chmodSync(dd, 0o555)
  try {
    const e = cli(['--design-dir', dd, 'env'])
    assert.equal(e.status, 0, e.stdout + e.stderr)
    assert.equal(e.stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none ignore-unwritable')
    assert.deepEqual(everything(T), before, 'env writes nothing')
  } finally {
    fs.chmodSync(dd, 0o755)
  }
})

test('a tracked PROJECT index in an unwritable design/ with no .gitignore: env predicts ignore-unwritable, as the build does', { skip: process.getuid?.() === 0 && 'running as root: chmod 555 does not stop root from writing' }, () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db'), '')
  assert.equal(git('add', '-f', 'design/project_scope_index_3ps.db').status, 0)
  fs.chmodSync(dd, 0o555)
  try {
    const before = everything(T)
    const e = cli(['--design-dir', dd, 'env'])
    assert.equal(e.status, 0, e.stdout + e.stderr)
    assert.equal(e.stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none ignore-unwritable')
    assert.deepEqual(everything(T), before, 'env writes nothing')
    const b = cli(['--design-dir', dd, 'board'])
    assert.equal(b.status, 0, b.stdout + b.stderr)
    assert.match(b.stdout, /AAAA1111/)
    assert.match(b.stderr, /cannot write .*\.gitignore/)
    assert.equal(fs.statSync(path.join(dd, 'project_scope_index_3ps.db')).size, 0, 'the tracked file is untouched')
  } finally {
    fs.chmodSync(dd, 0o755)
  }
})

test('a writable untracked PROJECT index with no ignore line: env still predicts the index path', () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  const e = cli(['--design-dir', dd, 'env'])
  assert.equal(e.status, 0, e.stdout + e.stderr)
  assert.equal(e.stdout.split('\n').find((l) => l.startsWith('index=')), `index=${path.join(fs.realpathSync(dd), 'project_scope_index_3ps.db')} (ignore line not yet present)`)
})

// TRDD-YEQ6XT3E: a design/ folder that is its own git repository inside the project repository: env and build still agree.
test('a tracked PROJECT index in a nested git repository (design/ is its own repo): env predicts not-ignored, as the build does', () => {
  assert.equal(spawnSync('git', ['init', '-q', path.join(T, 'proj')]).status, 0)
  const dd = path.join(T, 'proj', 'design')
  put(dd, 'AAAA1111')
  assert.equal(spawnSync('git', ['init', '-q', dd]).status, 0)
  fs.writeFileSync(path.join(dd, 'project_scope_index_3ps.db'), '')
  assert.equal(spawnSync('git', ['-C', dd, 'add', '-f', 'project_scope_index_3ps.db']).status, 0)
  const e = cli(['--design-dir', dd, 'env'])
  assert.equal(e.status, 0, e.stdout + e.stderr)
  assert.equal(e.stdout.split('\n').find((l) => l.startsWith('index=')), 'index=none not-ignored')
  const b = cli(['--design-dir', dd, 'board'])
  assert.equal(b.status, 0, b.stdout + b.stderr)
  assert.match(b.stdout, /AAAA1111/)
  assert.match(b.stderr, /git does not ignore .*project_scope_index_3ps\.db/)
})
