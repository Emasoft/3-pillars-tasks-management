// `env` reports the PRRD state and the author `new` would record without --author; the corpus `help` output says what
// happens without --author. Runs the BUILT bundle (bin/lib/trddgrep.mjs) under a fake HOME and a temp corpus.
// Nothing here skips: a skipped arm would report green while proving nothing.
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

const PRRD_DEMO = '---\nproject-id: demo\n---\n\n# PRRD probe\n'
const PRRD_NO_ID = '---\ntitle: probe\n---\n\n# PRRD probe\n'
// readProjectId's reason when the PRRD file is unreadable or absent.
const ABSENT = /^prrd_project_id=none \(no project-id: .*PRRD\.md is unreadable or absent\)$/m

let T

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLI cannot run, this test must not be skipped')
  assert.ok(fs.existsSync(DIST), `bin/lib/trddgrep.mjs is missing — run npm run build (looked at ${DIST})`)
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'new-author-'))
  fs.mkdirSync(path.join(T, 'home'))
})

afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

/** A corpus folder with the lifecycle folders; `prrd` is the PRRD text, or null for no PRRD file. */
function corpus(dir, prrd) {
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(dir, z), { recursive: true })
  if (prrd !== null) {
    fs.mkdirSync(path.join(dir, 'requirements'), { recursive: true })
    fs.writeFileSync(path.join(dir, 'requirements', 'PRRD.md'), prrd)
  }
  return dir
}

function cli(args, { cwd = T } = {}) {
  const env = {
    ...process.env, HOME: path.join(T, 'home'), USERPROFILE: path.join(T, 'home'), TMPDIR: T, TEMP: T, TMP: T,
    NO_COLOR: '1', XDG_CACHE_HOME: path.join(T, 'home', '.cache'),
  }
  const r = spawnSync(NODE, [DIST, ...args], { cwd, env, encoding: 'utf8' })
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '' }
}

/** Every file under `dir` with its bytes, so any added, removed or rewritten file shows up as a difference. */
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

/** The text of every card in tasks/ and proposals/. */
function cardTexts(dd) {
  return ['tasks', 'proposals'].flatMap((z) => {
    const d = path.join(dd, z)
    if (!fs.existsSync(d)) return []
    return fs.readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => fs.readFileSync(path.join(d, f), 'utf8'))
  })
}

