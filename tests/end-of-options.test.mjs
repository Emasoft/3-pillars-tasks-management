// TRDD-5XA4KO31 + EHT TRDD-F5HX8ZS7: `--` ends option parsing and `--opt=value` equals `--opt value`,
// for every verb on every CLI. A value starting with dash still works WITHOUT the marker where the parser
// can tell it is a value (the value slot of a positional), and WITH the marker it is always literal.
// Runs the BUILT CLIs (bin/lib/trddgrep.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs) under a fake HOME.
// No Node 22-26 => FAIL loudly, never skip.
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
const IDS = ['AAAA1111', 'BBBB2222', 'CCCC3333']
let T, DD

// Line 3 is the title; a `## Notes` section for `append`. `priority` is a free-text field that accepts `-x`.
function card(id) {
  return [
    '---', `trdd-id: ${id}`, 'title: positional probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
    '## Done when', '- [ ] one', '- [ ] two', '', '## Notes', 'first', '',
  ].join('\n')
}
const fileOf = (id) => path.join(DD, 'tasks', `TRDD-20261023_130000+0200-${id}-probe.md`)
const read = (id) => fs.readFileSync(fileOf(id), 'utf8')
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, '--no-index', ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const ok = (r, label) => assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`)

// PRRD + spec fixtures so prrdgrep/specgrep `show`/`edit` hit a REAL record, not a not-found 1.
const PILLARS = {
  // TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the fixture carries both; G2.1 is on line 9.
  prrdgrep: { rel: 'requirements/PRRD.md', id: 'G2.1', body: '---\nprrd-version: 1.0\nupdated: 2026-11-04T10:00:00+0100\n---\n# PRRD\n\n## Silver\n\n- **G2.1** — second rule\n' },
  specgrep: { rel: 'specs/s.md', id: 'AB-CD-01', body: '# Spec\n\n`AB-CD-01` **one** — first clause\n' },
}
function pillarCli(tool, args) {
  for (const p of Object.values(PILLARS)) {
    fs.mkdirSync(path.dirname(path.join(DD, p.rel)), { recursive: true })
    if (!fs.existsSync(path.join(DD, p.rel))) fs.writeFileSync(path.join(DD, p.rel), p.body)
  }
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'end-of-options-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const id of IDS) fs.writeFileSync(fileOf(id), card(id))
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// Case 1: `--design-dir=<d> show X` — the `=` form works for a value flag, on all three CLIs.
test('--design-dir=<d> equals --design-dir <d> for every CLI (TRDD-5XA4KO31 case 1)', () => {
  // trddgrep: the `=` form on the global --design-dir reaches the same corpus as the space form.
  const eq = spawnSync(NODE, [DIST, `--design-dir=${DD}`, '--no-index', 'show', 'AAAA1111'], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const eqStrip = { ...eq, stdout: eq.stdout.replace(/\x1b\[[0-9;]*m/g, ''), stderr: eq.stderr.replace(/\x1b\[[0-9;]*m/g, '') }
  ok(eqStrip, '--design-dir= show AAAA1111')
  assert.ok(eqStrip.stdout.includes('AAAA1111'), `--design-dir= did not find the card: ${eqStrip.stdout}`)
  // The two spellings are ONE flag: `--design-dir <d> --design-dir=<d>` is "given twice", exit 2.
  const twice = spawnSync(NODE, [DIST, '--design-dir', DD, `--design-dir=${DD}`, '--no-index', 'show', 'AAAA1111'], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.equal(twice.status, 2, `--design-dir twice should exit 2: ${twice.stdout}${twice.stderr}`)
  assert.ok(twice.stderr.includes('--design-dir given twice'), twice.stderr)
  // prrdgrep/specgrep: the `=` form on --design-dir reaches the same record. Called directly (not through
  // pillarCli, which already passes --design-dir in the space form — that would be "given twice").
  for (const [tool, { id }] of Object.entries(PILLARS)) {
    for (const p of Object.values(PILLARS)) {
      fs.mkdirSync(path.dirname(path.join(DD, p.rel)), { recursive: true })
      if (!fs.existsSync(path.join(DD, p.rel))) fs.writeFileSync(path.join(DD, p.rel), p.body)
    }
    const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), `--design-dir=${DD}`, 'show', id], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
    // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
    const rStrip = { ...r, stdout: r.stdout.replace(/\x1b\[[0-9;]*m/g, ''), stderr: r.stderr.replace(/\x1b\[[0-9;]*m/g, '') }
    assert.equal(rStrip.status, 0, `${tool} --design-dir= show ${id}: ${rStrip.stdout}${rStrip.stderr}`)
    assert.ok(rStrip.stdout.includes(id), `${tool} --design-dir= did not find the record: ${rStrip.stdout}`)
  }
})

// Case 2: `show -- X` — the marker makes X a positional even if it looks like a flag.
test('-- ends options: a token after it is a positional, never a flag (TRDD-5XA4KO31 case 2)', () => {
  // `show -- --foo` looks up a card called "--foo" (exit 1, not-found), it does NOT refuse --foo as an unknown option.
  const marker = cli(['show', '--', '--foo'])
  assert.equal(marker.status, 1, `show -- --foo should be not-found 1: ${marker.stdout}${marker.stderr}`)
  assert.ok(marker.stdout.includes("no TRDD with id '--foo'"), `show -- --foo did not look up --foo as an id: ${marker.stdout}`)
  assert.ok(!marker.stderr.includes('unknown option'), `show -- --foo refused --foo as unknown: ${marker.stderr}`)
  // Control: WITHOUT the marker, `show --foo` IS refused as an unknown option (exit 2).
  const noMarker = cli(['show', '--foo'])
  assert.equal(noMarker.status, 2, `show --foo should exit 2: ${noMarker.stdout}${noMarker.stderr}`)
  assert.ok(noMarker.stderr.includes('unknown option --foo'), `show --foo did not refuse --foo: ${noMarker.stderr}`)
  // The marker still lets the arity check run: `show -- AAAA1111 BBBB` is an extra positional, exit 2.
  const extra = cli(['show', '--', 'AAAA1111', 'BBBB'])
  assert.equal(extra.status, 2, `show -- AAAA1111 BBBB should exit 2: ${extra.stdout}${extra.stderr}`)
  assert.ok(extra.stderr.includes('unrecognised argument(s) on `show`: BBBB'), `show -- AAAA1111 BBBB: ${extra.stderr}`)
  // A valid id after the marker is found: `show -- AAAA1111` exits 0 and prints the card.
  const found = cli(['show', '--', 'AAAA1111'])
  ok(found, 'show -- AAAA1111')
  assert.ok(found.stdout.includes('AAAA1111'), `show -- AAAA1111 did not find the card: ${found.stdout}`)
})

// Case 3: `append <id> Notes -- "- x"` — a value starting with `-` after the marker is literal.
test('append: a dash value after -- is literal (TRDD-5XA4KO31 case 3)', () => {
  const r = cli(['append', 'AAAA1111', 'Notes', '--', '- x'])
  ok(r, 'append -- "- x"')
  assert.ok(read('AAAA1111').includes('- x'), `the literal "- x" was not appended: ${read('AAAA1111')}`)
  // Discriminator: WITHOUT the marker, `--no-bump` in the value slot is consumed as the switch, not written.
  // (A bare `- x` without the marker still works because parseVerbArgs reads it as a positional — see case 6.)
  const before = read('BBBB2222')
  const noMarker = cli(['append', 'BBBB2222', 'Notes', '--no-bump'])
  assert.equal(noMarker.status, 2, `append Notes --no-bump without marker should exit 2: ${noMarker.stdout}${noMarker.stderr}`)
  assert.ok(noMarker.stderr.includes('`append` is missing <line>'), `append Notes --no-bump: ${noMarker.stderr}`)
  assert.equal(read('BBBB2222'), before, 'append Notes --no-bump wrote')
  // WITH the marker, `--no-bump` is a literal line.
  const marker = cli(['append', 'CCCC3333', 'Notes', '--', '--no-bump'])
  ok(marker, 'append -- "--no-bump"')
  assert.ok(read('CCCC3333').includes('--no-bump'), `the literal "--no-bump" was not appended: ${read('CCCC3333')}`)
})

// Case 4: `set <id> updated -- "-x"` — a value starting with dash after the marker is literal.
// `updated` is an ISO-validated field, so `-x` is refused by the content gate (not the parser) — the marker
// gets it INTO the value slot, and the gate names `-x`, proving the parser did not drop or reparse it.
// `priority` is a free-text field that accepts `-x`, so it is the positive control.
test('set: a dash value after -- reaches the value slot (TRDD-5XA4KO31 case 4)', () => {
  // `set <id> priority -- "-x"`: priority is free-text, so `-x` is written literally.
  const r = cli(['set', 'AAAA1111', 'priority', '--', '-x'])
  ok(r, 'set priority -- "-x"')
  assert.match(read('AAAA1111'), /^priority: -x$/m, `the literal "-x" was not written to priority: ${read('AAAA1111')}`)
  // `set <id> updated -- "-x"`: updated is ISO-validated, so `-x` is refused by the CONTENT gate — but the
  // parser delivered it as the value (the error names `-x`, not "missing value" or "unknown option").
  const before = read('BBBB2222')
  const iso = cli(['set', 'BBBB2222', 'updated', '--no-bump', '--', '-x'])
  assert.equal(iso.status, 2, `set updated -- "-x" should exit 2: ${iso.stdout}${iso.stderr}`)
  assert.ok(iso.stderr.includes('is not ISO 8601'), `set updated -- "-x" did not name -x as the value: ${iso.stderr}`)
  assert.ok(!iso.stderr.includes('missing <value>'), `set updated -- "-x" was treated as missing a value: ${iso.stderr}`)
  assert.equal(read('BBBB2222'), before, 'set updated -- "-x" wrote')
})

// Case 5: the error text for an unknown `--x=y` — an unknown flag in `=` form is refused, not silently dropped.
test('an unknown --x=y is refused naming the whole token, never dropped (TRDD-5XA4KO31 case 5)', () => {
  // trddgrep non-strict path (search): `--zzz=1` as the first token is an unknown option, exit 2.
  const r = cli(['--zzz=1'])
  assert.equal(r.status, 2, `--zzz=1 should exit 2: ${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('unknown option --zzz=1'), `--zzz=1 did not name the whole token: ${r.stderr}`)
  // trddgrep non-strict path after a verb: `show AAAA1111 --zzz=1`.
  const after = cli(['show', 'AAAA1111', '--zzz=1'])
  assert.equal(after.status, 2, `show AAAA1111 --zzz=1 should exit 2: ${after.stdout}${after.stderr}`)
  assert.ok(after.stderr.includes('unknown option --zzz=1'), `show --zzz=1: ${after.stderr}`)
  // trddgrep strict verb: `set AAAA1111 priority val --zzz=1` — the unknown `=` token is an extra positional.
  const strict = cli(['set', 'AAAA1111', 'priority', 'val', '--zzz=1'])
  assert.equal(strict.status, 2, `set ... --zzz=1 should exit 2: ${strict.stdout}${strict.stderr}`)
  assert.ok(strict.stderr.includes('--zzz=1'), `set --zzz=1 did not name the token: ${strict.stderr}`)
  // A VALUELESS flag with `=` is refused (not honoured as the switch): `--porcelain=1`.
  const val = cli(['--porcelain=1'])
  assert.equal(val.status, 2, `--porcelain=1 should exit 2: ${val.stdout}${val.stderr}`)
  assert.ok(val.stderr.includes('unknown option --porcelain=1'), `--porcelain=1: ${val.stderr}`)
  // prrdgrep/specgrep: the shared core refuses `--zzz=1` the same way.
  for (const tool of Object.keys(PILLARS)) {
    const p = pillarCli(tool, ['--zzz=1'])
    assert.equal(p.status, 2, `${tool} --zzz=1 should exit 2: ${p.stdout}${p.stderr}`)
    assert.ok(p.stderr.includes(`unknown option --zzz=1`), `${tool} --zzz=1: ${p.stderr}`)
  }
})

