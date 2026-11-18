// TRDD-4JWNJQEE, increment A: the PRRD metadata block `{key:value, key:value}` at the end of a rule's declaration line.
// Before: a block was plain rule text, so `edit` of a block value alone at the same version was refused as a TEXT change,
// adding or removing a block likewise, and lint did not look inside it. Now the block is parsed, linted, and cut out of
// the text the version clause compares; the golden clause is NOT loosened.
// Runs the BUILT CLI (dist/prrdgrep.mjs, or $PRRDGREP_BIN for a mutation run) under a fake HOME.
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
const BIN = process.env.PRRDGREP_BIN || path.join(ROOT, 'dist', 'prrdgrep.mjs')
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
const FM = '---\nprrd-version: 0.1\nproject: probe\n---\n\n# Project Requirements & Rules\n\n'
const BLOCK = '{implemented:false, created:2026-11-18T00:24:05+0100}'
const G1 = `- **G1.1** — golden one ${BLOCK}`
const S2 = `- **S2.1** — silver two ${BLOCK}`
const S3 = '- **S3.1** — silver three'
const prrdOf = (golden, silver) => `${FM}${GOLDEN_H}\n\n${golden}\n\n---\n\n${SILVER_H}\n\n${silver}\n`
// G1 and S2 carry a block, S3 carries none.
const BASE = prrdOf(G1, `${S2}\n${S3}`)

function prrd(...args) {
  return spawnSync(NODE, [BIN, '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const put = (body) => fs.writeFileSync(PRRD(), body)
function assertLintClean() {
  for (const verb of ['lint', 'validate']) {
    const r = prrd(verb)
    assert.equal(r.status, 0, `${verb}: ${r.stdout}${r.stderr}`)
  }
}
// The one-line rule S2.1 edited at the same version: `--expect` and `--replace` are substrings of that line.
const editS2 = (expect, replace, ...flags) => prrd('edit', 'S2.1', '--expect', expect, '--replace', replace, ...flags)

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-meta-block-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('a rule with a block and a rule without one both lint and validate clean', () => {
  put(BASE)
  assertLintClean()
})

test('edit of a block value alone at the same version lands on a SILVER rule, nothing else moves', () => {
  put(BASE)
  const r = editS2('implemented:false', 'implemented:true')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(), BASE.replace(S2, S2.replace('implemented:false', 'implemented:true')))
  assertLintClean()
})

test('edit that adds a block to a rule without one lands at the same version', () => {
  put(BASE)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three {implemented:false}')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(), BASE.replace(S3, `${S3} {implemented:false}`))
  assertLintClean()
})

test('edit that removes the block of a rule lands at the same version', () => {
  put(BASE)
  const r = editS2(`silver two ${BLOCK}`, 'silver two')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(), BASE.replace(S2, '- **S2.1** — silver two'))
  assertLintClean()
})

test('edit of the text and the block together at the same version is still refused, file byte-identical', () => {
  put(BASE)
  const r = editS2('silver two {implemented:false', 'silver two, revised {implemented:true')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /rule S2\.1's TEXT changed but its version did not/)
  assert.equal(read(), BASE)
})

test('edit that bumps the version and writes a malformed tail is refused by the block check alone, file byte-identical', () => {
  // WHY the bump: without it the version clause also refuses, so the same-version cases below cannot prove the gate judges the block.
  put(BASE)
  const r = prrd('edit', 'S2.1', '--expect', '**S2.1** — silver two {implemented:false', '--replace', '**S2.2** — silver two {implemented: true')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /malformed metadata block/)
  assert.doesNotMatch(r.stderr, /TEXT changed but its version did not/)
  assert.equal(read(), BASE)
})

for (const [label, expect, replace] of [
  ['a space after the colon', 'implemented:false', 'implemented: true'],
  ['a trailing comma', `created:2026-11-18T00:24:05+0100}`, 'created:2026-11-18T00:24:05+0100,}'],
  ['a value with a space', 'implemented:false', 'implemented:not yet'],
]) {
  test(`edit that writes a malformed tail (${label}) is refused, file byte-identical`, () => {
    put(BASE)
    const r = editS2(expect, replace)
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /malformed metadata block/)
    assert.equal(read(), BASE)
  })
}

for (const [label, line, message] of [
  ['a duplicate key', `${S2.replace(BLOCK, '{implemented:false, implemented:true}')}`, /metadata key "implemented" appears more than once/],
  ['a date of the wrong shape', S2.replace('2026-11-18T00:24:05+0100', '2026-11-18'), /metadata key "created" takes YYYY-MM-DDTHH:MM:SS\+HHMM, got "2026-11-18"/],
  ['a date that is not on the calendar', S2.replace('2026-11-18T00:24:05+0100', '2026-02-30T00:24:05+0100'), /metadata key "created" names a day that does not exist: "2026-02-30T00:24:05\+0100"/],
  ['a boolean key with another value', S2.replace('implemented:false', 'implemented:maybe'), /metadata key "implemented" takes true or false, got "maybe"/],
]) {
  test(`lint and validate report ${label}`, () => {
    put(prrdOf(G1, line))
    for (const verb of ['lint', 'validate']) {
      const r = prrd(verb)
      assert.equal(r.status, 1, `${verb}: ${r.stdout}${r.stderr}`)
      assert.match(r.stdout + r.stderr, message)
    }
  })
}

test('an unknown key with any value is accepted: the key set is open', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {owner:ana+bob, weight:3.5:x, converted-to-trdd:true}'))
  assertLintClean()
})

test('a rule text that ends with {x} is neither a block nor a finding: changing it counts as a TEXT change', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {x}'))
  assertLintClean()
  const r = editS2('{x}', '{y}')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /rule S2\.1's TEXT changed but its version did not/)
})

test('a CRLF line keeps its ending after a block-only edit, and the file still lints clean', () => {
  const crlf = BASE.replace(/\n/g, '\r\n')
  put(crlf)
  const r = editS2('implemented:false', 'implemented:true')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(), crlf.replace(`${S2}\r\n`, `${S2.replace('implemented:false', 'implemented:true')}\r\n`))
  assertLintClean()
})

test('a block-only edit of a GOLDEN rule is refused without --user (file unchanged) and lands with it', () => {
  put(BASE)
  const no = prrd('edit', 'G1.1', '--expect', 'implemented:false', '--replace', 'implemented:true')
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /rule G1\.1 is GOLDEN — golden rules are USER-only/)
  assert.doesNotMatch(no.stderr, /TEXT changed but its version did not/)
  assert.equal(read(), BASE)
  const yes = prrd('edit', 'G1.1', '--expect', 'implemented:false', '--replace', 'implemented:true', '--user')
  assert.equal(yes.status, 0, yes.stdout + yes.stderr)
  assert.equal(read(), BASE.replace(G1, G1.replace('implemented:false', 'implemented:true')))
})
