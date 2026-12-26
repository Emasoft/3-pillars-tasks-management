// TRDD-4JWNJQEE, increment A: the PRRD metadata block `{key:value, key:value}` at the end of a rule's declaration line.
// Before: a block was plain rule text, so `edit` of a block value alone at the same version was refused as a TEXT change,
// adding or removing a block likewise, and lint did not look inside it. Now the block is parsed, linted, and cut out of
// the text the version clause compares; the golden clause is NOT loosened. A block that holds `created` or `updated`
// cannot be removed (TRDD-IU6HDHQY); adding a block and removing one without stamps stay legal at the same version.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs, or $PRRDGREP_BIN for a mutation run) under a fake HOME.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const BIN = process.env.PRRDGREP_BIN || path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs')
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
// TRDD-4ITW1FQL: every PRRD write raises prrd-version and stamps the file-level updated:, and refuses a PRRD without them, so the
// fixture carries both.
const FM_UPD = '2020-01-01T00:00:00+0100'
// The updated: line takes the place of a project: line, so every line number the tests below pin stays where it was.
const FM = `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\n---\n\n# Project Requirements & Rules\n\n`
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
// TRDD-4ITW1FQL: after a successful write, unbump checks that prrd-version rose and the file-level updated: moved, then puts the fixture
// values back, so a test still compares every other byte exactly. A refused write is compared with read() itself, byte for byte.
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
// The one-line rule S2.1 edited at the same version: `--expect` and `--replace` are substrings of that line.
const editS2 = (expect, replace, ...flags) => prrd('edit', 'S2.1', '--expect', expect, '--replace', replace, ...flags)

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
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
  assert.equal(unbump(read()), BASE.replace(S2, S2.replace('implemented:false', 'implemented:true')))
  assertLintClean()
})

test('edit that adds a block to a rule without one lands at the same version', () => {
  put(BASE)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three {implemented:false}')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {implemented:false}`))
  assertLintClean()
})

// TRDD-IU6HDHQY: a block that holds `created` or `updated` can no longer be removed by `edit`, whole or key by key. The stamps are the
// rule's history (`created` is written once, `updated` is never deleted), and allowing the block to go would let a second edit write a
// new one with a different `created`. A block with neither stamp is still plain tracking state and still goes at the same version.
test('edit that removes a block holding NO created/updated lands at the same version, lint clean', () => {
  const S4 = '- **S4.1** — silver four {implemented:false}'
  const base = prrdOf(G1, `${S2}\n${S3}\n${S4}`)
  put(base)
  const r = prrd('edit', 'S4.1', '--expect', 'silver four {implemented:false}', '--replace', 'silver four')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), base.replace(S4, '- **S4.1** — silver four'))
  assertLintClean()
})

test('edit that removes the block of a rule holding created is refused with the write-once message, file byte-identical', () => {
  put(BASE)
  const r = editS2(`silver two ${BLOCK}`, 'silver two')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /metadata key "created" is write-once/)
  assert.equal(read(), BASE)
})

test('edit that adds a first block with created and updated to a rule that has none lands: the refusal targets removal only', () => {
  put(BASE)
  const add = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three {created:2026-11-19T00:00:00+0100, updated:2026-11-19T00:00:00+0100}')
  assert.equal(add.status, 0, add.stdout + add.stderr)
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {created:2026-11-19T00:00:00+0100, updated:2026-11-19T00:00:00+0100}`))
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


// TRDD-7XT3GB1Y: an updated earlier than created of the same block is a finding, compared as instants (not strings).
test('lint and validate report an updated earlier than the created of the same block', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {created:2026-11-18T00:24:05+0100, updated:2026-11-17T00:24:05+0100}'))
  for (const verb of ['lint', 'validate']) {
    const r = prrd(verb)
    assert.equal(r.status, 1, `${verb}: ${r.stdout}${r.stderr}`)
    assert.match(r.stdout + r.stderr, /metadata key "updated" is earlier than "created"/)
  }
})

test('a block whose updated equals created, or names the same instant in another offset, lints and validates clean', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {created:2026-11-18T00:24:05+0100, updated:2026-11-18T00:24:05+0100}\n- **S3.1** — silver three {created:2026-11-18T00:24:05+0100, updated:2026-11-17T23:24:05+0000}'))
  assertLintClean()
})


// TRDD-7XT3GB1Y: set goes through the same gate, so it cannot write an updated earlier than created either.
test('set of updated to an instant earlier than created is refused, file byte-identical', () => {
  put(BASE)
  const early = prrd('set', 'S2.1', 'updated', '2019-12-31T00:00:00+0100')
  assert.equal(early.status, 2, early.stdout + early.stderr)
  assert.match(early.stderr, /metadata key "updated" is earlier than "created"/)
  assert.equal(read(), BASE)
})

// Regression guard (passes on HEAD too): the clock stamp of set may move a too-late updated backward, and that must not be refused.
test('set of another key on a rule whose updated lies later than now lands and stamps updated with the time of the call', () => {
  put(prrdOf(G1, S2.replace(BLOCK, '{implemented:false, created:2026-11-18T00:24:05+0100, updated:2099-01-02T03:04:05+0100}')))
  const r = prrd('set', 'S2.1', 'implemented', 'true')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(read(), /\{implemented:true, created:2026-11-18T00:24:05\+0100, updated:\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}\}/)
  assert.doesNotMatch(read(), /updated:2099/)
  assertLintClean()
})

// A line that already carries an updated earlier than its created is unrevisable until repaired: the repair must name a valid pair.
test('a line with an updated earlier than created is refused for any edit until an edit names a valid pair', () => {
  const bad = prrdOf(G1, S2.replace(BLOCK, '{created:2026-11-18T00:24:05+0100, updated:2026-11-17T00:24:05+0100}'))
  put(bad)
  const other = prrd('edit', 'S2.1', '--expect', '{created:', '--replace', '{x:1, created:')
  assert.equal(other.status, 2, other.stdout + other.stderr)
  assert.match(other.stderr, /metadata key "updated" is earlier than "created"/)
  assert.equal(read(), bad, 'a refused edit writes nothing')
  const repair = prrd('edit', 'S2.1', '--expect', 'updated:2026-11-17T00:24:05+0100', '--replace', 'updated:2026-11-18T00:24:05+0100')
  assert.equal(repair.status, 0, repair.stdout + repair.stderr)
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
  assert.equal(unbump(read()), crlf.replace(`${S2}\r\n`, `${S2.replace('implemented:false', 'implemented:true')}\r\n`))
  assertLintClean()
})

test('a block-only edit of a GOLDEN rule is refused without --user (file unchanged) and lands with it', () => {
  put(BASE)
  const no = prrd('edit', 'G1.1', '--expect', 'implemented:false', '--replace', 'implemented:true')
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /rule G1\.1 is GOLDEN — golden rules come from the USER/)
  assert.doesNotMatch(no.stderr, /TEXT changed but its version did not/)
  assert.equal(read(), BASE)
  const yes = prrd('edit', 'G1.1', '--expect', 'implemented:false', '--replace', 'implemented:true', '--user')
  assert.equal(yes.status, 0, yes.stdout + yes.stderr)
  assert.equal(unbump(read()), BASE.replace(G1, G1.replace('implemented:false', 'implemented:true')))
})

// TRDD-4JWNJQEE increment B: `show` prints the entries of the block, one `key: value` row each, after the line.
// The line numbers are those of BASE: S2.1 is on line 16 and S3.1 on line 17 of the file.
test('show of a rule with a block prints the line, then one key: value row per entry in written order', () => {
  put(BASE)
  const r = prrd('show', 'S2.1')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, `S2.1\nPRRD.md:16\n\n${S2}\nimplemented: false\ncreated: 2026-11-18T00:24:05+0100\n`)
})

test('show of a rule without a block prints exactly the id, the place and the line, no extra row', () => {
  put(BASE)
  const r = prrd('show', 'S3.1')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, `S3.1\nPRRD.md:17\n\n${S3}\n`)
})

test('show of a rule with a duplicate key prints the first entry of that key only', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {implemented:false, owner:ana, implemented:true}'))
  const r = prrd('show', 'S2.1')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, 'S2.1\nPRRD.md:16\n\n- **S2.1** — silver two {implemented:false, owner:ana, implemented:true}\nimplemented: false\nowner: ana\n')
})

test('show --porcelain of a rule with a block has the same four TAB fields as one without, and no entry row', () => {
  put(BASE)
  // WHY the one-line assertion: splitting on TAB alone still gives four fields if an entry row followed the record line.
  const lineOf = (id) => { const out = prrd('show', id, '--porcelain').stdout; assert.equal(out.split('\n').length, 2, out); return out.replace(/\n$/, '') }
  const fields = (id) => lineOf(id).split('\t')
  const withBlock = fields('S2.1')
  const without = fields('S3.1')
  assert.equal(withBlock.length, 4)
  assert.equal(without.length, 4)
  assert.equal(withBlock[0], without[0])
  assert.ok(withBlock[0].endsWith(path.join('requirements', 'PRRD.md')), withBlock[0])
  assert.deepEqual(withBlock.slice(1), ['S2.1', '16', ''])
  assert.deepEqual(without.slice(1), ['S3.1', '17', ''])
})

test('show of a CRLF rule prints the same entry rows as the LF rule, with no carriage return in any value', () => {
  // WHY: `meta` comes from the same tail pattern the gate and lint judge; a trailing \r on the line must not leak into the last value.
  put(BASE.replace(/\n/g, '\r\n'))
  const r = prrd('show', 'S2.1')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const rows = r.stdout.split('\n').slice(4)
  assert.deepEqual(rows, ['implemented: false', 'created: 2026-11-18T00:24:05+0100', ''])
})

test('specgrep show of a clause whose line ends with a brace group prints no entry rows: the block is PRRD-only', () => {
  const clause = '`AB-CD-01` **one** — first clause {implemented:false}'
  fs.writeFileSync(path.join(DD, 'specs', 's.md'), `# Spec\n\n${clause}\n`)
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), '--design-dir', DD, 'show', 'AB-CD-01'], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, `AB-CD-01\ns.md:3\n\n${clause}\n`)
})

