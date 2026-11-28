// TRDD-YDII4J54: a PRRD rule number with no version (`58`, `G58`, `S58`) resolves to the one rule with that number, at its
// current version, in show, show --json, edit and set. A bare number that names no rule still exits 1; a number that two
// declarations share is refused (exit 2) with both lines named, and nothing is picked.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs, or $PRRDGREP_BIN for a build under test) on a scratch PRRD that the test creates with `prrdgrep init`.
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
const BIN = process.env.PRRDGREP_BIN || path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs')
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
// TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the fixture carries both.
const FM = '---\nprrd-version: 0.1\nupdated: 2026-11-04T10:00:00+0100\nproject: probe\n---\n\n# Project Requirements & Rules\n\n'
const CURRENT = '- **S58.2** — silver fifty-eight, current version'
// Rule 58 is at version 2; its neighbours must not be picked by a lookup of 58.
const ONE = `${FM}${SILVER_H}\n\n- **S57.1** — silver fifty-seven\n${CURRENT}\n- **S59.1** — silver fifty-nine\n`
// Two declarations of number 58 (a lint error): golden G58.1 and silver S58.2.
const DUP = `${FM}${GOLDEN_H}\n\n- **G58.1** — golden fifty-eight\n\n---\n\n${SILVER_H}\n\n${CURRENT}\n`

function prrd(...args) {
  return spawnSync(NODE, [BIN, '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const lineNoOf = (needle) => read().split('\n').findIndex((l) => l.includes(needle)) + 1

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-bare-number-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
  const init = prrd('init')
  assert.equal(init.status, 0, init.stdout + init.stderr)
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('show 58 (a bare number) prints the current version of rule 58, exit 0', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', '58')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(r.stdout.includes('silver fifty-eight, current version'), r.stdout)
  assert.ok(!r.stdout.includes('fifty-seven') && !r.stdout.includes('fifty-nine'), r.stdout)
})

test('show G58 (letter given, no version) prints the current version of rule 58, exit 0', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', 'G58')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(r.stdout.includes('silver fifty-eight, current version'), r.stdout)
})

test('show S58 (silver letter, no version) prints the current version of rule 58, exit 0', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', 'S58')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(r.stdout.includes('silver fifty-eight, current version'), r.stdout)
})

test('show 58 --json prints exactly the current rule 58 as JSON, exit 0', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', '58', '--json')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const records = JSON.parse(r.stdout).records
  assert.equal(records.length, 1, r.stdout)
  assert.equal(records[0].id, 'S58.2', r.stdout)
})

test('show 99 (a bare number that names no rule) exits 1 with the not-found message', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', '99')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('no PRRD record "99"'), r.stderr)
})

test('show 58 refuses (exit 2) when two declarations share number 58, names both lines, and prints no rule', () => {
  fs.writeFileSync(PRRD(), DUP)
  const r = prrd('show', '58')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '', 'a refused lookup must print nothing on stdout')
  assert.ok(r.stderr.includes(`line ${lineNoOf('**G58.1**')}`), r.stderr)
  assert.ok(r.stderr.includes(`line ${lineNoOf('**S58.2**')}`), r.stderr)
})

test('edit 58 (a bare number) rewrites the current rule 58 with --expect and --replace, exit 0', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('edit', '58', '--expect', CURRENT, '--replace', '- **S58.3** — silver fifty-eight, reworded')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(read().includes('- **S58.3** — silver fifty-eight, reworded\n'), read())
  assert.ok(!read().includes('S58.2'), read())
})

test('set 58 (a bare number) refuses with exit 2 naming the full id form, and leaves the PRRD byte-identical', () => {
  fs.writeFileSync(PRRD(), ONE)
  const before = read()
  const r = prrd('set', '58', 'implemented', 'true')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('set needs the full rule id with its version, such as S58.2 (a bare number pins no version)'), r.stderr)
  assert.equal(read(), before, 'a refused set must leave the PRRD byte-identical')
})

test('edit 58 on a number two declarations share refuses with exit 2, names both lines, and leaves the PRRD byte-identical', () => {
  fs.writeFileSync(PRRD(), DUP)
  const before = read()
  const r = prrd('edit', '58', '--expect', CURRENT, '--replace', '- **S58.3** — silver fifty-eight, reworded')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '', 'a refused edit must print nothing on stdout')
  assert.ok(r.stderr.includes(`line ${lineNoOf('**G58.1**')}`), r.stderr)
  assert.ok(r.stderr.includes(`line ${lineNoOf('**S58.2**')}`), r.stderr)
  assert.equal(read(), before, 'a refused edit must leave the PRRD byte-identical')
})

test('set 58 on a number two declarations share refuses with exit 2, names both lines, and leaves the PRRD byte-identical', () => {
  fs.writeFileSync(PRRD(), DUP)
  const before = read()
  const r = prrd('set', '58', 'implemented', 'true')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '', 'a refused set must print nothing on stdout')
  assert.ok(r.stderr.includes(`line ${lineNoOf('**G58.1**')}`), r.stderr)
  assert.ok(r.stderr.includes(`line ${lineNoOf('**S58.2**')}`), r.stderr)
  assert.equal(read(), before, 'a refused set must leave the PRRD byte-identical')
})

test('set 99 (a bare number that names no rule) exits 1 with the not-found message and writes nothing', () => {
  fs.writeFileSync(PRRD(), ONE)
  const before = read()
  const r = prrd('set', '99', 'implemented', 'true')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('no PRRD record "99"'), r.stderr)
  assert.equal(read(), before, 'a not-found set must leave the PRRD byte-identical')
})

test('show 58 --json on a number two declarations share refuses with exit 2, names both lines, and prints nothing on stdout', () => {
  fs.writeFileSync(PRRD(), DUP)
  const r = prrd('show', '58', '--json')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '', 'a refused show --json must print nothing on stdout')
  assert.ok(r.stderr.includes(`line ${lineNoOf('**G58.1**')}`), r.stderr)
  assert.ok(r.stderr.includes(`line ${lineNoOf('**S58.2**')}`), r.stderr)
})

test('set G58 (a letter with no version) refuses with exit 2 naming the real id S58.2, and leaves the PRRD byte-identical', () => {
  fs.writeFileSync(PRRD(), ONE)
  const before = read()
  const r = prrd('set', 'G58', 'implemented', 'true')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('set needs the full rule id with its version, such as S58.2 (a bare number pins no version)'), r.stderr)
  assert.equal(read(), before, 'a refused set must leave the PRRD byte-identical')
})

test('show 058 (a leading zero is not normalized, so it names no rule): exit 1 with the not-found message', () => {
  fs.writeFileSync(PRRD(), ONE)
  const r = prrd('show', '058')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('no PRRD record "058"'), r.stderr)
})
