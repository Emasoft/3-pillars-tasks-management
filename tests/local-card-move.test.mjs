// TRDD-HTWXJ3HD increment 2: `trddgrep move` of a LOCAL card (name ends in _localscope.md, gitignored, so git does not track it)
// moves it with a plain rename — inside tasks/ and across a lifecycle zone into archived/ — and the card stays ignored with
// git status untouched. A tracked project card still moves with `git mv` (a staged rename), and a move never overwrites a card
// already sitting at the destination. Runs the BUILT CLI (bin/lib/trddgrep.mjs) in a mktemp git repo under a fake HOME.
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
const IGNORE_LINE = '**/design/**/*_localscope.md'
let T, PROJ

const git = (...args) => spawnSync('git', ['-C', PROJ, ...args], { encoding: 'utf8' })
function cli(args) {
  const r = spawnSync(NODE, [DIST, ...args], { cwd: PROJ, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.ok(r.status !== null, `trddgrep did not run: ${r.error}`)
  return r
}
const out = (r) => `${r.stdout}${r.stderr}`
const files = (zone) => (fs.existsSync(path.join(PROJ, 'design', zone)) ? fs.readdirSync(path.join(PROJ, 'design', zone)) : [])
const idOf = (name) => name.match(/-([A-Z0-9]{8})-/)[1]

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'local-card-move-'))
  PROJ = path.join(T, 'proj')
  fs.mkdirSync(path.join(PROJ, 'design'), { recursive: true })
  git('init', '-q')
  git('config', 'user.email', 'probe@example.invalid')
  git('config', 'user.name', 'probe')
  fs.writeFileSync(path.join(PROJ, '.gitignore'), `${IGNORE_LINE}\n`)
  git('add', '.gitignore')
  assert.equal(git('commit', '-q', '-m', 'init').status, 0)
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function mint(local) {
  const r = cli(['new', '--title', 'move probe', '--task-type', 'docs', '--author', 'user', ...(local ? ['--local'] : [])])
  assert.equal(r.status, 0, out(r))
  const [name] = files('tasks')
  return { name, id: idOf(name) }
}

test('a LOCAL card moves inside tasks/ and across into archived/ by plain rename: still suffixed, still ignored, git status empty', () => {
  const { name, id } = mint(true)
  assert.match(name, /_localscope\.md$/)
  const inZone = cli(['move', id, 'approval'])
  assert.equal(inZone.status, 0, out(inZone))
  assert.deepEqual(files('tasks'), [name])
  const arch = cli(['move', id, 'cancelled', '--approver', 'user', '--reason', 'probe'])
  assert.equal(arch.status, 0, out(arch))
  assert.doesNotMatch(arch.stdout, /STAGED/, 'a plain-rename move of a LOCAL card claims a staged rename')
  assert.deepEqual(files('tasks'), [])
  assert.deepEqual(files('archived'), [name])
  assert.match(files('archived')[0], /_localscope\.md$/)
  assert.match(fs.readFileSync(path.join(PROJ, 'design', 'archived', name), 'utf8'), /^column: cancelled$/m)
  assert.equal(git('check-ignore', '-q', `design/archived/${name}`).status, 0, 'the archived card is no longer ignored')
  assert.equal(git('status', '--porcelain').stdout, '', 'git status lists something after moving a LOCAL card')
})

test('a tracked project card still moves across a zone with git mv: a staged rename', () => {
  const { name, id } = mint(false)
  assert.doesNotMatch(name, /_localscope/)
  git('add', 'design')
  assert.equal(git('commit', '-q', '-m', 'card').status, 0)
  const arch = cli(['move', id, 'cancelled', '--approver', 'user', '--reason', 'probe'])
  assert.equal(arch.status, 0, out(arch))
  assert.match(arch.stdout, /the rename is STAGED/, 'a git mv move must say its rename is staged')
  assert.deepEqual(files('archived'), [name])
  const status = git('status', '--porcelain').stdout
  assert.match(status, new RegExp(`^R  design/tasks/${name.replace(/[+.]/g, '\\$&')} -> design/archived/${name.replace(/[+.]/g, '\\$&')}$`, 'm'), status)
})