// TRDD-4JWNJQEE increment C1: `prrdgrep set <id> <key> <value> [--no-bump] [--user]` and the trailing-spaces gap.
// --no-bump keeps `updated` out of the bytes, so the expected line of most tests is exact; the tests of `updated` itself follow.
const S2_ID = '- **S2.1** — silver two'
const lineAt = (text, id) => text.split('\n').find((l) => l.startsWith(`- **${id}**`))
const ISO = '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}[+-]\\d{4}'
const setOk = (...args) => {
  const r = prrd('set', ...args)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return r
}

test('set changes the value of a key that is in the block, nothing else moves', () => {
  put(BASE)
  setOk('S2.1', 'implemented', 'true', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S2, `${S2_ID} {implemented:true, created:2026-11-18T00:24:05+0100}`))
  assertLintClean()
})

test('set appends a key that is not in the block, after the others', () => {
  put(BASE)
  setOk('S2.1', 'owner', 'ana', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S2, `${S2_ID} {implemented:false, created:2026-11-18T00:24:05+0100, owner:ana}`))
  assertLintClean()
})

test('set creates the block on a rule that has none, with no created key', () => {
  put(BASE)
  setOk('S3.1', 'implemented', 'false', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {implemented:false}`))
  assertLintClean()
})

test('a second set of the same key replaces the first value instead of adding an entry', () => {
  put(BASE)
  setOk('S3.1', 'owner', 'ana', '--no-bump')
  setOk('S3.1', 'owner', 'bob', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {owner:bob}`))
})

test('an unknown key of the block survives a set of another key, in its place', () => {
  put(prrdOf(G1, `${S2_ID} {owner:ana, implemented:false}`))
  setOk('S2.1', 'implemented', 'true', '--no-bump')
  assert.equal(unbump(read()), prrdOf(G1, `${S2_ID} {owner:ana, implemented:true}`))
})

test('set of another key leaves created byte-identical (D4)', () => {
  put(BASE)
  setOk('S2.1', 'implemented', 'true')
  assert.match(lineAt(read(), 'S2.1'), new RegExp(`^- \\*\\*S2\\.1\\*\\* — silver two \\{implemented:true, created:2026-11-18T00:24:05\\+0100, updated:${ISO}\\}$`))
})

test('set of created on a rule that already has one is refused, file byte-identical (D4)', () => {
  put(BASE)
  const r = prrd('set', 'S2.1', 'created', '2027-01-01T00:00:00+0100')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /metadata key "created" is write-once/)
  assert.equal(read(), BASE)
})

test('--no-bump on a verb other than set is refused, naming it', () => {
  put(BASE)
  const r = prrd('show', 'S2.1', '--no-bump')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /--no-bump applies only to `set` \(got it on `show`\)/)
})

test('set with an extra token is refused, file byte-identical', () => {
  put(BASE)
  const r = prrd('set', 'S2.1', 'implemented', 'true', 'extra')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /unrecognised argument\(s\) on `set`: extra/)
  assert.equal(read(), BASE)
})

test('set with a missing argument is refused with the usage line, file byte-identical', () => {
  put(BASE)
  const r = prrd('set', 'S2.1', 'implemented')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /set needs an id, a key and a value/)
  assert.equal(read(), BASE)
})

