// TRDD-QC1CPVQ5: prrdgrep `add` CREATES a rule and `edit` MODIFIES one, and neither can do the other's job.
// Before: `add` was missing from help, refused a tier section running to end-of-file and a PRRD with no rules,
// and could not create a missing tier heading; `edit` accepted a --replace carrying a line break (a second,
// gate-bypassing create path) and let anyone modify, promote or demote a GOLDEN rule without --user; the
// version-bump refusal pointed only at "bump it", which is how a new rule got folded into the last one.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs, or $PRRDGREP_BIN for a mutation run) under a fake HOME.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const BIN = { prrdgrep: process.env.PRRDGREP_BIN || path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'bin', 'lib', 'specgrep.mjs') }
let T, DD

const GOLDEN_H = "## 🥇 GOLDEN — orders of the USER, changed only on the USER's order"
const SILVER_H = '## 🥈 SILVER — derived safeguards, revisable without USER approval'
// TRDD-4ITW1FQL: every write stamps the file-level prrd-version and updated:, and refuses a PRRD without them, so the fixture carries both.
const FM_UPD = '2020-01-01T00:00:00+0100'
const FM = `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\nproject: probe\n---\n\n# Project Requirements & Rules\n\n`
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
function run(tool, args) {
  return spawnSync(NODE, [BIN[tool], '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const prrd = (...a) => run('prrdgrep', a)
const PRRD = () => path.join(DD, 'requirements', 'PRRD.md')
const read = () => fs.readFileSync(PRRD(), 'utf8')
const put = (body) => fs.writeFileSync(PRRD(), body)
// TRDD-4ITW1FQL: a successful write raises prrd-version and stamps the file-level updated: (pinned by the tests at the end of this file).
// unbump checks that both moved and puts the fixture values back, so the tests below still assert every other byte exactly.
function unbump(text) {
  const v = /^prrd-version: ([^\r\n]*)/m.exec(text)
  const u = /^updated: ([^\r\n]*)/m.exec(text)
  assert.ok(v && v[1] !== '0.1', `prrd-version was not raised: ${v && v[1]}`)
  assert.ok(u && u[1] !== FM_UPD, 'the file-level updated: was not stamped')
  return text.replace(/^prrd-version: [^\r\n]*/m, 'prrd-version: 0.1').replace(/^updated: [^\r\n]*/m, `updated: ${FM_UPD}`)
}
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
  const plain = unbump(text).replace(STAMPED, (_, line, created, updated) => {
    stamped++
    assert.equal(created, updated, 'created and updated of a new rule must be equal')
    return line
  })
  assert.equal(stamped, 1, `expected exactly one stamped rule line, found ${stamped}`)
  return plain
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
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
  assert.ok(r.stdout.includes(BIN.prrdgrep + ' add golden|silver "<text>" [--user]'), r.stdout)
  assert.match(r.stdout, /GOLDEN rules come from the USER: add golden needs --user/)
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

// TRDD-4ITW1FQL reversed this case: a zero-byte PRRD has no prrd-version or updated: line, so add refuses it (exit 2, byte-identical) and
// names init --upgrade, which writes the frontmatter; after it the add lands S1.1 under a new SILVER heading.
test('add silver on a ZERO-BYTE PRRD is refused with the init --upgrade hint; after init --upgrade it writes the SILVER heading and S1.1, lint and validate clean', () => {
  put(FIX.zero)
  const no = prrd('add', 'silver', 'very first')
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /init --upgrade/)
  assert.equal(read(), '')
  const up = prrd('init', '--upgrade')
  assert.equal(up.status, 0, up.stdout + up.stderr)
  assert.match(read(), /^---\nprrd-version: 0\.2\nupdated: \S+\nhighest-rule-number: 0\n---\n$/)
  const r = prrd('add', 'silver', 'very first')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unstamp(read()), `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\nhighest-rule-number: 1\n---\n\n${SILVER_H}\n\n- **S1.1** — very first\n`)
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
  assert.equal(unbump(read()), FIX.toEof.replace('- **S3.1** — silver three', '- **S3.2** — silver three, revised'))
  assertLintClean()
})

test('edit of a GOLDEN rule needs --user: refused (2, unchanged) without, written with', () => {
  put(FIX.toEof)
  const args = ['edit', 'G1.1', '--expect', '- **G1.1** — golden one', '--replace', '- **G1.2** — golden one, revised']
  const no = prrd(...args)
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /rule G1\.\d is GOLDEN — golden rules come from the USER/)
  assert.equal(read(), FIX.toEof)
  const yes = prrd(...args, '--user')
  assert.equal(yes.status, 0, yes.stdout + yes.stderr)
  assert.equal(unbump(read()), FIX.toEof.replace('- **G1.1** — golden one', '- **G1.2** — golden one, revised'))
})