test('a move never overwrites a card already at the destination: refused, source untouched', () => {
  const { name, id } = mint(true)
  fs.mkdirSync(path.join(PROJ, 'design', 'archived'), { recursive: true })
  const dest = path.join(PROJ, 'design', 'archived', name)
  fs.writeFileSync(dest, 'OTHER CARD\n')
  const src = fs.readFileSync(path.join(PROJ, 'design', 'tasks', name), 'utf8')
  const r = cli(['move', id, 'cancelled', '--approver', 'user', '--reason', 'probe'])
  assert.notEqual(r.status, 0, out(r))
  // TRDD-G2RJZ9T5: the file at the destination has the same id, so the duplicate guard answers before the destination check.
  assert.match(out(r), /more than one file carries id/)
  assert.equal(fs.readFileSync(dest, 'utf8'), 'OTHER CARD\n', 'the card at the destination was overwritten')
  assert.equal(fs.readFileSync(path.join(PROJ, 'design', 'tasks', name), 'utf8'), src, 'the refused move changed the source card')
})

// TRDD-6LLCO347: approving staged the rename without the changed fields, and a held index lock left a plain rename with nothing staged.
/** A proposal that waits for the user, committed unless `tracked` is false. */
function proposal(tracked = true) {
  const r = cli(['new', '--title', 'move probe', '--task-type', 'docs', '--author', 'user', '--min-approval', 'user'])
  assert.equal(r.status, 0, out(r))
  const [name] = files('proposals')
  if (tracked) {
    git('add', 'design')
    assert.equal(git('commit', '-q', '-m', 'card').status, 0)
  }
  return { name, id: idOf(name) }
}
const on = (zone, name) => path.join(PROJ, 'design', zone, name)

test('approving a tracked proposal stages the file as it stands on disk', () => {
  const { name, id } = proposal()
  const r = cli(['move', id, 'planned', '--approver', 'user'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /the rename is STAGED/)
  assert.equal(git('show', `:design/tasks/${name}`).stdout, fs.readFileSync(on('tasks', name), 'utf8'))
  assert.match(git('show', `:design/tasks/${name}`).stdout, /^approved: true$/m)
  assert.equal(git('diff', '--quiet').status, 0, 'nothing is left unstaged')
})

test('a held index lock refuses the move, names git, and leaves card and index as they were', () => {
  const { name, id } = proposal()
  const was = fs.readFileSync(on('proposals', name), 'utf8')
  const lock = path.join(PROJ, '.git', 'index.lock')
  for (const args of [['move', id, 'planned', '--approver', 'user'], ['archive', id, '--approver', 'user', '--as', 'cancelled']]) {
    fs.writeFileSync(lock, '')
    const r = cli(args)
    fs.rmSync(lock)
    assert.equal(r.status, 2, out(r))
    assert.match(out(r), /git could not move/)
    assert.match(out(r), /index\.lock/)
    assert.equal(fs.readFileSync(on('proposals', name), 'utf8'), was)
    assert.deepEqual([files('tasks'), files('archived')], [[], []])
    assert.equal(git('status', '--porcelain').stdout, '', 'the index or the tree changed')
  }
})

test('an untracked card in a repository still moves, and git is not made to track it', () => {
  const { name, id } = proposal(false)
  const r = cli(['move', id, 'planned', '--approver', 'user'])
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stdout, /STAGED/)
  assert.deepEqual([files('proposals'), files('tasks')], [[], [name]])
  assert.equal(git('ls-files', 'design').stdout, '')
})

test('a card in a folder that is no repository still moves', () => {
  fs.rmSync(path.join(PROJ, '.git'), { recursive: true, force: true })
  const { name, id } = proposal(false)
  const r = cli(['move', id, 'planned', '--approver', 'user'])
  assert.equal(r.status, 0, out(r))
  assert.deepEqual([files('proposals'), files('tasks')], [[], [name]])
})