test('set also writes updated, in ISO form with the local offset (the shape, not the clock)', () => {
  put(BASE)
  setOk('S2.1', 'implemented', 'true')
  assert.match(lineAt(read(), 'S2.1'), new RegExp(`, updated:${ISO}\\}$`))
  assertLintClean()
})

test('set --no-bump does not write updated', () => {
  put(BASE)
  setOk('S2.1', 'implemented', 'true', '--no-bump')
  assert.ok(!lineAt(read(), 'S2.1').includes('updated:'), lineAt(read(), 'S2.1'))
})

test('setting updated itself writes exactly the given value and no second stamp', () => {
  put(BASE)
  setOk('S2.1', 'updated', '2027-03-04T05:06:07+0100')
  assert.equal(unbump(read()), BASE.replace(S2, `${S2_ID} {implemented:false, created:2026-11-18T00:24:05+0100, updated:2027-03-04T05:06:07+0100}`))
})

test('set leaves the id and version of the rule and every other line of the file byte-identical', () => {
  put(BASE)
  setOk('S2.1', 'implemented', 'true')
  const before = BASE.split('\n')
  const after = unbump(read()).split('\n')
  assert.equal(after.length, before.length)
  const moved = before.flatMap((l, i) => (l === after[i] ? [] : [i]))
  assert.deepEqual(moved.map((i) => before[i]), [S2])
  assert.ok(after[moved[0]].startsWith(`${S2_ID} {`), after[moved[0]])
})

test('set on a GOLDEN rule is refused without --user (file byte-identical) and lands with it', () => {
  put(BASE)
  const no = prrd('set', 'G1.1', 'implemented', 'true', '--no-bump')
  assert.equal(no.status, 2, no.stdout + no.stderr)
  assert.match(no.stderr, /rule G1\.1 is GOLDEN — golden rules come from the USER/)
  assert.equal(read(), BASE)
  setOk('G1.1', 'implemented', 'true', '--no-bump', '--user')
  assert.equal(unbump(read()), BASE.replace(G1, G1.replace('implemented:false', 'implemented:true')))
})

for (const [label, args, message] of [
  ['a bad boolean for a known key', ['S2.1', 'implemented', 'maybe'], /metadata key "implemented" takes true or false, got "maybe"/],
  ['a date of the wrong shape', ['S2.1', 'updated', '2026-11-18'], /metadata key "updated" takes YYYY-MM-DDTHH:MM:SS\+HHMM, got "2026-11-18"/],
  ['a date that is not on the calendar', ['S2.1', 'updated', '2026-02-30T00:00:00+0100'], /metadata key "updated" names a day that does not exist/],
  ['a key outside the grammar', ['S2.1', 'Bad_Key', 'x'], /metadata key "Bad_Key" is outside the grammar/],
  ['a value with a space', ['S2.1', 'owner', 'ana bob'], /metadata value "ana bob" is outside the grammar/],
]) {
  test(`set with ${label} is refused with exit 2, file byte-identical`, () => {
    put(BASE)
    const r = prrd('set', ...args)
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, message)
    assert.equal(read(), BASE)
  })
}

test('a CRLF rule keeps its line ending after set', () => {
  const crlf = BASE.replace(/\n/g, '\r\n')
  put(crlf)
  setOk('S2.1', 'implemented', 'true', '--no-bump')
  assert.equal(unbump(read()), crlf.replace(`${S2}\r\n`, `${S2_ID} {implemented:true, created:2026-11-18T00:24:05+0100}\r\n`))
  assertLintClean()
})

test('specgrep set is refused: a clause has no metadata block, file byte-identical', () => {
  const specFile = path.join(DD, 'specs', 's.md')
  const body = '# Spec\n\n`AB-CD-01` **one** — first clause\n'
  fs.writeFileSync(specFile, body)
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), '--design-dir', DD, 'set', 'AB-CD-01', 'implemented', 'true'], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /specgrep has no `set`/)
  assert.equal(fs.readFileSync(specFile, 'utf8'), body)
})

// The trailing-spaces gap: spaces or tabs at the END of a declaration line are not rule text (the card, increment A checks).
const S3_SP = `${S3}  `
const SP_BASE = prrdOf(G1, `${S2}\n${S3_SP}`)

test('a block added to a line that ends with spaces, before the spaces, lands at the same version', () => {
  put(SP_BASE)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three {implemented:false}')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), SP_BASE.replace(S3_SP, `${S3} {implemented:false}  `))
})

test('a block added to a line that ends with spaces, in place of the spaces, lands at the same version', () => {
  put(SP_BASE)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three  ', '--replace', 'silver three {implemented:false}')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), SP_BASE.replace(S3_SP, `${S3} {implemented:false}`))
})

test('a block removed so that spaces stay at the end of the line lands at the same version', () => {
  put(prrdOf(G1, `${S2}\n${S3} {implemented:false}`))
  const r = prrd('edit', 'S3.1', '--expect', ' {implemented:false}', '--replace', '  ')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(unbump(read()), SP_BASE)
})

test('a change of the wording on a line that ends with spaces still needs a version bump', () => {
  put(SP_BASE)
  const r = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver THREE')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /rule S3\.1's TEXT changed but its version did not/)
  assert.equal(read(), SP_BASE)
})

test('set puts a new block before the trailing spaces of the line, which stay', () => {
  put(SP_BASE)
  setOk('S3.1', 'implemented', 'true', '--no-bump')
  assert.equal(unbump(read()), SP_BASE.replace(S3_SP, `${S3} {implemented:true}  `))
})

// The reading of D1 the card gives ("any change of the block moves updated"): a set that changes nothing writes nothing, so it
// stamps nothing. The brief of the increment says "every set"; this test pins the card's reading so the main session can see it.
test('a set whose value is already there writes nothing and does not stamp updated', () => {
  put(BASE)
  const r = setOk('S2.1', 'implemented', 'false')
  assert.match(r.stdout, /S2\.1: implemented is already false; nothing written/)
  assert.equal(read(), BASE)
})

test('an edit that only adds or removes spaces at the end of a line lands at the same version, wording untouched', () => {
  put(BASE)
  const add = prrd('edit', 'S3.1', '--expect', 'silver three', '--replace', 'silver three  ')
  assert.equal(add.status, 0, add.stdout + add.stderr)
  assert.equal(unbump(read()), BASE.replace(S3, S3_SP))
  const drop = prrd('edit', 'S3.1', '--expect', 'silver three  ', '--replace', 'silver three')
  assert.equal(drop.status, 0, drop.stdout + drop.stderr)
  assert.equal(unbump(read()), BASE)
})