for (const [dir, id, from, to] of [
  ['promote S->G', 'S2.1', '- **S2.1**', '- **G2.1**'],
  ['demote G->S', 'G1.1', '- **G1.1**', '- **S1.1**'],
]) {
  test(`letter-only ${dir} needs --user, and with it passes WITHOUT a version bump`, () => {
    put(FIX.toEof)
    const no = prrd('edit', id, '--expect', from, '--replace', to)
    assert.equal(no.status, 2, no.stdout + no.stderr)
    assert.match(no.stderr, /is GOLDEN — golden rules come from the USER/)
    assert.equal(read(), FIX.toEof)
    const yes = prrd('edit', id, '--expect', from, '--replace', to, '--user')
    assert.equal(yes.status, 0, yes.stdout + yes.stderr)
    assert.equal(unbump(read()), FIX.toEof.replace(from, to))
  })
}

test('specgrep keeps its multi-line --replace append (the newline refusal is PRRD-only)', () => {
  const spec = path.join(DD, 'specs', 's.md')
  fs.writeFileSync(spec, '# Spec\n\n`AB-CD-01` **one** — first clause\n')
  const r = run('specgrep', ['edit', 'AB-CD-01', '--expect', '`AB-CD-01` **one** — first clause', '--replace', '`AB-CD-01` **one** — first clause\n`AB-CD-02` **two** — second clause'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fs.readFileSync(spec, 'utf8'), '# Spec\n\n`AB-CD-01` **one** — first clause\n`AB-CD-02` **two** — second clause\n')
})

// TRDD-RY9I7EKB inc 2: `add` numbers by max(body, record)+1 and `edit` raises `highest-rule-number:` in the SAME write that removes a rule
// declaration, so a deleted rule's number is never handed out again. Before: add used max(declared)+1 and the deletion left no trace.
const FM_REC = (rec) => `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\nproject: probe\n${rec}---\n\n# Project Requirements & Rules\n\n`
const THREE = (rec) => `${FM_REC(rec)}${SILVER_H}\n\n- **S1.1** — silver one\n- **S2.1** — silver two\n- **S3.1** — silver three\n`
const lineNoOf = (prefix) => read().split('\n').findIndex((l) => l.startsWith(prefix)) + 1

test('TRDD-YYIJ5MIF: lint reports a highest-rule-number below the highest declared number, and init --upgrade repairs it', () => {
  put(THREE('highest-rule-number: 2\n'))
  const r = prrd('lint')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /highest-rule-number is 2, below the highest declared rule number 3 .*init --upgrade/)
  assert.equal(prrd('init', '--scope', 'project', '--upgrade').status, 0)
  assert.equal(prrd('lint').status, 0, prrd('lint').stdout)
  put(THREE('highest-rule-number: x\n'))
  const bad = prrd('lint')
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  assert.match(bad.stdout, /highest-rule-number must be a non-negative integer/)
})

// The validation of a TRDD refuses a PRRD with a finding of lintPillarLines as malformed. These two findings leave every rule readable.
test('TRDD-YYIJ5MIF, TRDD-4V38JD1B: a low record and a future created stamp do not make the PRRD malformed for the validation of a TRDD', () => {
  const stamp = '2099-01-02T03:04:05+0100'
  put(`${FM_REC('highest-rule-number: 1\n')}${GOLDEN_H}\n\n${SILVER_H}\n\n- **S2.1** — silver two {created:${stamp}, updated:${stamp}}\n`)
  assert.equal(prrd('lint').stdout.match(/highest-rule-number is 1|is later than now/g)?.length, 2)
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(DD, 'tasks', 'TRDD-20260101_000000+0000-FIXT0001-probe.md'), '---\ntrdd-id: FIXT0001\ntitle: probe\ncolumn: todo\n---\n\n# probe\n\nText.\n')
  const r = prrd('validate', 'FIXT0001')
  assert.match(r.stdout, /silver: .*reason=unavailable-classifier/, r.stdout + r.stderr)
})
// Deletes a rule the way the card did: the whole line as --expect, an empty --replace that must be allowed explicitly.
function deleteRule(id) {
  const line = read().split('\n').find((l) => l.startsWith(`- **${id}**`))
  assert.ok(line, `${id} not declared in the file`)
  return prrd('edit', id, '--expect', line, '--replace', '', '--allow-empty-replace')
}
// Writes the frontmatter line through the CLI: `edit` takes --at-line, so any line of the document is reachable, the frontmatter included.
const editRecord = (from, to) => prrd('edit', 'S1.1', '--at-line', String(lineNoOf('highest-rule-number:')), '--expect', from, '--replace', to)

test('deleting the highest rule keeps its number: record 3 after deleting S3.1, the next add is S4.1 (no git repository involved)', () => {
  // WHY asserted: the card's case must hold without git history, which is what made a git-based fix impossible.
  assert.notEqual(spawnSync('git', ['-C', T, 'rev-parse', '--git-dir'], { encoding: 'utf8' }).status, 0, 'the fixture is inside a git repository')
  const init = prrd('init')
  assert.equal(init.status, 0, init.stdout + init.stderr)
  for (const t of ['one', 'two', 'three']) assert.equal(prrd('add', 'silver', `silver ${t}`).status, 0)
  const del = deleteRule('S3.1')
  assert.equal(del.status, 0, del.stdout + del.stderr)
  assert.match(read(), /^highest-rule-number: 3$/m)
  assert.ok(!read().includes('S3.1'))
  const add = prrd('add', 'silver', 'silver four')
  assert.equal(add.status, 0, add.stdout + add.stderr)
  assert.match(add.stdout, /added S4\.1 /)
  assertLintClean()
})

