// TRDD-VPOJB06N: `prrdgrep promote <number>` (S -> G) and `demote <number>` (G -> S). ONE locked atomic write flips the letter and moves the
// line to the end of the other tier's section. Golden rules come from the USER, so both refuse without --user, before anything is written.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs) under a fake HOME, on a scratch corpus. Fixtures are written in the test, then the CLI runs.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const BIN = path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs')
let T, DD

const GOLDEN_H = "## 🥇 GOLDEN — orders of the USER, changed only on the USER's order"
const SILVER_H = '## 🥈 SILVER — safeguards derived by the main agent, which may revise them'
// The file-level stamps every write raises (TRDD-4ITW1FQL): the fixture holds 0.1 and an old updated:, the tests pin what they become.
const FM_UPD = '2020-01-01T00:00:00+0100'
const FM = `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\nproject: probe\n---\n\n# Project Requirements & Rules\n\n`
const FIX = {
  // One golden rule and one silver rule that sits at end of file.
  toEof: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n- **S3.1** — silver three\n`,
  // Two golden rules (G2 is multi-line), one silver rule, and a Notes section after.
  dashed: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — golden two\n  continuation of G2, line A.\n  continuation of G2, line B.\n\n---\n\n${SILVER_H}\n\n- **S7.1** — silver seven\n\n---\n\n## Notes\n\nprose\n`,
  // The only golden rule, then a silver section.
  goldenOnly: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`,
  // No golden heading at all.
  silverOnly: `${FM}${SILVER_H}\n\n- **S1.1** — silver one\n`,
}

function run(args) {
  return spawnSync(NODE, [BIN, '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const put = (body) => fs.writeFileSync(PRRD(), body)

// Checks that the write raised prrd-version to `version` and moved updated:, then puts the fixture values back so the body compares exactly.
function unstamp(text, version) {
  assert.ok(new RegExp(`^prrd-version: ${version.replace('.', '\\.')}$`, 'm').test(text), `prrd-version is not ${version}`)
  assert.ok(!text.includes(`updated: ${FM_UPD}`), 'updated: was not stamped')
  return text.replace(/^prrd-version: .*$/m, 'prrd-version: 0.1').replace(/^updated: .*$/m, `updated: ${FM_UPD}`)
}
function assertLintClean() {
  const r = run(['lint'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-promote-demote-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('help names promote and demote with their --user rule', () => {
  const r = run(['help'])
  assert.equal(r.status, 0, r.stderr)
  assert.ok(r.stdout.includes('promote <number> [--user]'), r.stdout)
  assert.ok(r.stdout.includes('demote <number> [--user]'), r.stdout)
})

test('promote S2.1 with --user lands as the last golden rule, old line gone, version 1.0, lint clean', () => {
  put(FIX.toEof)
  const r = run(['promote', '2', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — silver two\n\n---\n\n${SILVER_H}\n\n- **S3.1** — silver three\n`,
  )
  assertLintClean()
})