// EHT TRDD-F5HX8ZS7: a value starting with dash works WITHOUT the marker where the parser can tell it is a value.
test('a dash value works WITHOUT -- in a value slot (EHT TRDD-F5HX8ZS7)', () => {
  // `set <id> priority "-x"`: `-x` is the value slot of `priority`, so parseVerbArgs reads it as the value.
  const r = cli(['set', 'AAAA1111', 'priority', '-x'])
  ok(r, 'set priority "-x" without marker')
  assert.match(read('AAAA1111'), /^priority: -x$/m, `the literal "-x" was not written without the marker: ${read('AAAA1111')}`)
  // `append <id> Notes "- x"`: `- x` is the line slot, read as the value.
  const ap = cli(['append', 'BBBB2222', 'Notes', '- x'])
  ok(ap, 'append Notes "- x" without marker')
  assert.ok(read('BBBB2222').includes('- x'), `the literal "- x" was not appended without the marker: ${read('BBBB2222')}`)
  // The two spellings agree: with and without the marker write the same value.
  assert.equal(read('AAAA1111').match(/^priority: (.*)$/m)?.[1], '-x', 'priority value mismatch')
  // A dash value that is a KNOWN switch is consumed as the switch without the marker (the discriminator):
  // `append <id> Notes "--no-bump"` is missing the line, exit 2 — the marker is what makes it literal (case 3).
  const before = read('CCCC3333')
  const sw = cli(['append', 'CCCC3333', 'Notes', '--no-bump'])
  assert.equal(sw.status, 2, `append Notes --no-bump without marker should exit 2: ${sw.stdout}${sw.stderr}`)
  assert.equal(read('CCCC3333'), before, 'append Notes --no-bump without marker wrote')
})