test('a PRRD whose frontmatter lacks the record refuses a rule removal (exit 2, byte-identical, names init --upgrade); after init --upgrade the removal works and the next add is S4.1', () => {
  put(THREE(''))
  const no = deleteRule('S3.1')
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /init --upgrade/)
  assert.equal(read(), THREE(''))
  const up = prrd('init', '--upgrade')
  assert.equal(up.status, 0, up.stdout + up.stderr)
  assert.match(read(), /^highest-rule-number: 3$/m)
  const yes = deleteRule('S3.1')
  assert.equal(yes.status, 0, yes.stdout + yes.stderr)
  assert.equal(prrd('add', 'silver', 'silver four').status, 0)
  assert.match(read(), /- \*\*S4\.1\*\* — silver four/)
})

test('deleting the MIDDLE rule S2.1 of S1..S3 leaves the record at 3 and the next add is S4.1', () => {
  put(THREE('highest-rule-number: 0\n'))
  const del = deleteRule('S2.1')
  assert.equal(del.status, 0, del.stdout + del.stderr)
  assert.match(read(), /^highest-rule-number: 3$/m)
  assert.equal(prrd('add', 'silver', 'silver four').status, 0)
  assert.match(read(), /- \*\*S4\.1\*\* — silver four/)
})

test('deleting S3.1 then S2.1: the record stays 3 after the second deletion (it never falls) and the next add is S4.1', () => {
  put(THREE('highest-rule-number: 0\n'))
  assert.equal(deleteRule('S3.1').status, 0)
  assert.match(read(), /^highest-rule-number: 3$/m)
  assert.equal(deleteRule('S2.1').status, 0)
  assert.match(read(), /^highest-rule-number: 3$/m)
  assert.equal(prrd('add', 'silver', 'silver four').status, 0)
  assert.match(read(), /- \*\*S4\.1\*\* — silver four/)
})

// TRDD-1GCB15D1: `add` raises `highest-rule-number:` to the new rule's number in the SAME write that inserts the rule. Before: the record lagged
// the declared maximum (it stayed 0 beside G1-G62), so a rule deleted by hand in an editor freed its number for the next add.
test('add raises the record to the new rule number in the same write: record 0 over three rules, add makes S4.1 and record 4, lint clean', () => {
  put(THREE('highest-rule-number: 0\n'))
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /added S4\.1 /)
  assert.match(read(), /^highest-rule-number: 4$/m)
  assert.equal(read().match(/^highest-rule-number:/gm).length, 1)
  assertLintClean()
})

test('a rule deleted BY HAND (plain file text, no prrdgrep) after add does not free its number: the next add is S3.1, not S2.1', () => {
  assert.equal(prrd('init').status, 0)
  for (const t of ['one', 'two']) assert.equal(prrd('add', 'silver', `silver ${t}`).status, 0)
  assert.match(read(), /^highest-rule-number: 2$/m)
  put(read().split('\n').filter((l) => !l.startsWith('- **S2.1**')).join('\n'))
  assert.ok(!read().includes('S2.1'))
  const add = prrd('add', 'silver', 'silver three')
  assert.equal(add.status, 0, add.stdout + add.stderr)
  assert.match(add.stdout, /added S3\.1 /)
  assert.match(read(), /^highest-rule-number: 3$/m)
})

test('a PRRD without the record adds as before: S4.1, and no highest-rule-number line appears', () => {
  put(`${FM}${SILVER_H}\n\n- **S1.1** — silver one\n- **S2.1** — silver two\n- **S3.1** — silver three\n`)
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /added S4\.1 /)
  assert.ok(!read().includes('highest-rule-number'))
})

test('the hand-edited record 9 over S1.1 and S2.1: add makes S10.1 and the record reads 10', () => {
  put(`${FM_REC('highest-rule-number: 9\n')}${SILVER_H}\n\n- **S1.1** — silver one\n- **S2.1** — silver two\n`)
  const r = prrd('add', 'silver', 'silver ten')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /added S10\.1 /)
  assert.match(read(), /^highest-rule-number: 10$/m)
})

// TRDD-M2PKDYCN: every line `add` writes into a CRLF PRRD must end CRLF. The check is the WHOLE file: a bare LF is a `\n` not preceded by `\r`.
const BARE_LF = /(?<!\r)\n/
test('add on a CRLF PRRD raises the record and leaves no bare LF anywhere in the file', () => {
  put(THREE('highest-rule-number: 3\n').replace(/\n/g, '\r\n'))
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = read()
  assert.ok(after.includes('highest-rule-number: 4\r\n'))
  assert.ok(after.includes('silver four'))
  assert.ok(!BARE_LF.test(after), `bare LF at offset ${after.search(BARE_LF)}`)
})

