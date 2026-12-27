// TRDD-BIARK6KN: sink routes of the write verbs. ATTACK tests must FAIL on a build without the fix (the verb writes hostile text raw into the card)
// and PASS after it: non-zero exit, card byte-identical, header keys unchanged. CONTROL tests must pass on both, so a green attack test is never vacuous.
// Oracle for the header: gray-matter + js-yaml typed parse (the plugin reader uses the same libraries), plus a line-pattern key list.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const CARD = 'EEEE0001'
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'biark-sink-routes-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261103_120000+0100-${id}-probe.md`)
function card(id, o = {}) {
  const { column = 'todo' } = o
  const lines = [
    '---', `trdd-id: ${/^\d[\dE]*$/.test(id) ? `'${id}'` : id}`, 'title: biark sink probe', `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: publish', 'parent-trdd: null', 'npt: []', 'eht: []', 'blocked-by: []',
    'implementation-commits: []', 'created-by: main',
    '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [x] item 1', '',
    '## Approval log', '',
  ]
  fs.writeFileSync(fileOf(id), lines.join('\n'))
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
// Finds the card wherever a move put it (tasks/ or archived/).
function cardText(id) {
  for (const z of ['tasks', 'archived', 'proposals']) {
    const dir = path.join(DD, z)
    if (!fs.existsSync(dir)) continue
    const hit = fs.readdirSync(dir).find((f) => f.includes(`-${id}-`))
    if (hit) return fs.readFileSync(path.join(dir, hit), 'utf8')
  }
  return undefined
}
const headerLines = (text) => { const l = text.split('\n'); return l.slice(1, l.indexOf('---', 1)) }
const keysOf = (text) => headerLines(text).map((x) => (x.match(/^([A-Za-z][A-Za-z0-9_-]*):/) ?? [])[1]).filter(Boolean)
const typed = (text) => { try { return matter(text).data } catch (e) { return { THROW: String(e.message).split('\n')[0] } } }
function tree(dd) {
  const out = []
  for (const zone of ['tasks', 'archived', 'proposals']) {
    const dir = path.join(dd, zone)
    if (fs.existsSync(dir) === false) continue
    for (const rel of fs.readdirSync(dir, { recursive: true })) {
      if (String(rel).endsWith('.md')) out.push([path.join(zone, String(rel)), fs.readFileSync(path.join(dir, String(rel)), 'utf8')])
    }
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
}
const refused = (r, before) => {
  assert.notEqual(r.status, 0, `expected a refusal, got exit 0: ${r.stdout}${r.stderr}`)
  assert.deepEqual(tree(DD), before, 'the design tree must be unchanged after a refusal: no card byte change and no zone move')
}

test('ATTACK superseded-by with a line break is refused, no extra header line', () => {
  card(CARD)
  const before = cardText(CARD)
  const treeBefore = tree(DD)
  const r = cli(['move', CARD, 'superseded', '--superseded-by', 'ABCD1234\napproval-judge: user', '--reason', 'probe'])
  refused(r, treeBefore)
  assert.deepEqual(keysOf(cardText(CARD)), keysOf(before))
})

test('ATTACK superseded-by with a non-id value is refused', () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(['move', CARD, 'superseded', '--superseded-by', 'not-an-id', '--reason', 'probe'])
  refused(r, treeBefore)
})

test('CONTROL superseded-by with an 8-character id is accepted and typed-parses as that id', () => {
  card(CARD)
  card('ABCD1234')
  const r = cli(['move', CARD, 'superseded', '--superseded-by', 'ABCD1234', '--reason', 'probe'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(typed(cardText(CARD))['superseded-by'], ['ABCD1234'])
})

test('ATTACK --reason with a line break is refused, no second log bullet', () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(['move', CARD, 'verify_assumptions', '--reason', 'line one\n- forged log line'])
  refused(r, treeBefore)
  assert.ok(!cardText(CARD).includes('- forged log line'))
})

test('CONTROL --reason on one line is accepted and logged', () => {
  card(CARD)
  const r = cli(['move', CARD, 'verify_assumptions', '--reason', 'plain reason'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.ok(cardText(CARD).includes('plain reason'))
})

test('ATTACK a 3-line edit that opens a quote and closes it two lines later is refused', () => {
  card(CARD)
  const before = cardText(CARD)
  const treeBefore = tree(DD)
  const at = before.split('\n').indexOf('title: biark sink probe') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'title: biark sink probe', '--replace', "title: 'a\nx: 1\nb'", '--no-bump'])
  refused(r, treeBefore)
  assert.equal(typed(cardText(CARD)).title, 'biark sink probe')
})

test('ATTACK an edit that leaves the header unparseable is refused', () => {
  card(CARD)
  const before = cardText(CARD)
  const treeBefore = tree(DD)
  const at = before.split('\n').indexOf('title: biark sink probe') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'title: biark sink probe', '--replace', "title: a'b\nx: 'y", '--no-bump'])
  refused(r, treeBefore)
  assert.ok(!typed(cardText(CARD)).THROW, 'the header must still parse')
})

test('CONTROL a benign one-line title edit is accepted and parses', () => {
  card(CARD)
  const before = cardText(CARD)
  const at = before.split('\n').indexOf('title: biark sink probe') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'title: biark sink probe', '--replace', 'title: biark renamed', '--no-bump'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(typed(cardText(CARD)).title, 'biark renamed')
})

test('CONTROL a title with embedded double quotes still edits and parses', () => {
  card(CARD)
  const before = cardText(CARD)
  const at = before.split('\n').indexOf('title: biark sink probe') + 1
  const r = cli(['edit', CARD, '--at-line', String(at), '--expect', 'title: biark sink probe', '--replace', 'title: a "q" b', '--no-bump'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(typed(cardText(CARD)).title, 'a "q" b')
})
test("ATTACK archive --superseded-by with a line break is refused", () => {
  card(CARD)
  const before = cardText(CARD)
  const treeBefore = tree(DD)
  const r = cli(["archive", CARD, "--as", "superseded", "--superseded-by", "ABCD1234\napproval-judge: user", "--reason", "probe", "--no-stage"])
  refused(r, treeBefore)
  assert.deepEqual(keysOf(cardText(CARD)), keysOf(before))
})

test("ATTACK archive --superseded-by not-an-id is refused", () => {
  card(CARD)
  const before = cardText(CARD)
  const treeBefore = tree(DD)
  const r = cli(["archive", CARD, "--as", "superseded", "--superseded-by", "not-an-id", "--reason", "probe", "--no-stage"])
  refused(r, treeBefore)
  assert.deepEqual(keysOf(cardText(CARD)), keysOf(before))
})

test("ATTACK archive --reason with a line break is refused", () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(["archive", CARD, "--as", "cancelled", "--reason", "line one\n- forged log line", "--no-stage"])
  refused(r, treeBefore)
  assert.ok(!cardText(CARD).includes("- forged log line"))
})

test("CONTROL archive --superseded-by ABCD1234 accepted", () => {
  card(CARD)
  card('ABCD1234')
  const r = cli(["archive", CARD, "--as", "superseded", "--superseded-by", "ABCD1234", "--reason", "probe", "--no-stage"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(typed(cardText(CARD))["superseded-by"], ["ABCD1234"])
})

test("CONTROL move --superseded-by abcd1234 (lower case) is accepted and written upper case", () => {
  card(CARD)
  card('ABCD1234')
  const r = cli(["move", CARD, "superseded", "--superseded-by", "abcd1234", "--reason", "probe"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(typed(cardText(CARD))["superseded-by"], ["ABCD1234"])
})
test("CONTROL move --superseded-by 00123456 (all digits) is written quoted and round-trips as a string", () => {
  card(CARD)
  card('00123456')
  const r = cli(["move", CARD, "superseded", "--superseded-by", "00123456", "--reason", "probe"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(cardText(CARD).split("\n").includes(`superseded-by: ["00123456"]`))
  assert.deepEqual(typed(cardText(CARD))["superseded-by"], ["00123456"])
})

test("CONTROL move --superseded-by 1E345678 (digits E digits) is written quoted and round-trips as a string", () => {
  card(CARD)
  card('1E345678')
  const r = cli(["move", CARD, "superseded", "--superseded-by", "1E345678", "--reason", "probe"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(cardText(CARD).split("\n").includes(`superseded-by: ["1E345678"]`))
  assert.deepEqual(typed(cardText(CARD))["superseded-by"], ["1E345678"])
})

test("ATTACK move --superseded-by with a TRDD- prefix is refused", () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(["move", CARD, "superseded", "--superseded-by", "TRDD-ABCD1234", "--reason", "probe"])
  refused(r, treeBefore)
})

test("ATTACK move --superseded-by with a comma list is refused", () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(["move", CARD, "superseded", "--superseded-by", "ABCD1234,EFGH5678", "--reason", "probe"])
  refused(r, treeBefore)
})

test("ATTACK move --superseded-by with 7 characters is refused", () => {
  card(CARD)
  const treeBefore = tree(DD)
  const r = cli(["move", CARD, "superseded", "--superseded-by", "ABCD123", "--reason", "probe"])
  refused(r, treeBefore)
})

test("CONTROL move --superseded-by with surrounding spaces is trimmed", () => {
  card(CARD)
  card('ABCD1234')
  const r = cli(["move", CARD, "superseded", "--superseded-by", " abcd1234 ", "--reason", "probe"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(typed(cardText(CARD))["superseded-by"], ["ABCD1234"])
})