// Decided by the main session: an unknown id exits 1 like `edit` and `show` (the tool's "no match" code); 2 stays "could not run".
test('set of an unknown rule id exits 1 with the no-record message, like edit and show, file byte-identical', () => {
  put(BASE)
  const r = prrd('set', 'S9.9', 'implemented', 'true')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stderr, /no PRRD record "S9\.9"/)
  assert.equal(read(), BASE)
})

// Decision (2) of the main session: an explicit `set <id> created <v>` on a rule with no `created` is allowed; once there it is write-once.
test('set of created on a rule with no block lands, and a later set of another key leaves that created byte-identical', () => {
  put(BASE)
  setOk('S3.1', 'created', '2026-11-18T00:24:05+0100', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {created:2026-11-18T00:24:05+0100}`))
  assertLintClean()
  setOk('S3.1', 'implemented', 'true', '--no-bump')
  assert.equal(unbump(read()), BASE.replace(S3, `${S3} {created:2026-11-18T00:24:05+0100, implemented:true}`))
  assertLintClean()
})

// TRDD-3TNC3ENS box 2, decided 2026-12-20: a set on a rule with no block writes the change stamp (updated) and never a created,
// because updated is true at write time and a created stamp would claim a creation that did not happen then (G34.1). Lint stays clean.
test('set on a rule with no block stamps updated, writes no created, and lint stays clean', () => {
  put(BASE)
  setOk('S3.1', 'implemented', 'true')
  const line = read().split('\n').find((l) => l.includes('**S3.1**'))
  assert.match(line, /\{implemented:true, updated:\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d{4}\}\s*$/)
  assert.ok(!line.includes('created'), line)
  assertLintClean()
})

// TRDD-4JWNJQEE increment C2: `list --json` and `show <id> --json` give the rules as data. Line numbers are those of BASE:
// G1.1 is on line 10, S2.1 on line 16, S3.1 on line 17. `path` is relative to the corpus root, as `show` prints it.
const rule = (id, tier, number, version, text, meta, line, lines) => ({ id, tier, number, version, text, meta, line, lines, path: 'PRRD.md' })
const BASE_RECORDS = [
  rule('G1.1', 'golden', 1, 1, 'golden one', { implemented: 'false', created: '2026-11-18T00:24:05+0100' }, 10, 1),
  rule('S2.1', 'silver', 2, 1, 'silver two', { implemented: 'false', created: '2026-11-18T00:24:05+0100' }, 16, 1),
  rule('S3.1', 'silver', 3, 1, 'silver three', {}, 17, 1),
]
const jsonOk = (...args) => {
  const r = prrd(...args, '--json')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return JSON.parse(r.stdout)
}

test('list --json prints one document with every rule in file order: golden, silver with a block, silver without one', () => {
  put(BASE)
  assert.deepEqual(jsonOk('list'), { schema: 1, records: BASE_RECORDS })
})

test('show <id> --json prints the same document shape with the one record', () => {
  put(BASE)
  assert.deepEqual(jsonOk('show', 'S2.1'), { schema: 1, records: [BASE_RECORDS[1]] })
})

test('text is the wording alone: no id, no dash, no block, no spaces at the end, even when the line ends with spaces', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {implemented:false}  \n- **S3.1** — silver three  '))
  assert.deepEqual(jsonOk('list').records.map((r) => r.text), ['golden one', 'silver two', 'silver three'])
})

test('a rule written without the dash keeps its wording as written, only the spaces after the id are dropped', () => {
  put(prrdOf(G1, '- **S2.1**   silver two without a dash'))
  assert.equal(jsonOk('show', 'S2.1').records[0].text, 'silver two without a dash')
})

test('meta is {} for a rule without a block and for a malformed trailing group, which stays in the text', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {implemented: true}\n- **S3.1** — silver three'))
  const [, malformed, none] = jsonOk('list').records
  assert.deepEqual(malformed.meta, {})
  assert.equal(malformed.text, 'silver two {implemented: true}')
  assert.deepEqual(none.meta, {})
})

test('meta values are strings as written, and on a duplicate key the first entry wins', () => {
  put(prrdOf(G1, '- **S2.1** — silver two {weight:3, ok:true, owner:ana+bob, weight:9}'))
  assert.deepEqual(jsonOk('show', 'S2.1').records[0].meta, { weight: '3', ok: 'true', owner: 'ana+bob' })
})

test('a CRLF file gives the same document as the LF file, with no carriage return in any text or value', () => {
  put(BASE.replace(/\n/g, '\r\n'))
  const r = prrd('list', '--json')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!r.stdout.includes('\\r'), r.stdout)
  assert.deepEqual(JSON.parse(r.stdout), { schema: 1, records: BASE_RECORDS })
})

test('list --json on a PRRD with no rule prints an empty records array and exits 0, where the plain list exits 1', () => {
  put(`${FM}${GOLDEN_H}\n\n---\n\n${SILVER_H}\n`)
  assert.deepEqual(jsonOk('list'), { schema: 1, records: [] })
  assert.equal(prrd('list').status, 1)
})

test('show --json of an unknown id exits 1 with nothing on stdout', () => {
  put(BASE)
  const r = prrd('show', 'S9.9', '--json')
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.equal(r.stdout, '')
})

test('list --json prints every rule of a large PRRD: no cap at 50 and no output lost at exit', () => {
  // WHY 1200 rules: the plain listing caps at 50, and a document of a few hundred KB is larger than a pipe buffer,
  // which is where a process.exit right after the write would cut it.
  const rules = Array.from({ length: 1200 }, (_, i) => `- **S${i + 2}.1** — silver rule number ${i + 2} {implemented:false}`).join('\n')
  put(prrdOf(G1, rules))
  const r = prrd('list', '--json')
  assert.equal(r.status, 0, r.stderr)
  assert.ok(r.stdout.length > 200000, String(r.stdout.length))
  const doc = JSON.parse(r.stdout)
  assert.equal(doc.records.length, 1201)
  assert.equal(doc.records[1200].text, 'silver rule number 1201')
})

test('list --json --limit 2 prints two records and names what it dropped on stderr', () => {
  put(BASE)
  const r = prrd('list', '--json', '--limit', '2')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(JSON.parse(r.stdout), { schema: 1, records: BASE_RECORDS.slice(0, 2) })
  assert.match(r.stderr, /\+1 more not shown/)
})

for (const [label, args, message] of [
  ['--json with --porcelain on list', ['list', '--json', '--porcelain'], /--json and --porcelain/],
  ['--json with --porcelain on show', ['show', 'S2.1', '--json', '--porcelain'], /--json and --porcelain/],
  ['--json on lint', ['lint', '--json'], /--json applies only to `list`, `show`, or `validate <TRDD>` \(got it on `lint`\)/],
  ['--json on a search', ['silver', '--json'], /--json applies only to `list`, `show`, or `validate <TRDD>` \(got it on `silver`\)/],
  ['--json on edit', ['edit', 'S2.1', '--expect', 'silver two', '--replace', 'x', '--json'], /--json applies only to `list`, `show`, or `validate <TRDD>` \(got it on `edit`\)/],
]) {
  test(`${label} is refused with exit 2 and a line that names it, stdout empty, file byte-identical`, () => {
    put(BASE)
    const r = prrd(...args)
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, '')
    assert.match(r.stderr, message)
    assert.equal(read(), BASE)
  })
}

test('specgrep list --json is refused with exit 2 and a line that names it', () => {
  fs.writeFileSync(path.join(DD, 'specs', 's.md'), '# Spec\n\n`AB-CD-01` **one** — first clause\n')
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), '--design-dir', DD, 'list', '--json'], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '')
  assert.match(r.stderr, /--json applies only to prrdgrep \(got it on specgrep\)/)
})

test('the plain list prints exactly what it printed before --json existed: id, place, whole line', () => {
  put(BASE)
  const r = prrd('list')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, `G1.1${' '.repeat(7)}PRRD.md:10${' '.repeat(19)}${G1}\nS2.1${' '.repeat(7)}PRRD.md:16${' '.repeat(19)}${S2}\nS3.1${' '.repeat(7)}PRRD.md:17${' '.repeat(19)}${S3}\n`)
})

test('list --porcelain prints exactly what it printed before --json existed: path, id, line, zone, no rule text', () => {
  put(BASE)
  const r = prrd('list', '--porcelain')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, `${PRRD()}\tG1.1\t10\t\n${PRRD()}\tS2.1\t16\t\n${PRRD()}\tS3.1\t17\t\n`)
})
test('list --json and show --json on a language-fenced PRRD print nothing on stdout and exit 3 and 2, like the plain verbs', () => {
  // WHY: a refused file must never yield a partial document; a PRRD corpus holds one file, so this is the every-file-refused case.
  put(`---js\n{ "prrd-version": "0.1" }\n---\n${BASE}`)
  const list = prrd('list', '--json')
  assert.equal(list.status, 3, list.stdout + list.stderr)
  assert.equal(list.stdout, '')
  assert.match(list.stderr, /PRRD\.md/)
  const show = prrd('show', 'S2.1', '--json')
  assert.equal(show.status, 2, show.stdout + show.stderr)
  assert.equal(show.stdout, '')
})

// TRDD-4JWNJQEE increment D: `add` takes a repeatable --meta <key:value>, stamps {created, updated} from ONE clock read, refuses a text
// that ends with a block, refuses a second add of the same text and source-draft inside its lock, and prints one machine line with
// --porcelain. BASE has S3.1 on line 17 as its last rule and its SILVER section runs to the end of the file, so the first rule `add`
// writes is S4.1 on line 18.
const isoMs = (s) => Date.parse(s.replace(/([+-]\d{2})(\d{2})$/, '$1:$2'))
const NEW_TAIL = new RegExp(` \\{created:(${ISO}), updated:(${ISO})\\}$`)
const addSilver = (text, ...flags) => prrd('add', 'silver', text, ...flags)
const addRefused = (r, message) => {
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, '')
  assert.match(r.stderr, message)
}

test('add --meta writes the entries in typed order, then created and updated equal to each other and within the time of the call', () => {
  put(BASE)
  const before = Date.now()
  const r = addSilver('new rule', '--meta', 'a:b', '--meta', 'source-draft:D1')
  const after = Date.now()
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const line = lineAt(read(), 'S4.1')
  const m = new RegExp(`^- \\*\\*S4\\.1\\*\\* — new rule \\{a:b, source-draft:D1, created:(${ISO}), updated:(${ISO})\\}$`).exec(line)
  assert.ok(m, line)
  assert.equal(m[1], m[2])
  // The stamp has one-second resolution, so the window is the call's own time widened by a second on each side.
  assert.ok(isoMs(m[1]) >= before - 1000 && isoMs(m[1]) <= after + 1000, `${m[1]} outside [${before}, ${after}]`)
  assert.equal(unbump(read()), `${BASE}${line}\n`)
  assertLintClean()
})

test('add with no --meta writes the block {created:T, updated:T} and nothing else', () => {
  put(BASE)
  const r = addSilver('plain rule')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const line = lineAt(read(), 'S4.1')
  const m = NEW_TAIL.exec(line)
  assert.ok(m, line)
  assert.equal(m[1], m[2])
  assert.equal(line, `- **S4.1** — plain rule {created:${m[1]}, updated:${m[2]}}`)
  assertLintClean()
})

test('a created given by --meta is kept where it was typed and is not stamped again; updated is still stamped', () => {
  put(BASE)
  const r = addSilver('dated rule', '--meta', 'x:1', '--meta', 'created:2020-01-02T03:04:05+0100')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const line = lineAt(read(), 'S4.1')
  assert.match(line, new RegExp(`^- \\*\\*S4\\.1\\*\\* — dated rule \\{x:1, created:2020-01-02T03:04:05\\+0100, updated:${ISO}\\}$`))
  assertLintClean()
})

// TRDD-7XT3GB1Y: a typed created AND a later typed updated are both kept (an import names the pair); a typed updated alone is refused (next test).
test('created and a later updated given by --meta are both kept where typed and not stamped again', () => {
  put(BASE)
  const r = addSilver('dated rule', '--meta', 'created:2020-01-02T03:04:05+0100', '--meta', 'updated:2020-06-07T08:09:10+0100')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const line = lineAt(read(), 'S4.1')
  assert.match(line, /^- \*\*S4\.1\*\* — dated rule \{created:2020-01-02T03:04:05\+0100, updated:2020-06-07T08:09:10\+0100\}$/)
  assertLintClean()
})
test('add with an updated typed by --meta that is earlier than the created it stamps is refused, file byte-identical', () => {
  put(BASE)
  const r = addSilver('past rule', '--meta', 'updated:2020-01-02T03:04:05+0100')
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /metadata key "updated" is earlier than "created"/)
  assert.equal(read(), BASE)
})


test('the help of add says that a typed updated earlier than the created of the block is refused', () => {
  const r = prrd('help')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /an updated earlier than the created of the\s+same block is refused/)
})

test('a --meta value with colons (an ISO date) splits at the first colon: the key stays whole, the value keeps every colon', () => {
  put(BASE)
  const r = addSilver('colon rule', '--meta', 'when:2026-11-18T01:02:03+0100')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S4.1'), /^- \*\*S4\.1\*\* — colon rule \{when:2026-11-18T01:02:03\+0100, created:/)
  assert.equal(jsonOk('show', 'S4.1').records[0].meta.when, '2026-11-18T01:02:03+0100')
})

test('--meta=<key:value> is the same flag as --meta <key:value>', () => {
  put(BASE)
  const r = addSilver('equals rule', '--meta=a:b')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S4.1'), /^- \*\*S4\.1\*\* — equals rule \{a:b, created:/)
})

for (const [label, flags, message] of [
  ['a --meta with no colon', ['--meta', 'nocolon'], /has no colon/],
  ['a --meta with an uppercase key', ['--meta', 'Bad:x'], /key "Bad" is outside the grammar/],
  ['a --meta with an empty key', ['--meta', ':x'], /key "" is outside the grammar/],
  ['a --meta with an empty value', ['--meta', 'k:'], /value "" is outside the grammar/],
  ['a --meta value with a space', ['--meta', 'k:a b'], /value "a b" is outside the grammar/],
  ['a --meta value with a comma', ['--meta', 'k:a,b'], /value "a,b" is outside the grammar/],
  ['the same key given twice', ['--meta', 'a:1', '--meta', 'a:2'], /key "a" given twice/],
  ['a known boolean key with a bad value (the gate)', ['--meta', 'implemented:maybe'], /"implemented" takes true or false, got "maybe"/],
  ['a known date key with a bad value (the gate)', ['--meta', 'created:yesterday'], /"created" takes YYYY-MM-DDTHH:MM:SS\+HHMM/],
  ['a --meta with no value', ['--meta'], /--meta needs a value/],
]) {
  test(`add with ${label} is refused with exit 2, stdout empty, file byte-identical`, () => {
    put(BASE)
    addRefused(addSilver('refused rule', ...flags), message)
    assert.equal(read(), BASE)
  })
}

for (const [label, args] of [
  ['list', ['list', '--meta', 'a:b']],
  ['show', ['show', 'S2.1', '--meta', 'a:b']],
  ['set', ['set', 'S2.1', 'k', 'v', '--meta', 'a:b']],
  ['edit', ['edit', 'S2.1', '--expect', 'silver two', '--replace', 'x', '--meta', 'a:b']],
]) {
  test(`--meta on ${label} is refused with exit 2 and a line that names it, file byte-identical`, () => {
    put(BASE)
    addRefused(prrd(...args), new RegExp(`--meta applies only to \`add\` \\(got it on \`${label}\`\\)`))
    assert.equal(read(), BASE)
  })
}