test('add that creates a missing tier heading on a CRLF PRRD leaves no bare LF (heading and blank separators are inserted lines too)', () => {
  put(`${FM}Intro prose, no tier headings.\n`.replace(/\n/g, '\r\n'))
  const r = prrd('add', 'silver', 'silver one')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = read()
  assert.ok(after.includes(SILVER_H))
  assert.ok(!BARE_LF.test(after), `bare LF at offset ${after.search(BARE_LF)}`)
})

test('add on a CRLF PRRD with no final newline: the old last line gains its CRLF, the new last line carries none, no bare LF', () => {
  put(THREE('').replace(/\n/g, '\r\n').replace(/\r\n$/, ''))
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = read()
  assert.ok(!BARE_LF.test(after), `bare LF at offset ${after.search(BARE_LF)}`)
  assert.ok(/silver three\r\n- \*\*S4\.1\*\*/.test(after), 'old last line must end CRLF before the new rule')
  assert.ok(!after.endsWith('\n') && !after.endsWith('\r'), 'the file still has no final line ending')
})

test('add on an LF-only PRRD writes pure LF: no \\r anywhere', () => {
  put(THREE('highest-rule-number: 3\n'))
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!read().includes('\r'))
})

// TRDD-1GCB15D1: the derived-edit branch of insertLines builds its own previous, next and changed views for the guard, and no CLI input can lower the
// record through `add` (the hook only raises), so the branch is exercised directly on the bundled function with a recording pre-write check.
test('insertLines applies a derived edit in the same write, hands the guard index-aligned views, and refuses a stale, blank or vetoed derivation leaving the file unchanged', async () => {
  const { buildSync } = await import('esbuild')
  const bundle = path.join(T, 'edit-entry.mjs')
  const entry = path.join(T, 'edit-entry.ts')
  fs.writeFileSync(entry, `export { insertLines } from ${JSON.stringify(path.join(ROOT, 'src', 'lib', 'pillar', 'edit.ts'))}\n`)
  buildSync({
    entryPoints: [entry], outfile: bundle, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { insertLines } = await import(pathToFileURL(bundle).href)
  const file = path.join(T, 'doc.md')
  const seed = 'a\nrec 1\nb\n'
  fs.writeFileSync(file, seed)
  // Insertion AFTER the derived line (the record sits in the frontmatter, above every rule).
  let seen
  await insertLines(file, () => ({ index: 3, lines: ['x'] }), {
    deriveEdits: () => [{ line: 2, expect: 'rec 1', replace: 'rec 2' }],
    preWriteCheck: (v) => { seen = v },
  })
  assert.equal(fs.readFileSync(file, 'utf8'), 'a\nrec 2\nb\nx\n')
  assert.deepEqual(seen, { prevLines: ['a', 'rec 1', 'b', ''], nextLines: ['a', 'rec 2', 'b', 'x'], changedLines: [2, 4] })
  // Insertion BEFORE the derived line: its number in the next document moves down by the insertion.
  fs.writeFileSync(file, seed)
  await insertLines(file, () => ({ index: 1, lines: ['x'] }), {
    deriveEdits: () => [{ line: 2, expect: 'rec 1', replace: 'rec 2' }],
    preWriteCheck: (v) => { seen = v },
  })
  assert.equal(fs.readFileSync(file, 'utf8'), 'a\nx\nrec 2\nb\n')
  assert.deepEqual(seen, { prevLines: ['a', '', 'rec 1', 'b'], nextLines: ['a', 'x', 'rec 2', 'b'], changedLines: [2, 3] })
  // Refusals: a stale expect, a blank comparand, and a veto by the pre-write check all leave the file byte-identical.
  fs.writeFileSync(file, seed)
  await assert.rejects(insertLines(file, () => ({ index: 3, lines: ['x'] }), { deriveEdits: () => [{ line: 2, expect: 'rec 9', replace: 'rec 2' }] }), (e) => e.name === 'StaleDocumentError')
  await assert.rejects(insertLines(file, () => ({ index: 3, lines: ['x'] }), { deriveEdits: () => [{ line: 2, expect: '', replace: '', expectBlank: true }] }), /blank comparand/)
  await assert.rejects(insertLines(file, () => ({ index: 3, lines: ['x'] }), {
    deriveEdits: () => [{ line: 2, expect: 'rec 1', replace: 'rec 0' }],
    preWriteCheck: () => { throw new Error('guard veto') },
  }), /guard veto/)
  assert.equal(fs.readFileSync(file, 'utf8'), seed)
  // TRDD-M2PKDYCN: a CRLF document with no final newline, insertion at its end. The old last line gains its \r in BOTH views (the guard must see it
  // unchanged), the inserted last line carries none, and a derived edit keeps working on the CRLF lines.
  fs.writeFileSync(file, 'a\r\nrec 1\r\nb')
  await insertLines(file, () => ({ index: 3, lines: ['x'] }), {
    deriveEdits: () => [{ line: 2, expect: 'rec 1', replace: 'rec 2' }],
    preWriteCheck: (v) => { seen = v },
  })
  assert.equal(fs.readFileSync(file, 'utf8'), 'a\r\nrec 2\r\nb\r\nx')
  assert.deepEqual(seen, { prevLines: ['a\r', 'rec 1\r', 'b\r', ''], nextLines: ['a\r', 'rec 2\r', 'b\r', 'x'], changedLines: [2, 4] })
  // TRDD-M2PKDYCN: the ending is the MAJORITY of the terminated lines; a tie, or no terminated line, is LF.
  for (const [seedText, index, expected, why] of [
    ['a\r\nb\n', 2, 'a\r\nb\nx\n', 'a tie counts as LF'],
    ['a\r\nb\nc\n', 3, 'a\r\nb\nc\nx\n', 'a CRLF line 1 over an LF majority stays LF'],
    ['a\nb\r\nc\r\n', 3, 'a\nb\r\nc\r\nx\r\n', 'an LF line 1 under a CRLF majority is CRLF'],
    ['a', 1, 'a\nx', 'a single unterminated line has no vote, so LF'],
  ]) {
    fs.writeFileSync(file, seedText)
    await insertLines(file, () => ({ index, lines: ['x'] }))
    assert.equal(fs.readFileSync(file, 'utf8'), expected, why)
  }
})

test('the pre-write guard refuses a write that lowers the record (3 -> 1) or removes its line, byte-identical; it reaches the frontmatter through edit --at-line, so this runs through the CLI', () => {
  put(THREE('highest-rule-number: 3\n'))
  const lower = editRecord('highest-rule-number: 3', 'highest-rule-number: 1')
  assert.equal(lower.status, 2, lower.stdout + lower.stderr)
  assert.match(lower.stderr, /only rise \(3 -> 1\)/)
  assert.equal(read(), THREE('highest-rule-number: 3\n'))
  const drop = prrd('edit', 'S1.1', '--at-line', String(lineNoOf('highest-rule-number:')), '--expect', 'highest-rule-number: 3', '--replace', '', '--allow-empty-replace')
  assert.equal(drop.status, 2, drop.stdout + drop.stderr)
  assert.match(drop.stderr, /may not be removed/)
  assert.equal(read(), THREE('highest-rule-number: 3\n'))
  const rise = editRecord('highest-rule-number: 3', 'highest-rule-number: 5')
  assert.equal(rise.status, 0, rise.stdout + rise.stderr)
  assert.match(read(), /^highest-rule-number: 5$/m)
})

test('a record above the body (9 over S1.1 and S2.1) makes the next add S10.1', () => {
  put(`${FM_REC('highest-rule-number: 9\n')}${SILVER_H}\n\n- **S1.1** — silver one\n- **S2.1** — silver two\n`)
  const r = prrd('add', 'silver', 'silver ten')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /added S10\.1 /)
})

test('a malformed record (`highest-rule-number: x`) makes add exit 2 and leaves the file byte-identical', () => {
  const body = THREE('highest-rule-number: x\n')
  put(body)
  const r = prrd('add', 'silver', 'silver four')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /highest-rule-number must be a non-negative integer/)
  assert.equal(read(), body)
})