test('a PRRD project-id is the author env reports, and new records that author without --author', () => {
  const dd = corpus(path.join(T, 'proj', 'design'), PRRD_DEMO)
  const before = snapshot(dd)
  const r = cli(['--design-dir', dd, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /^prrd_project_id=demo$/m)
  assert.match(r.stdout, /^new_author=main-agent@demo \(from PRRD project-id\)$/m)
  assert.deepEqual(snapshot(dd), before, 'env wrote into the corpus')
  const made = cli(['--design-dir', dd, 'new', '--title', 'probe demo', '--task-type', 'bugfix', '--body', 'b'])
  assert.equal(made.status, 0, made.stdout + made.stderr)
  assert.ok(cardTexts(dd).some((t) => /^created-by: main-agent@demo$/m.test(t)), 'new did not record main-agent@demo')
})

test('no PRRD: env names the project folder, and new records main-agent@<folder name> without --author', () => {
  const dd = corpus(path.join(T, 'myproj'), null)
  const r = cli(['--design-dir', dd, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, ABSENT)
  assert.match(r.stdout, /^new_author=main-agent@myproj \(from project folder name\)$/m)
  const made = cli(['--design-dir', dd, 'new', '--title', 'probe myproj', '--task-type', 'bugfix', '--body', 'b'])
  assert.equal(made.status, 0, made.stdout + made.stderr)
  assert.ok(cardTexts(dd).some((t) => /^created-by: main-agent@myproj$/m.test(t)), 'new did not record main-agent@myproj')
})

test('no PRRD and a folder name that normalizes to nothing: env says none, new refuses without --author and writes nothing', () => {
  const dd = corpus(path.join(T, 'true'), null)
  const before = snapshot(dd)
  const r = cli(['--design-dir', dd, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, ABSENT)
  assert.match(r.stdout, /^new_author=none \(pass --author\)$/m)
  assert.deepEqual(snapshot(dd), before, 'env wrote into the corpus')
  const made = cli(['--design-dir', dd, 'new', '--title', 'probe true', '--task-type', 'bugfix', '--body', 'b'])
  assert.equal(made.status, 2, made.stdout + made.stderr)
  assert.match(made.stderr, /no --author given/)
  assert.deepEqual(cardTexts(dd), [], 'a refused new wrote a card')
})

test('env tells a PRRD without a project-id apart from an absent PRRD', () => {
  const dd = corpus(path.join(T, 'other', 'design'), PRRD_NO_ID)
  const r = cli(['--design-dir', dd, 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /^prrd_project_id=none \(no project-id: .*PRRD\.md carries no project-id field\)$/m)
  assert.doesNotMatch(r.stdout, ABSENT)
})

test('the help says what happens without --author', () => {
  const dd = corpus(path.join(T, 'helpproj', 'design'), null)
  const r = cli(['--design-dir', dd, 'help'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /--author is optional/)
  assert.match(r.stdout, /Without --author, new is refused \(exit 2, nothing written\)/)
})

test('env without a TRDD corpus says new would refuse and creates nothing', () => {
  const r = cli(['--design-dir', path.join(T, 'nope', 'design'), 'env'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /^new_author=none \(no TRDD corpus here, new would refuse\)$/m)
  assert.equal(fs.existsSync(path.join(T, 'nope')), false)
})

// TRDD-H5RISNDC: with no Git repository the project was called after the design folder, so every such project was "design".
test('without Git the project is the folder that holds design; the old name design is still accepted, an invented one is not', () => {
  for (const [dir, name] of [['nogit/design', 'nogit'], ['local-proj/.claude/local/design', 'local-proj'], ['.claude/projects/-Code-probe/design', 'design']]) {
    const dd = corpus(path.join(T, dir), null)
    assert.match(cli(['--design-dir', dd, 'env']).stdout, new RegExp(`^new_author=main-agent@${name} \\(from project folder name\\)$`, 'm'))
    const mint = (...author) => cli(['--design-dir', dd, 'new', '--title', `probe ${author.at(-1) ?? 'default'}`, '--task-type', 'bugfix', '--body', 'b', ...author])
    assert.equal(mint().status, 0, dir)
    assert.ok(cardTexts(dd).some((t) => t.includes(`\ncreated-by: main-agent@${name}\n`)), dir)
    const old = mint('--author', 'main-agent@design')
    assert.equal(old.status, 0, old.stderr)
    const invented = mint('--author', 'main-agent@invented')
    assert.equal(invented.status, 2, invented.stdout)
    assert.ok(invented.stderr.includes(`this corpus is "${name}"`), invented.stderr)
  }
})

test('inside a Git repository the name design is not accepted', () => {
  const dd = corpus(path.join(T, 'with-git', 'design'), null)
  assert.equal(spawnSync('git', ['init', '--quiet', path.join(T, 'with-git')]).status, 0)
  const r = cli(['--design-dir', dd, 'new', '--title', 'probe', '--task-type', 'bugfix', '--body', 'b', '--author', 'main-agent@design'])
  assert.equal(r.status, 2, r.stdout)
  assert.ok(r.stderr.includes('this corpus is "with-git"'), r.stderr)
})

// TRDD-E8QQB5YU, cancelled: from a link into .claude/local every write would be refused and env would name an author all the same. It cannot
// happen while the CLI is given the real path of its working folder, which this holds.
test('from a link into .claude/local env names the LOCAL root, and new writes there', () => {
  const top = path.join(T, 'linked')
  const dd = corpus(path.join(top, '.claude', 'local', 'design'), null)
  assert.equal(spawnSync('git', ['init', '--quiet', top]).status, 0)
  const start = path.join(top, 'shortcut')
  fs.symlinkSync(path.join(top, '.claude', 'local'), start)
  const at = (...args) => spawnSync(NODE, [DIST, ...args], { cwd: start, encoding: 'utf8', env: { ...process.env, HOME: path.join(T, 'home'), PWD: start, NO_COLOR: '1' } })
  assert.match(at('env').stdout, /^corpus_rule=cwd\n[^]*^new_author=main-agent@linked /m)
  const made = at('new', '--title', 'probe', '--task-type', 'bugfix', '--body', 'b')
  assert.equal(made.status, 0, made.stderr)
  assert.ok(cardTexts(dd).some((t) => t.includes('\ncreated-by: main-agent@linked\n')))
})