test('--meta after the -- end marker is rule text, not an option', () => {
  put(BASE)
  const r = prrd('add', 'silver', '--', 'text', '--meta', 'a:b')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S4.1'), /^- \*\*S4\.1\*\* — text --meta a:b \{created:/)
})

test('a rule text that ends with a well-formed block is refused with exit 2, the message names --meta, file byte-identical', () => {
  put(BASE)
  addRefused(addSilver('rule {a:b}'), /--meta/)
  assert.equal(read(), BASE)
})

test('a rule text that ends with a malformed block is refused with exit 2, the message names --meta, file byte-identical', () => {
  put(BASE)
  addRefused(addSilver('rule {a: b}'), /--meta/)
  assert.equal(read(), BASE)
})

test('a rule text that ends with {x} lands with {x} in its wording, and show --json gives the wording whole', () => {
  put(BASE)
  const r = addSilver('rule {x}')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S4.1'), /^- \*\*S4\.1\*\* — rule \{x\} \{created:/)
  assert.equal(jsonOk('show', 'S4.1').records[0].text, 'rule {x}')
  assertLintClean()
})

const SOURCE = ['--meta', 'source-draft:D1']

test('a second add of the same text and the same source entry exits 2, stdout empty, stderr names the existing id and line, file byte-identical', () => {
  put(BASE)
  assert.equal(addSilver('same rule', ...SOURCE).status, 0)
  const once = read()
  addRefused(addSilver('same rule', ...SOURCE), /rule S4\.1 \(line 18\) already has this text and source-draft:D1/)
  assert.equal(read(), once)
})

