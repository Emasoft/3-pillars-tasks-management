// TRDD-FVGJ5Q3D: `trddgrep set <id> title <t>` renames the card file with `git mv`, which STAGES the rename in
// the caller's index. That staging is kept (the board rule prescribes `git mv`, and a plain rename would leave the
// new path untracked), but it must never be SILENT: an unannounced staged rename was swept into an unrelated
// commit (b07f5e2). These tests pin the announcement (one stdout line, repo-relative paths), the staged R entry,
// the untracked-card case (moved, nothing staged, nothing announced), and the help sentence.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME in a throwaway git repo. No Node 22-26 => FAIL loudly.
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
const OLD_REL = 'design/tasks/TRDD-20261023_130000+0200-AAAA1111-probe.md'
const NEW_REL = 'design/tasks/TRDD-20261023_130000+0200-AAAA1111-new-title.md'
const STAGED_LINE = `staged rename: ${OLD_REL} -> ${NEW_REL}`
let T, REPO

// Long enough (~30 lines) that the three lines a title set rewrites (title, updated, H1) keep git's
// similarity index well above its 50% rename threshold, so the index shows R and not D plus A.
function card(id) {
  return [
    '---', `trdd-id: ${id}`, 'title: probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', '# probe', '',
    '## Notes', 'first note line', 'second note line', 'third note line', 'fourth note line', '',
    '## Done when', '- [ ] one', '- [ ] two', '- [ ] three', '',
  ].join('\n')
}
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function git(...args) {
  const r = spawnSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...args], { cwd: REPO, encoding: 'utf8' })
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`)
  return r.stdout
}
function cli(args, { designDir = path.join(REPO, 'design'), cwd = ROOT } = {}) {
  const r = spawnSync(NODE, [DIST, '--design-dir', designDir, ...args], {
    cwd, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' },
  })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
function assertStagedRename(r) {
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(r.stdout.split('\n').includes(STAGED_LINE), `no "${STAGED_LINE}" line:\n${r.stdout}`)
  assert.ok(fs.existsSync(path.join(REPO, NEW_REL)), 'the new path is missing')
  assert.ok(!fs.existsSync(path.join(REPO, OLD_REL)), 'the old path is still there')
  assert.match(git('diff', '--cached', '--name-status'), new RegExp(`^R\\d*\\t${escapeRe(OLD_REL)}\\t${escapeRe(NEW_REL)}$`, 'm'))
  assert.match(fs.readFileSync(path.join(REPO, NEW_REL), 'utf8'), /^title: new title$/m)
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  // os.tmpdir() is NOT realpath'd on purpose: on macOS it is /var/…, while git reports /private/var/….
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'set-title-rename-'))
  REPO = path.join(T, 'proj')
  fs.mkdirSync(path.join(REPO, 'design', 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(REPO, OLD_REL), card('AAAA1111'))
  git('init', '-q')
  git('add', '--', OLD_REL)
  git('commit', '-qm', 'init')
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('set title on a tracked card: renames via git mv, stages the R entry, and announces it on one stdout line', () => {
  assertStagedRename(cli(['set', 'AAAA1111', 'title', 'new title']))
})


test('set title on a LOCAL-named card keeps the _localscope suffix (the slug excludes it, so a rename cannot drop it)', () => {
  const rel = 'design/tasks/TRDD-20261023_130000+0200-BBBB2222-probe_localscope.md'
  fs.writeFileSync(path.join(REPO, rel), card('BBBB2222'))
  const r = cli(['set', 'BBBB2222', 'title', 'renamed local'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const next = 'design/tasks/TRDD-20261023_130000+0200-BBBB2222-renamed-local_localscope.md'
  assert.ok(fs.existsSync(path.join(REPO, next)), `missing ${next}: ${fs.readdirSync(path.join(REPO, 'design', 'tasks'))}`)
  assert.ok(!fs.existsSync(path.join(REPO, rel)), 'the old path is still there')
  assert.match(fs.readFileSync(path.join(REPO, next), 'utf8'), /^title: renamed local$/m)
})
test('set title from a cwd outside the repo, through a symlinked --design-dir: the same repo-relative paths', () => {
  const link = path.join(T, 'link-to-proj')
  fs.symlinkSync(REPO, link)
  assertStagedRename(cli(['set', 'AAAA1111', 'title', 'new title'], { designDir: path.join(link, 'design'), cwd: T }))
})

test('set title on an UNTRACKED card in a git repo: the file moves, nothing is staged, no staged line is printed', () => {
  const oldRel = 'design/tasks/TRDD-20261023_130000+0200-BBBB2222-probe.md'
  const newRel = 'design/tasks/TRDD-20261023_130000+0200-BBBB2222-new-title.md'
  fs.writeFileSync(path.join(REPO, oldRel), card('BBBB2222'))
  const r = cli(['set', 'BBBB2222', 'title', 'new title'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!r.stdout.includes('staged rename:'), r.stdout)
  assert.equal(git('diff', '--cached', '--name-status'), '')
  assert.ok(fs.existsSync(path.join(REPO, newRel)), 'the new path is missing')
  assert.ok(!fs.existsSync(path.join(REPO, oldRel)), 'the old path is still there')
})

// TRDD-6LLCO347: a held index lock made the rename a plain one, with nothing staged and nothing said.
test('set title on a tracked card is refused when git cannot rename it, and nothing changes', () => {
  const was = fs.readFileSync(path.join(REPO, OLD_REL), 'utf8')
  fs.writeFileSync(path.join(REPO, '.git', 'index.lock'), '')
  const r = cli(['set', 'AAAA1111', 'title', 'new title'])
  fs.rmSync(path.join(REPO, '.git', 'index.lock'))
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /git could not rename/)
  assert.match(r.stderr, /index\.lock/)
  assert.equal(fs.readFileSync(path.join(REPO, OLD_REL), 'utf8'), was)
  assert.ok(!fs.existsSync(path.join(REPO, NEW_REL)), 'the new path was made')
  assert.equal(git('status', '--porcelain'), '')
})

test('set title in a folder that is no repository renames the file', () => {
  fs.rmSync(path.join(REPO, '.git'), { recursive: true, force: true })
  const r = cli(['set', 'AAAA1111', 'title', 'new title'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(fs.existsSync(path.join(REPO, NEW_REL)) && !fs.existsSync(path.join(REPO, OLD_REL)))
})

test('set on a non-title field prints no staged-rename line and stages nothing', () => {
  const r = cli(['set', 'AAAA1111', 'priority', '2'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!r.stdout.includes('staged rename:'), r.stdout)
  assert.equal(git('diff', '--cached', '--name-status'), '')
})

test('the help text of set says when a title change stages the rename and when it does not', () => {
  const r = cli(['help'])
  // The help wraps its prose over several indented lines; compare with the whitespace collapsed.
  const flat = r.stdout.replace(/\s+/g, ' ')
  assert.ok(flat.includes(
    "In a git repo, a tracked card's title change renames the file with git mv, which stages the rename; " +
    'commit it by naming both paths, or unstage it with git restore --staged. An untracked card is renamed without staging.',
  ), r.stdout)
})
