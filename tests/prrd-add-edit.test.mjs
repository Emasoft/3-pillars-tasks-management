// TRDD-QC1CPVQ5: prrdgrep `add` CREATES a rule and `edit` MODIFIES one, and neither can do the other's job.
// Before: `add` was missing from help, refused a tier section running to end-of-file and a PRRD with no rules,
// and could not create a missing tier heading; `edit` accepted a --replace carrying a line break (a second,
// gate-bypassing create path) and let anyone modify, promote or demote a GOLDEN rule without --user; the
// version-bump refusal pointed only at "bump it", which is how a new rule got folded into the last one.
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
const BIN = { prrdgrep: process.env.PRRDGREP_BIN || path.join(ROOT, 'dist', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'dist', 'specgrep.mjs') }
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
const FM = '---\nprrd-version: 0.1\nproject: probe\n---\n\n# Project Requirements & Rules\n\n'
const FIX = {
  // SILVER runs to end of file and its LAST line is a declaration — the case the old anchor could not handle.
  toEof: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n- **S3.1** — silver three\n`,
  // The real 0-rule template shape: both headings, no rules.
  empty: `${FM}${GOLDEN_H}\n\nGolden rules are the user's.\n\n---\n\n${SILVER_H}\n\nSilver rules are revisable.\n`,
  // Sections end in `---`; the golden section's last rule is MULTI-LINE; the highest number is SILVER's.
  dashed: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n- **G2.1** — golden two\n  continuation of G2, line A.\n  continuation of G2, line B.\n\n---\n\n${SILVER_H}\n\n- **S7.1** — silver seven\n\n---\n\n## Notes\n\nprose\n`,
  zero: '',
  silverOnly: `${FM}${SILVER_H}\n\n- **S1.1** — silver one\n`,
  // GOLDEN is the LAST section and runs to end of file (no SILVER, no divider after it).
  goldenOnly: `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n`,
  // Front matter and prose but NO tier heading at all — init never wrote one, or it was lost.
  prose: `${FM}Intro prose, no tier headings.\n`,
}
function run(tool, args, file) {
  return spawnSync(NODE, [BIN[tool], '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const prrd = (...a) => run('prrdgrep', a)
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const put = (body) => fs.writeFileSync(PRRD(), body)
function assertLintClean() {
  for (const verb of ['lint', 'validate']) {
    const r = prrd(verb)
    assert.equal(r.status, 0, `${verb}: ${r.stdout}${r.stderr}`)
  }
}

// TRDD-4JWNJQEE increment D (D5): `add` now ends every new rule line with a block `{created:T, updated:T}`, so the exact bytes of
// the file differ from the plain line by that block alone. ONE helper checks the stamp — exactly one stamped line in the file, both
// dates in the ISO shape, created equal to updated — and returns the file with the stamp cut, so each test below still asserts every
// byte it asserted before. WHY exactly one: each fixture has no block of its own, so `add` is the only line that can carry one.
const STAMPED = /^(- \*\*[GS]\d+\.\d+\*\*.*) \{created:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}), updated:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4})\}$/gm
function unstamp(text) {
  let stamped = 0
  const plain = text.replace(STAMPED, (_, line, created, updated) => {
    stamped++
    assert.equal(created, updated, 'created and updated of a new rule must be equal')
    return line
  })
  assert.equal(stamped, 1, `expected exactly one stamped rule line, found ${stamped}`)
  return plain
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-add-edit-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('help lists add golden|silver "<text>" [--user] with the golden/--user rule; specgrep help does not', () => {
  put(FIX.silverOnly)
  const r = prrd('help')
  assert.equal(r.status, 0, r.stderr)
  assert.ok(r.stdout.includes('prrdgrep add golden|silver "<text>" [--user]'), r.stdout)
  assert.match(r.stdout, /GOLDEN is USER-only: add golden needs --user/)
  const s = run('specgrep', ['help'])
  assert.equal(s.status, 0, s.stderr)
  assert.ok(!s.stdout.includes('add golden|silver'), 'specgrep advertises a verb it refuses')
})

test('add silver on a SILVER section running to end of file appends at EOF, previous rule untouched, lint clean', () => {
  put(FIX.toEof)
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.toEof + '- **S4.1** — silver four\n')
  assertLintClean()
})

test('add silver on a PRRD with no rules creates S1.1 under the SILVER heading, lint clean', () => {
  put(FIX.empty)
  const r = prrd('add', 'silver', 'first silver')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.empty.replace('Silver rules are revisable.\n', 'Silver rules are revisable.\n\n- **S1.1** — first silver\n'))
  assertLintClean()
})

test('add golden --user on ---terminated sections: number is max+1 over BOTH tiers, lands before ---, continuation lines intact', () => {
  put(FIX.dashed)
  const r = prrd('add', 'golden', '--user', 'golden eight')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.dashed.replace('  continuation of G2, line B.\n', '  continuation of G2, line B.\n- **G8.1** — golden eight\n'))
  assertLintClean()
})

test('add silver on a ZERO-BYTE PRRD writes the SILVER heading and S1.1, lint and validate clean', () => {
  put(FIX.zero)
  const r = prrd('add', 'silver', 'very first')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), `${SILVER_H}\n\n- **S1.1** — very first\n`)
  assertLintClean()
})

test('add golden --user on a PRRD with no GOLDEN heading inserts it BEFORE the SILVER heading, number max+1', () => {
  put(FIX.silverOnly)
  const r = prrd('add', 'golden', '--user', 'first golden')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.silverOnly.replace(SILVER_H, `${GOLDEN_H}\n\n- **G2.1** — first golden\n\n${SILVER_H}`))
  assertLintClean()
})