test('the same text with ANOTHER source entry lands as a new rule', () => {
  put(BASE)
  assert.equal(addSilver('same rule', ...SOURCE).status, 0)
  const r = addSilver('same rule', '--meta', 'source-draft:D2')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S5.1'), /^- \*\*S5\.1\*\* — same rule \{source-draft:D2, created:/)
  assertLintClean()
})

test('another text with the same source entry lands as a new rule', () => {
  put(BASE)
  assert.equal(addSilver('first rule', ...SOURCE).status, 0)
  const r = addSilver('second rule', ...SOURCE)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S5.1'), /^- \*\*S5\.1\*\* — second rule \{source-draft:D1, created:/)
  assertLintClean()
})

test('the same text and source entry in the OTHER tier is refused, naming the rule of the first tier', () => {
  put(BASE)
  assert.equal(addSilver('same rule', ...SOURCE).status, 0)
  const once = read()
  addRefused(prrd('add', 'golden', '--user', 'same rule', ...SOURCE), /rule S4\.1 \(line 18\) already has this text and source-draft:D1/)
  assert.equal(read(), once)
})

test('without a source entry the same text lands twice: the guard does not apply', () => {
  put(BASE)
  assert.equal(addSilver('same rule').status, 0)
  const r = addSilver('same rule')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(lineAt(read(), 'S5.1'), /^- \*\*S5\.1\*\* — same rule \{created:/)
  assertLintClean()
})

test('8 add processes started together with the same text and source entry end with exactly one exit 0, one rule in the file, lint clean', async () => {
  // WHY concurrent and not a sequential double add: a sequential second add would also be refused by a check made BEFORE the lock.
  // Only a check made on the lines read INSIDE the lock sees the rule a peer wrote while this process waited for it.
  put(BASE)
  const one = () => new Promise((resolve) => {
    const child = spawn(NODE, [BIN, '--design-dir', DD, 'add', 'silver', 'raced rule', ...SOURCE], {
      env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
    })
    let stdout = '', stderr = ''
    child.stdout.on('data', (d) => { stdout += d })
    child.stderr.on('data', (d) => { stderr += d })
    child.on('close', (status) => resolve({ status, stdout, stderr }))
  })
  const results = await Promise.all(Array.from({ length: 8 }, one))
  const statuses = results.map((x) => x.status).sort()
  assert.deepEqual(statuses, [0, 2, 2, 2, 2, 2, 2, 2], JSON.stringify(results))
  for (const loser of results.filter((x) => x.status === 2)) {
    assert.equal(loser.stdout, '')
    assert.match(loser.stderr, /already has this text and source-draft:D1/)
  }
  assert.equal(read().split('\n').filter((l) => l.includes('raced rule')).length, 1)
  assertLintClean()
})

test('add --porcelain prints exactly one line, the row list --porcelain prints for that rule, and nothing on stderr', () => {
  put(BASE)
  const r = addSilver('machine rule', '--porcelain')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stderr, '')
  assert.equal(r.stdout, `${PRRD()}\tS4.1\t18\t\n`)
  const listed = prrd('list', '--porcelain').stdout.split('\n').find((l) => l.split('\t')[1] === 'S4.1')
  assert.equal(r.stdout, `${listed}\n`)
})