test('promote without --user is refused with exit 2 and the file is byte-identical', () => {
  put(FIX.toEof)
  const before = read()
  const r = run(['promote', '2'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(read(), before)
})

test('demote G1.1 with --user lands as the last silver rule, golden keeps G2.1, version 1.0, lint clean', () => {
  put(FIX.dashed)
  const r = run(['demote', '1', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G2.1** — golden two\n  continuation of G2, line A.\n  continuation of G2, line B.\n\n---\n\n` +
      `${SILVER_H}\n\n- **S7.1** — silver seven\n- **S1.1** — golden one\n\n---\n\n## Notes\n\nprose\n`,
  )
  assertLintClean()
})

test('demote the only golden rule leaves no golden rule, so the version rises by minor (0.2)', () => {
  put(FIX.goldenOnly)
  const r = run(['demote', '1', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '0.2'),
    `${FM}${GOLDEN_H}\n\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n- **S1.1** — golden one\n`,
  )
  assertLintClean()
})

test('demote without --user is refused with exit 2 and the file is byte-identical', () => {
  put(FIX.dashed)
  const before = read()
  const r = run(['demote', '1'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(read(), before)
})

test('promote of an already-golden rule is refused with exit 2 and the file is byte-identical', () => {
  put(FIX.toEof)
  const before = read()
  const r = run(['promote', '1', '--user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /G1\.1 is already GOLDEN/)
  assert.equal(read(), before)
})

test('an unknown rule number is refused with exit 2 and the file is byte-identical', () => {
  put(FIX.toEof)
  const before = read()
  const r = run(['promote', '99', '--user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(read(), before)
})

test('a multi-line rule is refused with exit 2 (only one line moves) and the file is byte-identical', () => {
  put(FIX.dashed)
  const before = read()
  const r = run(['demote', '2', '--user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /G2\.1 runs over lines/)
  assert.equal(read(), before)
})

test('promote into a PRRD with no GOLDEN heading creates the heading before SILVER, lint clean', () => {
  put(FIX.silverOnly)
  const r = run(['promote', '1', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read(), '1.0'), `${FM}${GOLDEN_H}\n\n- **G1.1** — silver one\n\n${SILVER_H}\n\n`)
  assertLintClean()
})

test('a CRLF PRRD keeps CRLF on the moved line and every line ending', () => {
  put(FIX.toEof.replace(/\n/g, '\r\n'))
  const r = run(['promote', '2', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const text = read()
  assert.ok(text.includes('- **G2.1** — silver two\r\n'), text)
  assert.equal(text.split('\n').length - 1, text.split('\r\n').length - 1, 'a bare LF was written')
  assertLintClean()
})

test('promote of the unterminated last SILVER line (LF) exits 0 and writes exact bytes ending in a newline', () => {
  put(FIX.toEof.slice(0, -1))
  const r = run(['promote', '3', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G3.1** — silver three\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`,
  )
})

test('promote of the unterminated last SILVER line in a CRLF PRRD exits 0, exact CRLF bytes, no bare LF', () => {
  put(FIX.toEof.slice(0, -1).replace(/\n/g, '\r\n'))
  const r = run(['promote', '3', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const text = read()
  assert.ok(!/(?<!\r)\n/.test(text), 'a bare LF was written')
  assert.equal(
    unstamp(text, '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G3.1** — silver three\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`.replace(/\n/g, '\r\n'),
  )
})

test('demote of the unterminated last GOLDEN line (golden section after silver) exits 0 and writes exact bytes', () => {
  put(`${FM}${SILVER_H}\n\n- **S7.1** — silver seven\n\n---\n\n${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — golden two`)
  const r = run(['demote', '2', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '1.0'),
    `${FM}${SILVER_H}\n\n- **S7.1** — silver seven\n- **S2.1** — golden two\n\n---\n\n${GOLDEN_H}\n\n- **G1.1** — golden one\n`,
  )
})

test('demote of the unterminated last GOLDEN line into a PRRD with no SILVER heading (appended at EOF) exits 0 and writes exact bytes', () => {
  put(`${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — golden two`)
  const r = run(['demote', '2', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(
    unstamp(read(), '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n${SILVER_H}\n\n- **S2.1** — golden two\n`,
  )
})

test('demote of the unterminated last GOLDEN line into a CRLF PRRD with no SILVER heading exits 0, exact CRLF bytes, no bare LF', () => {
  put(`${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — golden two`.replace(/\n/g, '\r\n'))
  const r = run(['demote', '2', '--user'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const text = read()
  assert.ok(!/(?<!\r)\n/.test(text), 'a bare LF was written')
  assert.equal(
    unstamp(text, '1.0'),
    `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n${SILVER_H}\n\n- **S2.1** — golden two\n`.replace(/\n/g, '\r\n'),
  )
})