test('when git moved the card but cannot stage its changed fields, the verb says so with the command that does, and exits 0', () => {
  for (const [args, zone] of [[['move', 'ID', 'planned', '--approver', 'user'], 'tasks'], [['archive', 'ID', '--approver', 'user', '--as', 'cancelled'], 'archived']]) {
    const { name, id } = proposal()
    // A required filter that refuses the approved or archived text: `git mv` still passes, `git add` of the changed card does not.
    fs.writeFileSync(path.join(PROJ, '.git', 'info', 'attributes'), '*.md filter=broken\n')
    git('config', 'filter.broken.clean', "awk '{print} /^(approved: true|status: archived)$/ {bad=1} END {exit bad}'")
    git('config', 'filter.broken.required', 'true')
    const r = cli(args.map((a) => (a === 'ID' ? id : a)))
    assert.equal(r.status, 0, out(r))
    const said = r.stderr.split('\n').filter((l) => l.includes('could not stage'))
    assert.equal(said.length, 1, out(r))
    const command = /(git -C .* add -- .*)$/.exec(said[0])
    assert.ok(command, said[0])
    git('config', '--remove-section', 'filter.broken')
    fs.rmSync(path.join(PROJ, '.git', 'info', 'attributes'))
    assert.equal(spawnSync('sh', ['-c', command[1]], { encoding: 'utf8' }).status, 0, command[1])
    assert.equal(git('show', `:design/${zone}/${name}`).stdout, fs.readFileSync(on(zone, name), 'utf8'))
    assert.equal(git('commit', '-q', '-m', 'done').status, 0)
    fs.rmSync(on(zone, name))
    git('commit', '-q', '-a', '-m', 'gone')
  }
})

