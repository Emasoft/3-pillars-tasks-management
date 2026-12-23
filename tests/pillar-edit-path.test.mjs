// TRDD-1GHIKENX: `edit --path <document>` writes a document that holds no indexed record (a spec whose clauses are
// bold, a PRRD prose line), through the same document lock, staleness guard, pre-write gate and PRRD stamps as `edit <id>`.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs) under a fake HOME and a scratch corpus.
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
const BIN = { prrdgrep: path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'bin', 'lib', 'specgrep.mjs') }
let T, DD

const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
const FM_UPD = '2020-01-01T00:00:00+0100'
const FM = `---\nprrd-version: 0.1\nupdated: ${FM_UPD}\nproject: probe\n---\n\n# Project Requirements & Rules\n\n`
// A spec whose clause lines are BOLD: specgrep indexes no record for any of them.
const SPEC = '# Guarantor contract (fixture)\n\n**3P-GC-01** — the guarantor holds the bond.\n**3P-GC-02** — the guarantor reports monthly.\n'
const PRRD_EMPTY = `${FM}${GOLDEN_H}\n\nGolden rules are the user's.\n\n---\n\n${SILVER_H}\n\nSilver rules are revisable.\n`
const PRRD_RULES = `${FM}${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`

function run(tool, args) {
  return spawnSync(NODE, [BIN[tool], '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
}
const SPEC_FILE = () => path.join(DD, 'specs', 'guarantor.md')
const PRRD_FILE = () => path.join(DD, 'requirements', 'PRRD.md')
const read = (file) => fs.readFileSync(file, 'utf8')
const put = (file, body) => fs.writeFileSync(file, body)
const lineNo = (text, line) => text.split('\n').indexOf(line) + 1

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'pillar-edit-path-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('specgrep edit --path rewrites a bold clause line that specgrep indexes no record for, exact bytes after', () => {
  put(SPEC_FILE(), SPEC)
  const probe = run('specgrep', ['show', '3P-GC-01'])
  assert.equal(probe.status, 1, 'precondition: the bold clause must be unindexed (show exits 1)')
  const r = run('specgrep', ['edit', '--path', SPEC_FILE(), '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
})

test('specgrep edit --path with a stale --expect exits 2 STALE and leaves the document byte-identical', () => {
  put(SPEC_FILE(), SPEC)
  const r = run('specgrep', ['edit', '--path', SPEC_FILE(), '--at-line', '3', '--expect', '**3P-GC-01** — NO SUCH TEXT', '--replace', 'x'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /^STALE specgrep:/)
  assert.equal(read(SPEC_FILE()), SPEC)
})

test('specgrep edit --path refuses a file outside the corpus, a PRRD (the other kind) and a missing file, exit 2, nothing written', () => {
  const outside = path.join(T, 'outside.md')
  put(outside, SPEC)
  const a = run('specgrep', ['edit', '--path', outside, '--at-line', '3', '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', 'x'])
  assert.equal(a.status, 2, a.stdout + a.stderr)
  assert.match(a.stderr, /is not a spec document under/)
  assert.equal(read(outside), SPEC)
  put(PRRD_FILE(), PRRD_EMPTY)
  const b = run('specgrep', ['edit', '--path', PRRD_FILE(), '--at-line', String(lineNo(PRRD_EMPTY, "Golden rules are the user's.")),
    '--expect', "Golden rules are the user's.", '--replace', 'x'])
  assert.equal(b.status, 2, b.stdout + b.stderr)
  assert.match(b.stderr, /is not a spec document under/)
  assert.equal(read(PRRD_FILE()), PRRD_EMPTY)
  const c = run('specgrep', ['edit', '--path', path.join(DD, 'specs', 'missing.md'), '--at-line', '3', '--expect', 'x', '--replace', 'y'])
  assert.equal(c.status, 2, c.stdout + c.stderr)
  assert.match(c.stderr, /does not exist/)
})

test('specgrep edit --path without --at-line exits 2 naming --at-line, document byte-identical', () => {
  put(SPEC_FILE(), SPEC)
  const r = run('specgrep', ['edit', '--path', SPEC_FILE(), '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', 'x'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /edit #1 needs --at-line/)
  assert.equal(read(SPEC_FILE()), SPEC)
})

test('specgrep edit with both an id and --path exits 2 naming the conflict, document byte-identical', () => {
  put(SPEC_FILE(), SPEC)
  const r = run('specgrep', ['edit', '3P-GC-01', '--path', SPEC_FILE(), '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', 'x'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /takes an id or --path, not both/)
  assert.equal(read(SPEC_FILE()), SPEC)
})

test('specgrep edit with neither an id nor --path exits 2 and names both forms', () => {
  const r = run('specgrep', ['edit', '--at-line', '3', '--expect', 'x', '--replace', 'y'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /edit needs an id or --path/)
})

test('prrdgrep edit --path writes a PRRD frontmatter line (highest-rule-number) and a prose line no rule id can address, stamping prrd-version and updated as edit <id> does', () => {
  // A GOLDEN rule is present, so every write of this file moves prrd-version to 1.0 (prrdFileStampEdits): the id edit and the path edits are compared like for like.
  const PRRD_NUM = `---\nprrd-version: 0.1\nhighest-rule-number: 2\nupdated: ${FM_UPD}\nproject: probe\n---\n\n# Project Requirements & Rules\n\n${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\nSilver rules are revisable.\n\n- **S2.1** — silver two\n`
  const stamps = (text) => ({ version: /^prrd-version: .*$/m.exec(text)[0], updated: /^updated: .*$/m.exec(text)[0] })
  put(PRRD_FILE(), PRRD_NUM)
  const viaId = run('prrdgrep', ['edit', 'S2.1', '--expect', '- **S2.1** — silver two', '--replace', '- **S2.2** — silver two'])
  assert.equal(viaId.status, 0, viaId.stdout + viaId.stderr)
  const reference = stamps(read(PRRD_FILE()))
  assert.notEqual(reference.version, 'prrd-version: 0.1', 'edit <id> did not raise prrd-version')
  for (const [label, expect, replace] of [
    ['frontmatter highest-rule-number raised by one', 'highest-rule-number: 2', 'highest-rule-number: 3'],
    ['prose line under the SILVER heading', 'Silver rules are revisable.', 'Silver rules are revisable by the agent.'],
  ]) {
    put(PRRD_FILE(), PRRD_NUM)
    const r = run('prrdgrep', ['edit', '--path', PRRD_FILE(), '--at-line', String(lineNo(PRRD_NUM, expect)), '--expect', expect, '--replace', replace])
    assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`)
    const after = read(PRRD_FILE())
    assert.deepEqual(stamps(after).version, reference.version, `${label}: prrd-version differs from edit <id>`)
    assert.match(stamps(after).updated, /^updated: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/, `${label}: updated: not stamped`)
    assert.notEqual(stamps(after).updated, `updated: ${FM_UPD}`, `${label}: the file-level updated: was not stamped`)
    const restored = after.replace(/^prrd-version: .*$/m, 'prrd-version: 0.1').replace(/^updated: .*$/m, `updated: ${FM_UPD}`)
    assert.equal(restored, PRRD_NUM.replace(expect, replace), label)
  }
})

test('prrdgrep edit --path on a GOLDEN rule line is refused without --user and accepted with --user', () => {
  put(PRRD_FILE(), PRRD_RULES)
  const args = ['edit', '--path', PRRD_FILE(), '--at-line', String(lineNo(PRRD_RULES, '- **G1.1** — golden one')),
    '--expect', '- **G1.1** — golden one', '--replace', '- **G1.2** — golden one']
  const refused = run('prrdgrep', args)
  assert.equal(refused.status, 2, refused.stdout + refused.stderr)
  assert.match(refused.stderr, /--user/)
  assert.equal(read(PRRD_FILE()), PRRD_RULES)
  const ok = run('prrdgrep', [...args, '--user'])
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  assert.match(read(PRRD_FILE()), /^- \*\*G1\.2\*\* — golden one$/m)
})

test("specgrep show --path refuses a record ID and prints nothing", () => {
  put(SPEC_FILE(), SPEC)
  const r = run("specgrep", ["show", "3P-GC-01", "--path", SPEC_FILE()])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /unrecognised argument.*3P-GC-01/)
  assert.equal(r.stdout, "")
  assert.equal(read(SPEC_FILE()), SPEC)
})

test("specgrep help names both path forms", () => {
  const r = run("specgrep", ["help"])
  assert.equal(r.status, 0, r.stderr)
  // TRDD-L75NW63W: every command line names the launcher that is running, not the bare name.
  assert.ok(r.stdout.includes(BIN.specgrep + " edit --path <document> --at-line N --expect X --replace Y"), r.stdout)
  assert.ok(r.stdout.includes(BIN.specgrep + " show --path <file>"), r.stdout)
})

test("specgrep show --path numbers original unindexed lines", () => {
  const text = "﻿---\r\ntitle: Plain spec\r\n---\r\n\r\nfirst\tline\r\nlast"
  put(SPEC_FILE(), text)
  put(path.join(path.dirname(SPEC_FILE()), "sibling.md"), "---js\nnot target\n")
  const r = run("specgrep", ["show", "--path", SPEC_FILE()])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, "1\t﻿---\n2\ttitle: Plain spec\n3\t---\n4\t\n5\tfirst\tline\n6\tlast\n")
  assert.equal(read(SPEC_FILE()), text)
})

test("specgrep show --path refuses an outside document and a symlink", () => {
  const outside = path.join(T, "outside.md")
  const alias = path.join(path.dirname(SPEC_FILE()), "alias.md")
  put(SPEC_FILE(), SPEC)
  put(outside, "# Outside spec\n")
  fs.symlinkSync(SPEC_FILE(), alias)
  for (const [file, diagnostic] of [[outside, /selected corpus/], [alias, /regular, unlinked spec/]]) {
    const r = run("specgrep", ["show", "--path", file])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, "")
    assert.match(r.stderr, diagnostic)
  }
  assert.equal(read(SPEC_FILE()), SPEC)
  assert.equal(read(outside), "# Outside spec\n")
  assert.ok(fs.lstatSync(alias).isSymbolicLink())
})

test("prrdgrep show --path numbers the whole PRRD, prose included", () => {
  const text = `${FM}Intro prose stays in the listing.\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`
  put(PRRD_FILE(), text)
  const r = run("prrdgrep", ["show", "--path", PRRD_FILE()])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const expected = ["---", "prrd-version: 0.1", `updated: ${FM_UPD}`, "project: probe", "---", "", "# Project Requirements & Rules", "", "Intro prose stays in the listing.", "", SILVER_H, "", "- **S2.1** — silver two"]
  assert.equal(r.stdout, expected.map((line, i) => `${i + 1}\t${line}\n`).join(""))
  assert.equal(read(PRRD_FILE()), text)
})

test("prrdgrep show --path refuses --json and prints nothing", () => {
  put(PRRD_FILE(), PRRD_RULES)
  const r = run("prrdgrep", ["show", "--path", PRRD_FILE(), "--json"])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, "")
  assert.match(r.stderr, /show --path accepts --design-dir and --path only/)
  assert.equal(read(PRRD_FILE()), PRRD_RULES)
})

test("prrdgrep help names show --path", () => {
  put(PRRD_FILE(), PRRD_RULES)
  const r = run("prrdgrep", ["help"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /show --path <file>/)
})

test("prrdgrep show --path refuses a document that is not a PRRD and prints nothing", () => {
  const notes = path.join(path.dirname(PRRD_FILE()), "notes.md")
  put(PRRD_FILE(), PRRD_RULES)
  put(notes, "# Notes\n")
  const r = run("prrdgrep", ["show", "--path", notes])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.equal(r.stdout, "")
  assert.match(r.stderr, /not a PRRD document/)
})

test('specgrep edit --path refuses a language-fenced document, exit 2, bytes unchanged', () => {
  const FENCED = `---js\n${SPEC}`
  put(SPEC_FILE(), FENCED)
  const r = run('specgrep', ['edit', '--path', SPEC_FILE(), '--at-line', '4', '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', 'x'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /fence|language/i)
  assert.equal(read(SPEC_FILE()), FENCED)
})

test('specgrep edit --path on a dangling symlink exits 2 "does not exist" and creates nothing at its target', () => {
  const target = path.join(T, 'nowhere.md')
  const link = path.join(DD, 'specs', 'dangling.md')
  fs.symlinkSync(target, link)
  const r = run('specgrep', ['edit', '--path', link, '--at-line', '3', '--expect', 'x', '--replace', 'y'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /does not exist/)
  assert.equal(fs.existsSync(target), false)
})

test('specgrep edit --path=<document> (inline form) writes the same bytes as --path <document>', () => {
  put(SPEC_FILE(), SPEC)
  const r = run('specgrep', ['edit', `--path=${SPEC_FILE()}`, '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
})

test('specgrep edit --path with no value, or the end marker as its value, exits 2 "needs a value", nothing written', () => {
  put(SPEC_FILE(), SPEC)
  const atEnd = run('specgrep', ['edit', '--at-line', '3', '--expect', 'x', '--replace', 'y', '--path'])
  assert.equal(atEnd.status, 2, atEnd.stdout + atEnd.stderr)
  assert.match(atEnd.stderr, /--path needs a value/)
  const marker = run('specgrep', ['edit', '--path', '--', '--at-line', '3', '--expect', 'x', '--replace', 'y'])
  assert.equal(marker.status, 2, marker.stdout + marker.stderr)
  assert.match(marker.stderr, /--path needs a value/)
  assert.equal(read(SPEC_FILE()), SPEC)
})

test('specgrep edit --path through a symlinked file or a symlinked folder names the listed document: exit 0, the real file edited, the links untouched', () => {
  put(SPEC_FILE(), SPEC)
  const aliasDir = path.join(T, 'alias')
  fs.mkdirSync(aliasDir)
  const fileLink = path.join(aliasDir, 'guarantor-link.md')
  fs.symlinkSync(SPEC_FILE(), fileLink)
  const viaFile = run('specgrep', ['edit', '--path', fileLink, '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(viaFile.status, 0, viaFile.stdout + viaFile.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
  assert.ok(fs.lstatSync(fileLink).isSymbolicLink(), 'the file link was replaced')
  const folderLink = path.join(T, 'specs-alias')
  fs.symlinkSync(path.join(DD, 'specs'), folderLink)
  const viaFolder = run('specgrep', ['edit', '--path', path.join(folderLink, 'guarantor.md'), '--at-line', '4',
    '--expect', '**3P-GC-02** — the guarantor reports monthly.', '--replace', '**3P-GC-02** — the guarantor reports quarterly.'])
  assert.equal(viaFolder.status, 0, viaFolder.stdout + viaFolder.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.').replace('reports monthly.', 'reports quarterly.'))
  assert.ok(fs.lstatSync(folderLink).isSymbolicLink(), 'the folder link was replaced')
})

test('specgrep edit --path refuses a listed file symlink to a document outside the corpus without changing either', () => {
  const outside = path.join(T, 'outside.md')
  put(outside, SPEC)
  const link = path.join(DD, 'specs', 'outside-link.md')
  fs.symlinkSync(outside, link)
  const r = run('specgrep', ['edit', '--path', link, '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.ok(r.stderr.includes(link), r.stderr)
  assert.ok(r.stderr.includes(fs.realpathSync(outside)), r.stderr)
  assert.ok(fs.lstatSync(link).isSymbolicLink(), 'the file link was replaced')
  assert.equal(fs.readlinkSync(link), outside)
  assert.deepEqual(fs.readFileSync(outside), Buffer.from(SPEC))
})

test('specgrep edit --path through an earlier-sorting relative file alias edits the listed regular document and preserves the alias', () => {
  put(SPEC_FILE(), SPEC)
  const link = path.join(DD, 'specs', 'aaa-link.md')
  const destination = path.basename(SPEC_FILE())
  fs.symlinkSync(destination, link)
  const r = run('specgrep', ['edit', '--path', path.relative(process.cwd(), link), '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(fs.lstatSync(link).isSymbolicLink(), 'the file link was replaced')
  assert.equal(fs.readlinkSync(link), destination)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
})

test('specgrep walk passes over a dangling symlink beside a valid document: --path to the valid document exits 0 and edits it', () => {
  put(SPEC_FILE(), SPEC)
  fs.symlinkSync(path.join(T, 'nowhere.md'), path.join(DD, 'specs', 'dangling.md'))
  const r = run('specgrep', ['edit', '--path', SPEC_FILE(), '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
})

// A walked document that vanishes between the corpus walk and its realpath read cannot be reproduced without a hook: nothing on disk
// forces the race. So these two tests load a preload file (NODE_OPTIONS --require) whose realpathSync throws ENOENT for ONE path, named
// by STUB_VICTIM, and nothing else. The stub is the only fake in this file; it replaces the race, not the write path.
const ENOENT_STUB = `const fs = require('fs')
const realSync = fs.realpathSync
fs.realpathSync = function (p, ...rest) {
  if (String(p).endsWith(process.env.STUB_VICTIM)) {
    const e = new Error(\`ENOENT: no such file or directory, realpath '\${p}'\`)
    e.code = 'ENOENT'
    throw e
  }
  return realSync.call(this, p, ...rest)
}
`
function runWithVanished(victim, args) {
  const stub = path.join(T, 'enoent-stub.cjs')
  fs.writeFileSync(stub, ENOENT_STUB)
  return spawnSync(NODE, [BIN.specgrep, '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules'), NODE_OPTIONS: `--require ${stub}`, STUB_VICTIM: victim },
  })
}

test('specgrep edit --path succeeds when a sibling listed before the target vanishes mid-walk: exit 0, the target edited', () => {
  put(SPEC_FILE(), SPEC)
  fs.writeFileSync(path.join(DD, 'specs', 'aaa.md'), '# a\n\n**3P-GC-09** — a.\n')
  const r = runWithVanished('aaa.md', ['edit', '--path', SPEC_FILE(), '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', '**3P-GC-01** — the guarantor holds the bond in escrow.'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(read(SPEC_FILE()), SPEC.replace('holds the bond.', 'holds the bond in escrow.'))
})

test('specgrep edit --path refuses when the named document itself vanishes mid-walk: exit 2 "is not a spec document", file unchanged', () => {
  put(SPEC_FILE(), SPEC)
  const alias = path.join(T, 'alias', 'guarantor-alias.md')
  fs.mkdirSync(path.dirname(alias))
  fs.symlinkSync(SPEC_FILE(), alias)
  const r = runWithVanished('guarantor.md', ['edit', '--path', alias, '--at-line', '3',
    '--expect', '**3P-GC-01** — the guarantor holds the bond.', '--replace', 'x'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /is not a spec document under/)
  assert.equal(read(SPEC_FILE()), SPEC)
})