test('add golden --user on a GOLDEN section running to end of file appends at EOF, number max+1, lint clean', () => {
  put(FIX.goldenOnly)
  const r = prrd('add', 'golden', '--user', 'golden two')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.goldenOnly + '- **G2.1** — golden two\n')
  assertLintClean()
})

test('add golden --user on a PRRD with no rules creates G1.1 at the end of the GOLDEN section, before its ---', () => {
  put(FIX.empty)
  const r = prrd('add', 'golden', '--user', 'first golden')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), FIX.empty.replace("Golden rules are the user's.\n", "Golden rules are the user's.\n\n- **G1.1** — first golden\n"))
  assertLintClean()
})

// (c) no tier heading at all: add CREATES the heading, with the exact text init writes (PRRD_TIER_HEADING).
test('add silver on a prose-only PRRD with no tier heading appends the SILVER heading and S1.1, lint clean', () => {
  put(FIX.prose)
  const r = prrd('add', 'silver', 'first silver')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), `${FIX.prose}\n${SILVER_H}\n\n- **S1.1** — first silver\n`)
  assertLintClean()
})

test('add golden --user on a prose-only PRRD with no tier heading appends the GOLDEN heading and G1.1, lint clean', () => {
  put(FIX.prose)
  const r = prrd('add', 'golden', '--user', 'first golden')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), `${FIX.prose}\n${GOLDEN_H}\n\n- **G1.1** — first golden\n`)
  assertLintClean()
})

test('add golden without --user exits 2 and leaves the file byte-identical', () => {
  put(FIX.toEof)
  const r = prrd('add', 'golden', 'sneaky golden')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(read(), FIX.toEof)
})

for (const [label, flags] of [
  ['--replace with \\n', ['--expect', '- **S3.1** — silver three', '--replace', '- **S3.1** — silver three\n- **S4.1** — smuggled']],
  ['--replace with \\r', ['--expect', 'silver three', '--replace', 'silver three\r- **S4.1** — smuggled']],
  ['--expect with \\n', ['--expect', 'silver two\n- **S3.1**', '--replace', 'x']],
]) {
  test(`edit refuses a ${label} with exit 2 BLOCKED before writing, file byte-identical`, () => {
    put(FIX.toEof)
    const r = prrd('edit', 'S3.1', ...flags)
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /BLOCKED prrdgrep: edit #1: --(expect|replace) contains a line break/)
    assert.equal(read(), FIX.toEof)
  })
}

test('the version-bump refusal names `prrdgrep add <tier> "<text>"` for a NEW rule', () => {
  put(FIX.toEof)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three plus a new rule')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /bump it to S3\.2/)
  assert.ok(r.stderr.includes('create it with `prrdgrep add silver "<text>"`'), r.stderr)
  assert.equal(read(), FIX.toEof)
})

test('positive control: a normal SILVER edit with a version bump writes, lint clean', () => {
  put(FIX.toEof)
  const r = prrd('edit', 'S3.1', '--expect', '- **S3.1** — silver three', '--replace', '- **S3.2** — silver three, revised')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(), FIX.toEof.replace('- **S3.1** — silver three', '- **S3.2** — silver three, revised'))
  assertLintClean()
})

test('edit of a GOLDEN rule needs --user: refused (2, unchanged) without, written with', () => {
  put(FIX.toEof)
  const args = ['edit', 'G1.1', '--expect', '- **G1.1** — golden one', '--replace', '- **G1.2** — golden one, revised']
  const no = prrd(...args)
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /rule G1\.\d is GOLDEN — golden rules are USER-only/)
  assert.equal(read(), FIX.toEof)
  const yes = prrd(...args, '--user')
  assert.equal(yes.status, 0, yes.stdout + yes.stderr)
  assert.equal(read(), FIX.toEof.replace('- **G1.1** — golden one', '- **G1.2** — golden one, revised'))
})

for (const [dir, id, from, to] of [
  ['promote S->G', 'S2.1', '- **S2.1**', '- **G2.1**'],
  ['demote G->S', 'G1.1', '- **G1.1**', '- **S1.1**'],
]) {
  test(`letter-only ${dir} needs --user, and with it passes WITHOUT a version bump`, () => {
    put(FIX.toEof)
    const no = prrd('edit', id, '--expect', from, '--replace', to)
    assert.equal(no.status, 2, no.stdout + no.stderr)
    assert.match(no.stderr, /is GOLDEN — golden rules are USER-only/)
    assert.equal(read(), FIX.toEof)
    const yes = prrd('edit', id, '--expect', from, '--replace', to, '--user')
    assert.equal(yes.status, 0, yes.stdout + yes.stderr)
    assert.equal(read(), FIX.toEof.replace(from, to))
  })
}

test('specgrep keeps its multi-line --replace append (the newline refusal is PRRD-only)', () => {
  const spec = path.join(DD, 'specs', 's.md')
  fs.writeFileSync(spec, '# Spec\n\n`AB-CD-01` **one** — first clause\n')
  const r = run('specgrep', ['edit', 'AB-CD-01', '--expect', '`AB-CD-01` **one** — first clause', '--replace', '`AB-CD-01` **one** — first clause\n`AB-CD-02` **two** — second clause'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fs.readFileSync(spec, 'utf8'), '# Spec\n\n`AB-CD-01` **one** — first clause\n`AB-CD-02` **two** — second clause\n')
})