// `--opt=value` on the edit triple and on `new` valued flags — the `=` form is `--opt value` for every valued flag.
test('--opt=value equals --opt value for valued flags on edit and new (TRDD-5XA4KO31)', () => {
  // edit: the three value fields take the `=` form.
  const r = cli(['edit', 'AAAA1111', '--at-line=3', '--expect=title: positional probe', '--replace=title: eq-form probe'])
  ok(r, 'edit --at-line=3 --expect=... --replace=...')
  assert.equal(read('AAAA1111').split('\n')[2], 'title: eq-form probe', 'edit = form did not write the title')
  // new: --title=, --task-type=, --author=.
  const n = cli(['new', '--title=eq probe', '--task-type=feature', '--author=user'])
  ok(n, 'new --title=... --task-type=... --author=...')
  assert.match(n.stdout, /column=backburner/, `new = form did not create the card: ${n.stdout}`)
  // prrdgrep edit: the `=` form on the shared core's edit triple.
  const p = pillarCli('prrdgrep', ['--user', 'edit', 'G2.1', '--at-line=9', '--expect=- **G2.1** — second rule', '--replace=- **G2.2** — eq-form rule'])
  assert.equal(p.status, 0, `prrdgrep edit = form: ${p.stdout}${p.stderr}`)
  assert.ok(fs.readFileSync(path.join(DD, PILLARS.prrdgrep.rel), 'utf8').includes('G2.2'), 'prrdgrep edit = form did not write')
  // specgrep edit: the `=` form.
  const s = pillarCli('specgrep', ['edit', 'AB-CD-01', '--at-line=3', '--expect=`AB-CD-01` **one** — first clause', '--replace=`AB-CD-01` **one** — eq-form clause'])
  assert.equal(s.status, 0, `specgrep edit = form: ${s.stdout}${s.stderr}`)
  assert.ok(fs.readFileSync(path.join(DD, PILLARS.specgrep.rel), 'utf8').includes('eq-form clause'), 'specgrep edit = form did not write')
})

