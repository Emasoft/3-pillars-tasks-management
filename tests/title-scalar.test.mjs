// TRDD-Z3M0IOWY: a title that YAML reads as a number or a boolean is refused by `new` and `set`, so typed readers
// never get a non-string title. Runs the BUILT CLI under a fake HOME and a mktemp corpus.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'title-scalar-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const cli = (args) => spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
const cards = () => fs.readdirSync(path.join(DD, 'tasks'))
const mint = (title) => cli(['new', '--title', title, '--task-type', 'bugfix', '--author', 'main-agent@design', '--assignee', 'main-agent@design', '--min-approval', 'none', '--body', 'x'])

test('new refuses a title YAML reads as a number or boolean, and writes nothing', () => {
  for (const title of ['123', 'true', '1.5']) {
    const r = mint(title)
    assert.notEqual(r.status, 0, `${title}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, /does not survive the header round trip/, title)
    assert.deepEqual(cards(), [], title)
  }
  const ok = mint('123 fixes')
  assert.equal(ok.status, 0, ok.stderr)
})

test('set title refuses a number and leaves the card byte-identical', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8')
  const r = cli(['set', name.split('-')[2], 'title', '123'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /refusing title for/)
  assert.deepEqual(cards(), [name])
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

// TRDD-18WEQYQ4: fix takes a missing title from the heading, so it must quote one the header would read as another type.
test('fix writes a numeric heading as a quoted title', () => {
  const file = path.join(DD, 'tasks', 'TRDD-20261103_120000+0100-AAAA0001-probe.md')
  fs.writeFileSync(file, '# TRDD-AAAA0001 — 123\n\nbody\n')
  const r = cli(['fix', 'AAAA0001'])
  const after = fs.readFileSync(file, 'utf8')
  assert.match(after, /^title: "123"$/m, `${r.stdout}${r.stderr}${after}`)
})

test('fix backfills a missing title on a card that has frontmatter, quoting a numeric one', () => {
  const file = path.join(DD, 'tasks', 'TRDD-20261103_120000+0100-BBBB0002-probe.md')
  fs.writeFileSync(file, '---\ntrdd-id: BBBB0002\ncolumn: backburner\n---\n# TRDD-BBBB0002 — 456\n\nbody\n')
  const r = cli(['fix', 'BBBB0002'])
  const after = fs.readFileSync(file, 'utf8')
  assert.match(after, /^title: "456"$/m, `${r.stdout}${r.stderr}${after}`)
})

test('edit refuses to turn a title into a number and leaves the card byte-identical', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8')
  const at = String(before.split('\n').indexOf('title: a plain title') + 1)
  const r = cli(['edit', name.split('-')[2], '--at-line', at, '--expect', 'title: a plain title', '--replace', 'title: 123'])
  assert.match(`${r.stdout}${r.stderr}`, /the title would be read as/)
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

// TRDD-1ZPAQSJD, TRDD-18WEQYQ4: edit keeps the trdd-id, and any title line it writes is read back as the same text.
const editLine = (before, name, from, to) => cli(['edit', name.split('-')[2], '--at-line', String(before.split('\n').indexOf(from) + 1), '--expect', from, '--replace', to])
test('edit refuses a changed trdd-id and a title with a comment mark', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8')
  const id = name.split('-')[2]
  for (const [from, to, why] of [[`trdd-id: ${id}`, 'trdd-id: ZZZZ9999', /trdd-id is written once/], ['title: a plain title', 'title: a plain #1 title', /title would be read/], [`trdd-id: ${id}`, `trdd-id: ${id}\ntrdd-id: ${id}`, /header unreadable/]]) {
    const r = editLine(before, name, from, to)
    assert.notEqual(r.status, 0, `${to}: ${r.stdout}${r.stderr}`)
    assert.match(`${r.stdout}${r.stderr}`, why, to)
    assert.equal(fs.readFileSync(file, 'utf8'), before, to)
  }
  assert.equal(editLine(before, name, 'title: a plain title', 'title: "123"').status, 0, 'a quoted title is text')
})

test('edit refuses a re-spelled numeric title key, a cut quoted title and a second title line', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8')
  for (const [to, why] of [['title : 123', /must keep a line starting/], ['title: "a" #b"', /title would be read/], ['title: a plain title\ntitle: a plain title', /header unreadable/]]) {
    const r = editLine(before, name, 'title: a plain title', to)
    assert.notEqual(r.status, 0, `${to}: ${r.stdout}${r.stderr}`)
    assert.match(`${r.stdout}${r.stderr}`, why, to)
    assert.equal(fs.readFileSync(file, 'utf8'), before, to)
  }
})

test('edit keeps a title: line, so a key spelled another way is refused', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  assert.equal(editLine(fs.readFileSync(file, 'utf8'), name, 'title: a plain title', 'title: "123"').status, 0)
  const before = fs.readFileSync(file, 'utf8')
  for (const to of ['title : 123', 'title : a plain #1 title']) {
    const r = editLine(before, name, 'title: "123"', to)
    assert.notEqual(r.status, 0, `${to}: ${r.stdout}${r.stderr}`)
    assert.match(`${r.stdout}${r.stderr}`, /must keep a line starting/, to)
    assert.equal(fs.readFileSync(file, 'utf8'), before, to)
  }
})

test('edit refuses to turn a quoted title into a number under a respelled key', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8').replace('title: a plain title', 'title : "123"')
  fs.writeFileSync(file, before)
  const r = editLine(before, name, 'title : "123"', 'title : 123')
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /title would be read/)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('edit refuses to remove a title written under a respelled key', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8').replace('title: a plain title', 'title : a plain title')
  fs.writeFileSync(file, before)
  const r = editLine(before, name, 'title : a plain title', 'note : a plain title')
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /must keep its title/)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('edit refuses to change the title through a line not starting title:', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8').replace('title: a plain title', 'title : a plain title')
  fs.writeFileSync(file, before)
  const r = editLine(before, name, 'title : a plain title', 'title : a plain #1 title')
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /on a line starting/)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('edit accepts a respelled title rewritten on a line starting title:', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8').replace('title: a plain title', 'title : a plain title')
  fs.writeFileSync(file, before)
  const r = editLine(before, name, 'title : a plain title', 'title: another plain title')
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(fs.readFileSync(file, 'utf8'), /^title: another plain title$/m)
})

test('edit checks a second title line added while the header is damaged', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  const file = path.join(DD, 'tasks', name)
  const before = fs.readFileSync(file, 'utf8').replace('title: a plain title', 'title: a plain title\nzz: "broken')
  fs.writeFileSync(file, before)
  const r = editLine(before, name, 'title: a plain title', 'title: a plain title\ntitle: 123')
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(`${r.stdout}${r.stderr}`, /title would be read/)
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('edit refuses to change the title of an archived card', () => {
  assert.equal(mint('a plain title').status, 0)
  const [name] = cards()
  fs.mkdirSync(path.join(DD, 'archived'), { recursive: true })
  const file = path.join(DD, 'archived', name)
  const before = fs.readFileSync(path.join(DD, 'tasks', name), 'utf8').replace(/^column: .*$/m, 'column: completed')
  fs.writeFileSync(file, before)
  fs.rmSync(path.join(DD, 'tasks', name))
  for (const to of ['title: 123', 'title : a plain title', 'title: another']) {
    const r = editLine(before, name, 'title: a plain title', to)
    assert.notEqual(r.status, 0, `${to}: ${r.stdout}${r.stderr}`)
    assert.match(`${r.stdout}${r.stderr}`, /is archived\b|immutab/i, to)
    assert.equal(fs.readFileSync(file, 'utf8'), before, to)
  }
})