test('a malformed record stays repairable: edit replaces `highest-rule-number: x` with a valid number, and a rule removal on it is refused meanwhile', () => {
  const body = THREE('highest-rule-number: x\n')
  put(body)
  const del = deleteRule('S3.1')
  assert.equal(del.status, 2, del.stdout + del.stderr)
  assert.equal(read(), body)
  const fix = editRecord('highest-rule-number: x', 'highest-rule-number: 3')
  assert.equal(fix.status, 0, fix.stdout + fix.stderr)
  assert.match(read(), /^highest-rule-number: 3$/m)
  const add = prrd('add', 'silver', 'silver four')
  assert.equal(add.status, 0, add.stdout + add.stderr)
  assert.match(add.stdout, /added S4\.1 /)
})

// TRDD-IU6HDHQY: `prrdgrep edit` could change or delete a rule's `created` stamp, delete `updated`, and leave `updated` at its old value
// when the version rose, while `set` keeps `created` write-once and moves `updated`. The gate (edit-guard.ts) now refuses the first two,
// and the edit hook (cli.ts, prrdRecordEdits, through updatedStampEdits) stamps `updated` in the same write when the version rises.
const STAMP_OLD = '2020-01-01T00:00:00+0100'
const STAMPED_RULE = `- **S1.1** — silver one {implemented:false, created:${STAMP_OLD}, updated:${STAMP_OLD}}`
const STAMPED_DOC = `${FM}${SILVER_H}\n\n${STAMPED_RULE}\n`

test('edit refuses a write that changes or removes created on a block that holds it, naming the write-once rule, byte-identical', () => {
  put(STAMPED_DOC)
  const change = prrd('edit', 'S1.1', '--expect', `created:${STAMP_OLD}`, '--replace', 'created:2025-06-06T06:06:06+0100')
  assert.equal(change.status, 2, change.stdout + change.stderr)
  assert.match(change.stderr, /metadata key "created" is write-once/)
  assert.equal(read(), STAMPED_DOC)
  const drop = prrd('edit', 'S1.1', '--expect', ` created:${STAMP_OLD},`, '--replace', '', '--allow-empty-replace')
  assert.equal(drop.status, 2, drop.stdout + drop.stderr)
  assert.match(drop.stderr, /metadata key "created" is write-once/)
  assert.equal(read(), STAMPED_DOC)
})