test('add --json is refused with exit 2 and a line that names it, file byte-identical', () => {
  put(BASE)
  addRefused(addSilver('json rule', '--json'), /--json applies only to `list`, `show`, or `validate <TRDD>` \(got it on `add`\)/)
  assert.equal(read(), BASE)
})

test('show <new id> --json after add --meta: meta holds the typed entries and the two dates in order, text is the wording alone', () => {
  put(BASE)
  assert.equal(addSilver('new rule', '--meta', 'a:b', '--meta', 'source-draft:D1').status, 0)
  const [record] = jsonOk('show', 'S4.1').records
  assert.equal(record.text, 'new rule')
  assert.deepEqual(Object.keys(record.meta), ['a', 'source-draft', 'created', 'updated'])
  assert.equal(record.meta.a, 'b')
  assert.equal(record.meta['source-draft'], 'D1')
  assert.match(record.meta.created, new RegExp(`^${ISO}$`))
  assert.equal(record.meta.created, record.meta.updated)
})

test('add --meta created: with a well-shaped date that is not on the calendar is refused with exit 2 by the gate, stdout empty, file byte-identical', () => {
  put(BASE)
  addRefused(addSilver('refused rule', '--meta', 'created:2026-02-30T10:00:00+0100'), /"created" names a day that does not exist: "2026-02-30T10:00:00\+0100"/)
  assert.equal(read(), BASE)
})

