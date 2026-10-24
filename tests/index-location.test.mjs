// C1 (TRDD-G8X0AJ8X): the pillar index lives per scope, inside the project / under ~/.claude, never under ~/.aimaestro or ~/.cache.
// Runs the BUILT CLI (dist/trddgrep.mjs) under a Node 22-25 (better-sqlite3 ABI). No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const CLI = path.join(ROOT, 'dist', 'trddgrep.mjs')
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
const sqliteIn = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.sqlite'))
function findGitignores(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) { if (e.name !== '.git') findGitignores(p, out) } else if (e.name === '.gitignore') out.push(p)
  }
  return out
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped')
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

test('project index lands in .claude/local/pillar-index and is git-ignored', () => {
  const r = projectRun()
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stderr, /could not answer/)
  const dir = path.join(T, 'proj', '.claude', 'local', 'pillar-index')
  const dbs = sqliteIn(dir)
  assert.equal(dbs.length, 1)
  const ignore = path.join(dir, '.gitignore')
  assert.equal(fs.readFileSync(ignore, 'utf8'), '*\n')
  // The ignore file is written BEFORE the index, so a crash in between never leaves an untracked index.
  const gi = fs.statSync(ignore)
  const db = fs.statSync(path.join(dir, dbs[0]))
  assert.ok(gi.mtimeMs <= db.mtimeMs, 'gitignore mtime must be <= sqlite mtime')
  assert.ok(gi.birthtimeMs <= db.birthtimeMs, 'gitignore birthtime must be <= sqlite birthtime')
  const st = git('status', '--porcelain', '--untracked-files=all').stdout
  assert.equal(st.trim(), '?? design/tasks/TRDD-20261023_130000+0200-AAAA1111-probe.md', st)
  const ign = git('status', '--porcelain', '--ignored').stdout
  // git collapses a fully-ignored directory tree to its top entry, so ask check-ignore about the db itself too.
  assert.match(ign, /!! \.claude\//)
  assert.equal(git('check-ignore', '-q', path.join('.claude', 'local', 'pillar-index', dbs[0])).status, 0)
})

test('user index lands in ~/.claude/3-pillars/pillar-index under a redirected HOME', () => {
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  const r = cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(sqliteIn(path.join(T, '.claude', '3-pillars', 'pillar-index')).length, 1)
})

test('no index under ~/.aimaestro or ~/.cache even when they exist', () => {
  projectRun()
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.cache')), [])
})

test('a .gitignore is written only inside the pillar-index folders', () => {
  projectRun()
  put(path.join(T, 'user', 'design'), 'BBBB2222')
  cli(['--design-dir', path.join(T, 'user', 'design'), 'board'])
  const found = findGitignores(T).map((p) => path.relative(T, p)).sort()
  assert.deepEqual(found, [
    path.join('.claude', '3-pillars', 'pillar-index', '.gitignore'),
    path.join('proj', '.claude', 'local', 'pillar-index', '.gitignore'),
  ])
})

// DD14: the LOCAL slug is the AS-TYPED path with every non-alphanumeric character turned into a dash.
const slugOf = (p) => p.replace(/[^A-Za-z0-9]/g, '-')

test('LOCAL slug-layout corpus indexes into the sibling pillar-index, nowhere else', () => {
  const slugDir = path.join(T, '.claude', 'projects', '-some-slug')
  put(path.join(slugDir, 'design'), 'CCCC3333')
  fs.mkdirSync(path.join(T, 'proj'))
  const r = cli(['--design-dir', path.join(slugDir, 'design'), 'board'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /CCCC3333/)
  assert.doesNotMatch(r.stderr, /could not answer/)
  const dir = path.join(slugDir, 'pillar-index')
  assert.equal(sqliteIn(dir).length, 1)
  assert.equal(fs.readFileSync(path.join(dir, '.gitignore'), 'utf8'), '*\n')
  assert.deepEqual(fs.readdirSync(path.join(T, 'proj')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.aimaestro')), [])
  assert.deepEqual(fs.readdirSync(path.join(T, '.cache')), [])
  const found = findGitignores(T).map((p) => path.relative(T, p))
  assert.deepEqual(found, [path.join('.claude', 'projects', '-some-slug', 'pillar-index', '.gitignore')])
  // index-verify now resolves the same directory instead of failing.
  const v = cli(['--design-dir', path.join(slugDir, 'design'), 'index-verify'])
  assert.equal(v.status, 0, v.stdout + v.stderr)
})

test('in-tree LOCAL corpus: the index follows slugOf of the AS-TYPED project path (two spellings, two slugs)', () => {
  const proj = path.join(T, 'proj')
  put(path.join(proj, '.claude', 'local', 'design'), 'DDDD4444')
  const link = path.join(T, 'link')
  fs.symlinkSync(proj, link)
  for (const spelling of [proj, link]) {
    const r = cli(['--design-dir', path.join(spelling, '.claude', 'local', 'design'), 'board'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.doesNotMatch(r.stderr, /could not answer/)
    assert.equal(sqliteIn(path.join(T, '.claude', 'projects', slugOf(spelling), 'pillar-index')).length, 1, spelling)
  }
  assert.notEqual(slugOf(proj), slugOf(link))
  assert.deepEqual(fs.readdirSync(path.join(T, '.claude', 'projects')).sort(), [slugOf(link), slugOf(proj)].sort())
  assert.equal(fs.existsSync(path.join(proj, '.claude', 'local', 'pillar-index')), false)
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
  assert.equal(sqliteIn(path.join(T, '.claude', 'projects', '-some-slug', 'pillar-index')).length, 1)
})

test('board output is byte-identical with and without --no-index', () => {
  const a = projectRun()
  const b = cli(['--design-dir', path.join(T, 'proj', 'design'), 'board', '--no-index'])
  assert.equal(b.status, 0, b.stderr)
  assert.equal(a.stdout, b.stdout)
  assert.match(a.stdout, /AAAA1111/)
})