test('edit refuses a write that removes updated from a block, byte-identical', () => {
  put(STAMPED_DOC)
  const r = prrd('edit', 'S1.1', '--expect', `, updated:${STAMP_OLD}`, '--replace', '', '--allow-empty-replace')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /metadata key "updated" may not be removed/)
  assert.equal(read(), STAMPED_DOC)
})

test('edit that raises the rule version stamps updated with the time of the write, in the same write; a caller-set updated and a version-less edit are left alone', () => {
  put(STAMPED_DOC)
  const before = Date.now() - 2000
  const r = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const m = /^- \*\*S1\.2\*\* — silver one, revised \{implemented:false, created:(\S+), updated:(\S+)\}$/m.exec(read())
  assert.ok(m, read())
  assert.equal(m[1], STAMP_OLD, 'created must stay fixed')
  assert.match(m[2], /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/)
  assert.notEqual(m[2], STAMP_OLD)
  assert.ok(Date.parse(m[2].replace(/([+-]\d{2})(\d{2})$/, '$1:$2')) >= before, `updated ${m[2]} is not the time of the write`)
  assertLintClean()
  // A version-less edit (the flag flip) leaves updated as it is; a caller that names updated itself keeps its value.
  put(STAMPED_DOC)
  const flip = prrd('edit', 'S1.1', '--expect', 'implemented:false', '--replace', 'implemented:true')
  assert.equal(flip.status, 0, flip.stdout + flip.stderr)
  assert.equal(unbump(read()), STAMPED_DOC.replace('implemented:false', 'implemented:true'))
  put(STAMPED_DOC)
  const named = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one {implemented:false, created:' + STAMP_OLD + ', updated:' + STAMP_OLD + '}',
    '--replace', '- **S1.2** — silver one, revised {implemented:false, created:' + STAMP_OLD + ', updated:2021-02-03T04:05:06+0100}')
  assert.equal(named.status, 0, named.stdout + named.stderr)
  assert.match(read(), /updated:2021-02-03T04:05:06\+0100\}/)
})


// TRDD-7XT3GB1Y: a caller-named updated stays legal (repairs and imports need it, pinned above), but it never precedes created. Before the fix
// the gate did not check it, so an edit could write any updated, one before created included. "Never moves backward" was tried and dropped:
// it made a too-late updated unrepairable and collided with the clock stamp of a version raise (last test below).
test('edit naming an updated earlier than the created of the same block is refused, byte-identical', () => {
  put(STAMPED_DOC)
  const r = prrd('edit', 'S1.1', '--expect', `updated:${STAMP_OLD}`, '--replace', 'updated:2019-12-31T00:00:00+0100')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /metadata key "updated" is earlier than "created"/)
  assert.equal(read(), STAMPED_DOC)
})

test('edit moving updated backward to an instant still after created lands: a too-late updated can be repaired', () => {
  const later = STAMPED_DOC.replace(`updated:${STAMP_OLD}`, 'updated:2099-01-02T03:04:05+0100')
  put(later)
  const r = prrd('edit', 'S1.1', '--expect', 'updated:2099-01-02T03:04:05+0100', '--replace', 'updated:2020-06-01T00:00:00+0100')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(read(), /updated:2020-06-01T00:00:00\+0100\}/)
  assertLintClean()
})

test('a version-raising edit of a rule whose updated lies later than now lands: the clock stamp may move updated backward', () => {
  put(STAMPED_DOC.replace(`updated:${STAMP_OLD}`, 'updated:2099-01-02T03:04:05+0100'))
  const r = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const m = /^- \*\*S1\.2\*\* — silver one, revised \{implemented:false, created:\S+, updated:(\S+)\}$/m.exec(read())
  assert.ok(m, read())
  assert.notEqual(m[1], '2099-01-02T03:04:05+0100', 'the version raise stamps updated with the time of the write')
  assertLintClean()
})


test('edit that raises the version of a rule with NO metadata block writes no stamp: the line gains no block', () => {
  put(FIX.silverOnly)
  const r = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), FIX.silverOnly.replace('- **S1.1** — silver one', '- **S1.2** — silver one, revised'))
  assert.ok(!/ \{[^{}]*\}\r?$/.test(read().split('\n').find((l) => l.startsWith('- **S1.2**'))), read())
})

test('edit that repairs a malformed block (a space in the value) is not refused by the stamp check, even though the repair names a different created', () => {
  put(`${FM}${SILVER_H}\n\n- **S1.1** — silver one {created:2020-01-01 00:00:00}\n`)
  const lint = prrd('lint')
  assert.match(lint.stdout + lint.stderr, /malformed metadata block "\{created:2020-01-01 00:00:00\}"/, 'the fixture block must be malformed before the edit')
  const r = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one {created:2020-01-01 00:00:00}', '--replace', `- **S1.2** — silver one {created:${STAMP_OLD}, updated:${STAMP_OLD}}`)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), `${FM}${SILVER_H}\n\n- **S1.2** — silver one {created:${STAMP_OLD}, updated:${STAMP_OLD}}\n`)
  assertLintClean()
})