test('with a clock that moves 1.1 s on every new Date(), add still stamps created and updated equal: the clock is read once', () => {
  // WHY a preload that steps the clock: created and updated have one-second resolution, so two back-to-back reads of a real clock are
  // equal and a second read for `updated` would pass every equality test. Under this preload every `new Date()` with no argument is
  // 1.1 s later than the one before, so a second read gives a different second and the equality fails. Date.now() stays real.
  const preload = path.join(T, 'step-date.cjs')
  fs.writeFileSync(preload, [
    'const RealDate = Date',
    'let calls = 0',
    'class StepDate extends RealDate {',
    '  constructor(...args) { if (args.length === 0) { super(RealDate.now() + calls++ * 1100) } else { super(...args) } }',
    '}',
    'globalThis.Date = StepDate',
  ].join('\n'))
  const env = { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules'), NODE_OPTIONS: `--require ${preload}` }
  // Control: the preload really steps the clock, so a passing run below is not a run with a frozen clock.
  const probe = spawnSync(NODE, ['-e', 'const a = new Date(); const b = new Date(); console.log(b.getTime() - a.getTime())'], { encoding: 'utf8', env })
  assert.equal(probe.status, 0, probe.stdout + probe.stderr)
  assert.ok(Number(probe.stdout) >= 1100, `the preload does not step the clock: ${probe.stdout}`)
  put(BASE)
  const r = spawnSync(NODE, [BIN, '--design-dir', DD, 'add', 'silver', 'stepped rule'], { encoding: 'utf8', env })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const m = NEW_TAIL.exec(lineAt(read(), 'S4.1'))
  assert.ok(m, lineAt(read(), 'S4.1'))
  assert.equal(m[1], m[2])
})

test('add golden with --meta source-draft: refused without --user, lands in the GOLDEN section with its block with --user, prints the porcelain row, and a second run is refused', () => {
  // The converter mod adds a golden rule with the id of its source draft in one write: this is that exact call.
  put(BASE)
  addRefused(prrd('add', 'golden', 'golden from a draft', ...SOURCE), /golden rules come from the USER/)
  assert.equal(read(), BASE)
  const r = prrd('add', 'golden', '--user', 'golden from a draft', ...SOURCE, '--porcelain')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const text = read()
  const line = lineAt(text, 'G4.1')
  assert.match(line, new RegExp(`^- \\*\\*G4\\.1\\*\\* — golden from a draft \\{source-draft:D1, created:(${ISO}), updated:\\1\\}$`))
  // In the GOLDEN section: before the SILVER heading.
  assert.ok(text.indexOf(line) < text.search(/^## .*SILVER/m), 'the golden rule must sit before the SILVER heading')
  const listed = prrd('list', '--porcelain').stdout.split('\n').find((l) => l.split('\t')[1] === 'G4.1')
  assert.equal(r.stdout, `${listed}\n`)
  const [record] = jsonOk('show', 'G4.1').records
  assert.equal(record.tier, 'golden')
  assert.equal(record.text, 'golden from a draft')
  assert.equal(record.meta['source-draft'], 'D1')
  assertLintClean()
  addRefused(prrd('add', 'golden', '--user', 'golden from a draft', ...SOURCE), /rule G4\.1 \(line \d+\) already has this text and source-draft:D1/)
  assert.equal(read(), text)
})

// TRDD-4JWNJQEE increment E: every record of `list --json` and `show <id> --json` carries `lines`, the number of lines of the FILE the rule
// spans: from its declaration line to the last non-blank line before the next rule declaration, a heading or a `---` divider outside a
// code fence, or the end of the file. Blank lines inside the span count. The `lines` of every rule of BASE is asserted by BASE_RECORDS.
const spansOf = () => jsonOk('list').records.map((r) => r.lines)

test('a rule alone on its line spans 1 line, and the record keys are in the order id, tier, number, version, text, meta, line, lines, path', () => {
  put(BASE)
  assert.deepEqual(spansOf(), [1, 1, 1])
  assert.deepEqual(Object.keys(jsonOk('show', 'S2.1').records[0]), ['id', 'tier', 'number', 'version', 'text', 'meta', 'line', 'lines', 'path'])
})

test('two indented continuation lines under a rule make it span 3 lines, and the next rule starts its own span', () => {
  put(prrdOf(G1, '- **S2.1** — silver two\n  continuation one\n  continuation two\n- **S3.1** — silver three'))
  assert.deepEqual(spansOf(), [1, 3, 1])
})

test('continuation lines, a blank line, then the next rule: the blank line before the next rule is not counted', () => {
  put(prrdOf(G1, '- **S2.1** — silver two\n  continuation one\n  continuation two\n\n- **S3.1** — silver three'))
  assert.deepEqual(spansOf(), [1, 3, 1])
})

test('the last rule of a section before a --- divider and before a heading does not count the trailing blank lines, nor the heading or what follows it', () => {
  // WHY column 0 for `## Notes` and the divider: that is where a heading or divider ends a section, so only the span rule decides here.
  put(`${FM}${GOLDEN_H}\n\n${G1}\n  golden continuation\n\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n  silver continuation\n\n\n## Notes\n\nprose after the heading\n`)
  assert.deepEqual(spansOf(), [2, 2])
})

test('the last rule of the file with blank lines at the end of the file does not count them', () => {
  put(prrdOf(G1, '- **S2.1** — silver two\n  continuation one\n\n\n\n').replace(/\n$/, ''))
  assert.deepEqual(spansOf(), [1, 2])
})

test('a code fence inside a rule that holds a ## heading line and a --- line: both count, and the span ends at the next rule', () => {
  // WHY the heading and the divider at column 0 inside the fence: indented, they would not match the heading or divider pattern and the
  // test would pass without a fence rule. The fence is 2 spaces in, which is still a fence (up to 3 spaces of indent).
  put(prrdOf(G1, '- **S2.1** — silver two\n  ```\n## not a heading\n---\n  ```\n- **S3.1** — silver three'))
  assert.deepEqual(spansOf(), [1, 5, 1])
})

test('a blank line inside a span counts: continuation, blank, indented continuation, next rule', () => {
  put(prrdOf(G1, '- **S2.1** — silver two\n  continuation one\n\n  continuation two\n- **S3.1** — silver three'))
  assert.deepEqual(spansOf(), [1, 4, 1])
})

test('show <id> --json gives the same record as list --json for a rule over several lines', () => {
  put(prrdOf(G1, '- **S2.1** — silver two\n  continuation one\n  continuation two\n- **S3.1** — silver three'))
  const shown = jsonOk('show', 'S2.1').records[0]
  assert.equal(shown.lines, 3)
  assert.deepEqual(shown, jsonOk('list').records[1])
})

test('a PRRD that starts with a YAML frontmatter block: line is the line of the FILE, lines counts from it, and the closing --- of the frontmatter ends nothing', () => {
  // WHY the rule right after the closing --- of the frontmatter: `line` is file-relative (the store adds the frontmatter offset) while the
  // record scan runs on the body, so a span computed on the wrong offset passes every test that has no frontmatter. Here it would read the
  // frontmatter lines or the divider instead of the rule.
  put('---\nprrd-version: 0.1\nproject: probe\n---\n- **S1.1** — one\n  two\n  three\n\n- **S2.1** — next\n')
  const records = jsonOk('list').records
  assert.deepEqual(records.map((r) => [r.id, r.line, r.lines]), [['S1.1', 5, 3], ['S2.1', 9, 1]])
})

test('add silver with quotes, backticks, a colon, braces in the middle and a double space, with --meta source-draft:D1: show --json gives the text back unchanged and the same call is refused', () => {
  // NOT about `lines`: the round trip the converter depends on (text in with `add`, the same text out of `show --json`).
  put(BASE)
  const text = 'use `code` with "double" and \'single\' quotes: {not a block} then  two spaces here'
  const r = prrd('add', 'silver', '--meta', 'source-draft:D1', '--', text)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(jsonOk('show', 'S4.1').records[0].text, text, `stored line: ${lineAt(read(), 'S4.1')}`)
  const again = prrd('add', 'silver', '--meta', 'source-draft:D1', '--', text)
  assert.equal(again.status, 2, again.stdout + again.stderr)
  assert.equal(again.stdout, '')
  assert.match(again.stderr, /rule S4\.1 \(line 18\) already has this text and source-draft:D1/)
})

test('a PRRD that starts with a byte order mark: a rule on line 1 and a rule after frontmatter both get their line and lines, and list --json exits 0', () => {
  // WHY: the parser strips the BOM from the body, so without the strip in the JSON printer the declaration on line 1 never equals the raw
  // line and `list --json` exits 2 (the regression of the first build of increment E). The BOM is written as an escape, never as an invisible character.
  const BOM = '\u{FEFF}'
  put(`${BOM}- **S1.1** — one\n  two\n- **S2.1** — next\n`)
  assert.deepEqual(jsonOk('list').records.map((r) => [r.id, r.line, r.lines]), [['S1.1', 1, 2], ['S2.1', 3, 1]])
  put(`${BOM}---\nprrd-version: 0.1\n---\n- **S1.1** — one\n  two\n  three\n- **S2.1** — next\n`)
  assert.deepEqual(jsonOk('list').records.map((r) => [r.id, r.line, r.lines]), [['S1.1', 4, 3], ['S2.1', 7, 1]])
})

test('a PRRD with CRLF line ends: a rule with a blank line inside its span gets the right lines, the next rule starts its own, and text holds no carriage return', () => {
  // WHY: the file is split on \n only, on both sides of the comparison, so the \r stays in both and the line-equality check must still
  // hold, and a blank line inside a multi-line span must still count. NOT covered here: a blank CRLF line BEFORE the next rule (the
  // trim() blank test of the span end); a mutation that drops trim() leaves this test green, and only the CRLF test of increment C2 fails.
  put('# Rules\r\n\r\n- **S1.1** — one\r\n  two\r\n\r\n  three\r\n- **S2.1** — next\r\n')
  const records = jsonOk('list').records
  assert.deepEqual(records.map((r) => [r.id, r.line, r.lines]), [['S1.1', 3, 4], ['S2.1', 7, 1]])
  assert.ok(!records[0].text.includes('\r'), JSON.stringify(records[0].text))
})

// TRDD-4V38JD1B: a created stamp ahead of the clock (typed by hand) made every clock stamp of updated earlier than it, so
// a version raise and a set that stamps were refused.
test('TRDD-4V38JD1B: a rule created later than now still takes set and a version raise, updated gets created, and lint reports the stamp', () => {
  const later = '2099-01-02T03:04:05+0100'
  put(prrdOf(G1, `- **S2.1** — silver two {created:${later}}`))
  setOk('S2.1', 'implemented', 'true')
  assert.equal(lineAt(read(), 'S2.1'), `- **S2.1** — silver two {created:${later}, implemented:true, updated:${later}}`)
  const edit = editS2('S2.1** — silver two', 'S2.2** — silver twice')
  assert.equal(edit.status, 0, edit.stdout + edit.stderr)
  assert.equal(lineAt(read(), 'S2.2'), `- **S2.2** — silver twice {created:${later}, implemented:true, updated:${later}}`)
  const lint = prrd('lint')
  assert.equal(lint.status, 1, lint.stdout + lint.stderr)
  assert.match(lint.stdout, /metadata key "created" is later than now: it is "2099-01-02T03:04:05\+0100"/)
})