// TRDD-Q1EBDT3A / GitHub #19: the card title is the single H1, so a body opening with its own
// top-level heading would make a SECOND H1 (markdownlint MD025) — `new` refuses it, exit 2.
test('new refuses a body whose first non-blank line is a top-level H1 (TRDD-Q1EBDT3A)', () => {
  const r = cli(['new', '--title=h1 probe', '--task-type=feature', '--author=user', '--body=# second H1'])
  assert.equal(r.status, 2, `new --body='# second H1' should exit 2: ${r.stdout}${r.stderr}`)
  assert.match(r.stderr, /single H1|MD025|top-level/, `the refusal must name the H1 rule: ${r.stderr}`)
})

// A repeat through either form is "given twice" — the two spellings are ONE flag.
test('--opt value --opt=value is given twice, exit 2 (TRDD-5XA4KO31)', () => {
  const r = cli(['--limit', '5', '--limit=6', 'show', 'AAAA1111'])
  assert.equal(r.status, 2, `--limit twice should exit 2: ${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('--limit given twice'), `--limit twice: ${r.stderr}`)
  // An EMPTY `=` value is a missing value, never the empty string that uncaps --limit.
  const empty = cli(['--limit=', 'show', 'AAAA1111'])
  assert.equal(empty.status, 2, `--limit= should exit 2: ${empty.stdout}${empty.stderr}`)
  assert.ok(empty.stderr.includes('--limit needs a value'), `--limit=: ${empty.stderr}`)
})

// The marker is never consumed as a flag's value.
test('-- is never consumed as a value: --limit -- is a missing value (TRDD-5XA4KO31)', () => {
  const r = cli(['--limit', '--', 'show', 'AAAA1111'])
  assert.equal(r.status, 2, `--limit -- should exit 2: ${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('--limit needs a value'), `--limit --: ${r.stderr}`)
})