// TRDD-4ITW1FQL: every prrdgrep write that changes a byte of PRRD.md raises the file-level prrd-version and stamps the file-level
// updated: with the time of the write, in the same locked write. Major 0 with a golden rule after the write becomes 1.0; otherwise the
// minor rises by one on the raw digits (0.9 -> 0.10, 1.41 -> 1.42). Before: no write moved either field, so a PRRD with 62 golden
// rules still read prrd-version 0.1 and the updated of its init.
const FILE_OLD = FM_UPD
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/
const FMV = (v, rest = '') => `---\nprrd-version: ${v}\nupdated: ${FILE_OLD}\nproject: probe\n${rest}---\n\n# Project Requirements & Rules\n\n`
const fileVersion = () => /^prrd-version: (.*)$/m.exec(read())?.[1]
const fileUpdated = () => /^updated: (.*)$/m.exec(read())?.[1]
const ruleUpdated = (id) => new RegExp(`^- \\*\\*${id.replace('.', '\\.')}\\*\\* .*[{ ]updated:([^,}]+)\\}$`, 'm').exec(read())?.[1]
const stampedDocV = (v) => `${FMV(v)}${SILVER_H}\n\n${STAMPED_RULE}\n`

test('init then a silver add: prrd-version 0.1 becomes 0.2', () => {
  assert.equal(prrd('init').status, 0)
  assert.equal(fileVersion(), '0.1')
  const r = prrd('add', 'silver', 'first silver')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fileVersion(), '0.2')
  assertLintClean()
})

test('a golden add on a 0.x PRRD raises prrd-version to 1.0', () => {
  put(`${FMV('0.4')}${SILVER_H}\n\n- **S1.1** — silver one\n`)
  const r = prrd('add', 'golden', '--user', 'golden two')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fileVersion(), '1.0')
  assertLintClean()
})

test('an edit raises the minor on the raw digits: 1.41 -> 1.42, 0.9 -> 0.10, 1.10 -> 1.11 (never the float 1.1)', () => {
  for (const [from, to] of [['1.41', '1.42'], ['0.9', '0.10'], ['1.10', '1.11']]) {
    put(stampedDocV(from))
    const r = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised')
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.equal(fileVersion(), to, `from ${from}`)
    assert.match(fileUpdated(), ISO_RE)
    assert.notEqual(fileUpdated(), FILE_OLD)
  }
})

test('set, a letter flip and a rule removal each raise prrd-version and stamp updated', () => {
  put(stampedDocV('0.3'))
  const set = prrd('set', 'S1.1', 'implemented', 'true')
  assert.equal(set.status, 0, set.stdout + set.stderr)
  assert.equal(fileVersion(), '0.4')
  assert.notEqual(fileUpdated(), FILE_OLD)
  // The flip makes the rule golden, so major 0 becomes 1.0.
  put(stampedDocV('0.4'))
  const flip = prrd('edit', 'S1.1', '--user', '--expect', '- **S1.1**', '--replace', '- **G1.1**')
  assert.equal(flip.status, 0, flip.stdout + flip.stderr)
  assert.equal(fileVersion(), '1.0')
  assert.notEqual(fileUpdated(), FILE_OLD)
  put(`${FMV('1.2', 'highest-rule-number: 2\n')}${SILVER_H}\n\n- **S1.1** — silver one\n- **S2.1** — silver two\n`)
  const del = deleteRule('S2.1')
  assert.equal(del.status, 0, del.stdout + del.stderr)
  assert.equal(fileVersion(), '1.3')
  assert.notEqual(fileUpdated(), FILE_OLD)
})