test('when git renames the file and then fails, the card is put back and the move is refused', () => {
  const { name, id } = proposal(false)
  // A file time in the future makes git read the file again at every write of the index, so the failing filter strikes
  // after `git mv` has renamed the file.
  const later = new Date(Date.now() + 3_600_000)
  fs.utimesSync(on('proposals', name), later, later)
  git('add', 'design')
  assert.equal(git('commit', '-q', '-m', 'card').status, 0)
  const was = fs.readFileSync(on('proposals', name), 'utf8')
  fs.writeFileSync(path.join(PROJ, '.git', 'info', 'attributes'), '*.md filter=broken\n')
  git('config', 'filter.broken.clean', 'false')
  git('config', 'filter.broken.required', 'true')
  const r = cli(['move', id, 'planned', '--approver', 'user'])
  assert.equal(r.status, 2, out(r))
  assert.match(out(r), /git could not move/)
  assert.equal(fs.readFileSync(on('proposals', name), 'utf8'), was)
  assert.deepEqual(files('tasks'), [])
  assert.match(git('ls-files', 'design').stdout, /^design\/proposals\//)
})

// TRDD-DIBCTHZJ: git refuses a path spelled through a link into a repository, and a git that runs above a design/ with a .git of its own
// does not see it. Every one of these moves was a refusal, or left a rename in the index that was not on disk.
/** The verbs run from another folder, with the design folder as that project spells it. */
const from = (dir, ...args) => {
  const r = spawnSync(NODE, [DIST, '--design-dir', path.join(dir, 'design'), ...args], { cwd: dir, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stderr, /could not stage/)
  return r
}
/** What git holds of the one card is what stands on disk, in this zone, and nothing is left unstaged. */
function staged(repo, zone) {
  const say = (...args) => spawnSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).stdout
  const [held, ...more] = say('ls-files', '--', '*.md').trim().split('\n')
  assert.deepEqual(more, [], 'the index holds a second card')
  assert.match(held, new RegExp(`(^|/)${zone}/[^/]+\\.md$`))
  assert.equal(say('show', `:${held}`), fs.readFileSync(path.join(repo, held), 'utf8'))
  assert.equal(say('diff', '--name-only'), '')
}

test('a followed card moves, is renamed and is archived through a linked design folder, and the change is staged', () => {
  const { id } = proposal()
  const other = path.join(T, 'other')
  fs.mkdirSync(other)
  fs.symlinkSync(path.join(PROJ, 'design'), path.join(other, 'design'))
  from(other, 'move', id, 'planned', '--approver', 'user')
  staged(PROJ, 'tasks')
  from(other, 'set', id, 'title', 'another title')
  staged(PROJ, 'tasks')
  assert.match(files('tasks')[0], /-another-title\.md$/)
  from(other, 'move', id, 'cancelled', '--approver', 'user', '--reason', 'probe')
  staged(PROJ, 'archived')
})

test('a followed card moves into a zone that is a link: into the same repository with git, into another one or into none as a plain rename', () => {
  for (const where of ['inside', 'elsewhere', 'nowhere']) {
    const inside = where === 'inside'
    const { name, id } = proposal()
    const target = inside ? path.join(PROJ, 'shared', 'tasks') : path.join(T, where, 'tasks')
    fs.mkdirSync(target, { recursive: true })
    if (where === 'elsewhere') assert.equal(spawnSync('git', ['-C', path.join(T, where), 'init', '-q']).status, 0)
    const zone = path.join(PROJ, 'design', 'tasks')
    if (fs.existsSync(zone)) fs.renameSync(zone, path.join(T, `was-${where}`))
    fs.symlinkSync(target, zone)
    from(PROJ, 'move', id, 'planned', '--approver', 'user')
    assert.ok(fs.existsSync(path.join(target, name)))
    assert.equal(git('ls-files', '--', `shared/tasks/${name}`).stdout.trim(), inside ? `shared/tasks/${name}` : '')
  }
})

test('a design folder that is a repository of its own: moves and titles are staged there', () => {
  const { id } = proposal(false)
  const own = path.join(PROJ, 'design')
  const inOwn = (...args) => spawnSync('git', ['-C', own, '-c', 'user.email=probe@example.invalid', '-c', 'user.name=probe', ...args], { encoding: 'utf8' })
  inOwn('init', '-q')
  inOwn('add', 'proposals')
  assert.equal(inOwn('commit', '-q', '-m', 'card').status, 0)
  from(PROJ, 'set', id, 'title', 'another title')
  staged(own, 'proposals')
  from(PROJ, 'move', id, 'planned', '--approver', 'user')
  staged(own, 'tasks')
})

// Release 0.5.0 made these moves; without a git program a LOCAL card was refused with "git says: spawnSync git ENOENT".
test('without a git program a LOCAL card still moves and is renamed, and a refusal for any other card says that git is missing', () => {
  const local = mint(true)
  const empty = path.join(T, 'empty')
  fs.mkdirSync(empty)
  const noGit = (...args) => spawnSync(NODE, [DIST, '--design-dir', path.join(PROJ, 'design'), ...args], { cwd: PROJ, encoding: 'utf8', env: { ...process.env, PATH: empty, HOME: T, NO_COLOR: '1' } })
  const named = noGit('set', local.id, 'title', 'another title')
  assert.equal(named.status, 0, out(named))
  assert.match(files('tasks')[0], /-another-title_localscope\.md$/)
  const gone = noGit('move', local.id, 'cancelled', '--approver', 'user', '--reason', 'probe')
  assert.equal(gone.status, 0, out(gone))
  assert.equal(files('archived').length, 1)
  const other = mint(false)
  for (const r of [noGit('move', other.id, 'cancelled', '--approver', 'user', '--reason', 'probe'), noGit('set', other.id, 'title', 'a third title')]) {
    assert.equal(r.status, 2, out(r))
    assert.match(r.stderr, /No git program was found/)
    assert.doesNotMatch(r.stderr, /ENOENT|git says/)
  }
  assert.deepEqual(files('tasks'), [other.name])
})