test('the file-level updated equals the rule-level updated of the same write (add, set, version-raising edit)', () => {
  put(stampedDocV('0.3'))
  assert.equal(prrd('add', 'silver', 'silver two').status, 0)
  assert.match(fileUpdated(), ISO_RE)
  assert.equal(fileUpdated(), ruleUpdated('S2.1'))
  put(stampedDocV('0.3'))
  assert.equal(prrd('set', 'S1.1', 'implemented', 'true').status, 0)
  assert.notEqual(ruleUpdated('S1.1'), STAMP_OLD)
  assert.equal(fileUpdated(), ruleUpdated('S1.1'))
  put(stampedDocV('0.3'))
  assert.equal(prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised').status, 0)
  assert.notEqual(ruleUpdated('S1.2'), STAMP_OLD)
  assert.equal(fileUpdated(), ruleUpdated('S1.2'))
})

test('a refused write and a no-op write bump nothing: the file stays byte-identical', () => {
  const doc = stampedDocV('0.3')
  put(doc)
  const golden = prrd('add', 'golden', 'no user flag')
  assert.equal(golden.status, 2, golden.stdout + golden.stderr)
  assert.equal(read(), doc)
  const stale = prrd('edit', 'S1.1', '--expect', 'text that is not there', '--replace', 'x')
  assert.equal(stale.status, 2, stale.stdout + stale.stderr)
  assert.equal(read(), doc)
  const same = prrd('edit', 'S1.1', '--expect', 'silver one', '--replace', 'silver one')
  // TRDD-BBWS28YG (cea3860): an identity edit is REFUSED, never reported as a successful no-op.
  assert.equal(same.status, 2, same.stdout + same.stderr)
  assert.equal(read(), doc)
  const setSame = prrd('set', 'S1.1', 'implemented', 'false')
  assert.equal(setSame.status, 0, setSame.stdout + setSame.stderr)
  assert.equal(read(), doc)
})

test('a caller edit of the prrd-version line keeps the caller value, and of the updated line keeps that value; the other field still moves', () => {
  put(stampedDocV('0.3'))
  const v = prrd('edit', 'S1.1', '--at-line', '2', '--expect', 'prrd-version: 0.3', '--replace', 'prrd-version: 0.7')
  assert.equal(v.status, 0, v.stdout + v.stderr)
  assert.equal(fileVersion(), '0.7')
  assert.match(fileUpdated(), ISO_RE)
  assert.notEqual(fileUpdated(), FILE_OLD)
  put(stampedDocV('0.3'))
  const u = prrd('edit', 'S1.1', '--at-line', '3', '--expect', `updated: ${FILE_OLD}`, '--replace', 'updated: 2021-05-05T05:05:05+0100')
  assert.equal(u.status, 0, u.stdout + u.stderr)
  assert.equal(fileUpdated(), '2021-05-05T05:05:05+0100')
  assert.equal(fileVersion(), '0.4')
})

test('a PRRD with no prrd-version line, no updated line or a malformed version refuses add and edit with an init --upgrade hint, byte-identical', () => {
  const body = `${SILVER_H}\n\n${STAMPED_RULE}\n`
  const docs = {
    'no updated': `---\nprrd-version: 0.1\nproject: probe\n---\n\n${body}`,
    'no prrd-version': `---\nupdated: ${FILE_OLD}\nproject: probe\n---\n\n${body}`,
    'malformed v1': `---\nprrd-version: v1\nupdated: ${FILE_OLD}\n---\n\n${body}`,
    'malformed 1.2.3': `---\nprrd-version: 1.2.3\nupdated: ${FILE_OLD}\n---\n\n${body}`,
    'no frontmatter': body,
  }
  for (const [name, doc] of Object.entries(docs)) {
    put(doc)
    const a = prrd('add', 'silver', 'new rule')
    assert.equal(a.status, 2, `${name}: ${a.stdout}${a.stderr}`)
    assert.match(a.stderr, /init --upgrade/, name)
    assert.equal(read(), doc, name)
    const e = prrd('edit', 'S1.1', '--expect', '- **S1.1** — silver one', '--replace', '- **S1.2** — silver one, revised')
    assert.equal(e.status, 2, `${name}: ${e.stdout}${e.stderr}`)
    assert.match(e.stderr, /init --upgrade/, name)
    assert.equal(read(), doc, name)
  }
})

test('quotes and a trailing CR are kept: "1.41" becomes "1.42" and a quoted updated stays quoted in a CRLF PRRD, no bare LF', () => {
  const doc = `---\nprrd-version: "1.41"\nupdated: '${FILE_OLD}'\nproject: probe\n---\n\n# Project Requirements & Rules\n\n${SILVER_H}\n\n- **S1.1** — silver one\n`.replace(/\n/g, '\r\n')
  put(doc)
  const r = prrd('add', 'silver', 'silver two')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const text = read()
  assert.ok(text.includes('\r\nprrd-version: "1.42"\r\n'), JSON.stringify(text.slice(0, 120)))
  const u = /^updated: '([^']+)'\r$/m.exec(text)
  assert.ok(u, JSON.stringify(text.slice(0, 120)))
  assert.match(u[1], ISO_RE)
  assert.notEqual(u[1], FILE_OLD)
  assert.doesNotMatch(text, BARE_LF)
})

// TRDD-YTMZIMXM: `add silver -h` wrote a rule named "-h" and used up its number for good.
test('add silver -h prints the usage of add and writes no rule; behind -- the word is the text', () => {
  put(FIX.toEof)
  for (const args of [['add', 'silver', '-h'], ['add', 'silver', 'x', '--help'], ['add', 'golden', '--user', '-h'], ['add', '-h']]) {
    const r = prrd(...args)
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stdout.startsWith(`usage: ${BIN.prrdgrep} add `), r.stdout)
    assert.equal(read(), FIX.toEof, `${args.join(' ')} wrote`)
  }
  const r = prrd('add', 'silver', '--', '-h')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(read(), /^- \*\*S4\.1\*\* — -h \{/m)
})

test('init -h and init --scope project --help create nothing', () => {
  DD = path.join(T, 'fresh', 'design')
  for (const args of [['init', '-h'], ['init', '--scope', 'project', '--help']]) {
    const r = prrd(...args)
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stdout.startsWith(`usage: ${BIN.prrdgrep} init `), r.stdout)
    assert.ok(!fs.existsSync(path.join(T, 'fresh')), `${args.join(' ')} created the design tree`)
  }
})
