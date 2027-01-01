// TRDD-A7S8L4AD (Emasoft/3-pillars-tasks-management#30): `trddgrep lint <id>` lints one card and exits on that card's
// findings alone. Runs the BUILT CLI (bin/lib/trddgrep.mjs) over a scratch corpus minted with `new`, under a fake HOME.
// No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T, DD

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** Mint a card with `new`; a freshly minted card lints clean. */
function mint(title) {
  const r = cli(['new', '--title', title, '--task-type', 'feature', '--author', 'user'])
  assert.equal(r.status, 0, `new ${title}: ${r.stdout}${r.stderr}`)
  return /created (\w{8})/.exec(r.stdout)[1]
}
const fileOf = (id) => {
  const dir = path.join(DD, 'tasks')
  return path.join(dir, fs.readdirSync(dir).find((n) => n.includes(`-${id}-`)))
}
/** Rewrite one frontmatter line of a minted card (the CLI refuses to `set` a column or drop a field). */
function rewrite(id, from, to) {
  const f = fileOf(id)
  const text = fs.readFileSync(f, 'utf8')
  assert.ok(text.includes(from), `${id}: no ${from}`)
  fs.writeFileSync(f, text.replace(from, to))
}
const breakColumn = (id) => rewrite(id, 'column: backburner', 'column: nonsense')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-card-id-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
})

test('lint <id> of a clean card exits 0 even while another card has a finding, and prints nothing of the other card', () => {
  const clean = mint('clean card')
  const bad = mint('bad card')
  breakColumn(bad)
  const r = cli(['lint', clean])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('card is clean'), r.stdout)
  assert.ok(!r.stdout.includes(bad), r.stdout)
  assert.equal(cli(['lint', clean, '--strict']).status, 0)
})

test('lint <id> of a card with a finding exits 1 and its output names only that card (case-insensitive id)', () => {
  const clean = mint('clean card')
  const bad = mint('bad card')
  breakColumn(bad)
  for (const spelling of [bad, bad.toLowerCase()]) {
    const r = cli(['lint', spelling])
    assert.equal(r.status, 1, `${spelling}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stdout.includes(bad) && r.stdout.includes('COLUMN-UNKNOWN'), r.stdout)
    assert.ok(!r.stdout.includes(clean), r.stdout)
    assert.match(r.stdout, /1 scanned/)
  }
})

test('TRDD-96XGCWCZ: only nonblocked cards with unblock conditions warn', () => {
  const warned = mint('inactive unblock conditions')
  const blocked = mint('active unblock conditions')
  const empty = mint('empty unblock conditions')
  mint('no unblock conditions')
  const column = 'column: backburner'
  const condition = 'unblock-when: [decision: review needed]'
  rewrite(warned, column, `column: todo\n${condition}`)
  rewrite(blocked, column, [
    'column: blocked',
    condition,
    `blocked-by: [${warned}]`,
    'pre-block-column: backburner',
    'blocker-probe: [true]',
    'blocker-holds-if: exit-0',
  ].join('\n'))
  rewrite(empty, column, `${column}\nunblock-when: []`)

  const validated = cli(['--no-index', 'validate'])
  assert.equal(validated.status, 0, `${validated.stdout}${validated.stderr}`)
  const code = 'UNBLOCK-WHEN-INACTIVE'
  const rows = validated.stdout.split('\n').map((line) => line.split('\t'))
  assert.deepEqual(rows.filter((row) => row[1] === code).map((row) => row.slice(0, 3)), [['WARN', code, warned]])

  const strict = cli(['--no-index', 'lint', warned, '--strict', '--rule', code])
  assert.equal(strict.status, 1, `${strict.stdout}${strict.stderr}`)
  assert.ok(strict.stdout.includes(code), strict.stdout)
})
test('lint <id> --strict fails on the warnings of that card only', () => {
  const clean = mint('clean card')
  const warned = mint('warned card')
  rewrite(warned, /created: .*\n/.exec(fs.readFileSync(fileOf(warned), 'utf8'))[0], 'created: 2026-11-29T09:00:00Z\n')
  const plain = cli(['lint', warned])
  assert.ok(plain.stdout.includes(warned), `${plain.stdout}${plain.stderr}`)
  assert.match(plain.stdout, / 0 error/, plain.stdout)
  assert.equal(plain.status, 0, plain.stdout)
  assert.equal(cli(['lint', warned, '--strict']).status, 1)
  assert.equal(cli(['lint', '--strict', clean]).status, 0)
})

test('lint <id> keeps a cross-card finding that names the card: an open NPT of a card already past dev', () => {
  const npt = mint('prerequisite')
  const parent = mint('parent past dev')
  rewrite(parent, 'column: backburner', 'column: testing')
  const f = fileOf(parent)
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^(task-type: .*)$/m, `$1\nnpt: [${npt}]`))
  const r = cli(['lint', npt])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('ORDER-NPT-VIOLATED') && r.stdout.includes(parent), r.stdout)
})

// TRDD-T2D3IT36: these two pin the npt path only. Both passed with and without a compare-time normalization (tried and reverted): related holds resolved or normalized ids wherever it can name an existing card; refs kept raw sit only on not-found paths, where lint with an id exits 2 first.
test('lint <id> keeps a cross-card finding whose reference is spelled lower-case with a TRDD- prefix (TRDD-T2D3IT36)', () => {
  const npt = mint('prerequisite')
  const parent = mint('parent past dev')
  rewrite(parent, 'column: backburner', 'column: testing')
  const f = fileOf(parent)
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^(task-type: .*)$/m, `$1\nnpt: [trdd-${npt.toLowerCase()}]`))
  const whole = cli(['lint'])
  assert.ok(whole.stdout.includes('ORDER-NPT-VIOLATED'), `the lower-case npt must still trigger the rule: ${whole.stdout}${whole.stderr}`)
  const r = cli(['lint', npt])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('ORDER-NPT-VIOLATED') && r.stdout.includes(parent), r.stdout)
})

test('lint <id> keeps a cross-card finding whose reference is spelled upper-case with a TRDD- prefix (TRDD-T2D3IT36)', () => {
  const npt = mint('prerequisite')
  const parent = mint('parent past dev')
  rewrite(parent, 'column: backburner', 'column: testing')
  const f = fileOf(parent)
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^(task-type: .*)$/m, `$1\nnpt: [TRDD-${npt}]`))
  const whole = cli(['lint'])
  assert.ok(whole.stdout.includes('ORDER-NPT-VIOLATED'), `the upper-case npt must still trigger the rule: ${whole.stdout}${whole.stderr}`)
  const r = cli(['lint', npt])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('ORDER-NPT-VIOLATED') && r.stdout.includes(parent), r.stdout)
})

test('lint <unknown-id> exits 2 with a message naming the id and prints nothing on stdout', () => {
  mint('only card')
  const r = cli(['lint', 'ZZZZ9999'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('ZZZZ9999'), r.stderr)
  assert.equal(r.stdout, '')
})

test('lint with two ids exits 2 with the usage line', () => {
  const a = mint('a')
  const b = mint('b')
  const r = cli(['lint', a, b])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes(`unrecognised argument(s) on \`lint\`: ${b}`), r.stderr)
  assert.ok(r.stderr.includes('usage: ' + DIST + ' lint [<id>] [--strict]'), r.stderr)
})

test('corpus-level findings (no card) are counted on stderr, not shown, and never set the exit of lint <id>', () => {
  const clean = mint('clean card')
  fs.mkdirSync(path.join(DD, 'refused'))
  fs.writeFileSync(path.join(DD, 'refused', 'TRDD-20261129_000000+0100-QQQQ1111-old.md'), '---\ntitle: x\n---\n')
  const whole = cli(['lint', '--strict'])
  assert.equal(whole.status, 1, `${whole.stdout}${whole.stderr}`)
  const r = cli(['lint', clean, '--strict'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('1 corpus-level finding(s) not shown; run lint without an id'), r.stderr)
  assert.ok(!r.stdout.includes('LEGACY-REFUSED-FOLDER'), r.stdout)
})

test('lint with no id is unchanged: the whole corpus, every card with a finding', () => {
  const clean = mint('clean card')
  const bad = mint('bad card')
  breakColumn(bad)
  const r = cli(['lint'])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.match(r.stdout, /2 scanned/)
  assert.ok(r.stdout.includes(bad) && !r.stdout.includes(clean), r.stdout)
  assert.equal(cli(['lint', '--rule', 'TITLE-MISSING']).status, 0)
})

test('validate and doctor still refuse a positional with exit 2 and their own usage line', () => {
  const a = mint('a')
  for (const verb of ['validate', 'doctor']) {
    const r = cli([verb, a])
    assert.equal(r.status, 2, `${verb}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(`unrecognised argument(s) on \`${verb}\`: ${a}`), r.stderr)
    assert.ok(r.stderr.includes(`usage: ${DIST} ${verb} [--strict]`), r.stderr)
  }
})

// ---- TRDD-T2D3IT36: a finding filed under one card that names another is kept by `lint <the other card>` ----

test('lint <parent> keeps DERIVED-FLAG-MISSING, which is filed under the child and names the parent', () => {
  const parent = mint('parent')
  const child = mint('child')
  const pf = fileOf(parent)
  fs.writeFileSync(pf, fs.readFileSync(pf, 'utf8').replace(/^(task-type: .*)$/m, `$1\nnpt: [${child}]`))
  const cf = fileOf(child)
  fs.writeFileSync(cf, fs.readFileSync(cf, 'utf8').replace(/^(task-type: .*)$/m, `$1\nparent-trdd: ${parent}`))
  const r = cli(['lint', parent])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('DERIVED-FLAG-MISSING') && r.stdout.includes(child), r.stdout)
})

test('lint <local card> keeps PROJECT-CITES-LOCAL, which is filed under the PROJECT card that cites it', () => {
  const citing = mint('citing project card')
  const local = mint('cited local card')
  const lf = fileOf(local)
  fs.renameSync(lf, lf.replace(/\.md$/, '_localscope.md'))
  const cf = fileOf(citing)
  fs.writeFileSync(cf, fs.readFileSync(cf, 'utf8').replace(/^(task-type: .*)$/m, `$1\nsupersedes: [${local}]`))
  const r = cli(['lint', local])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('PROJECT-CITES-LOCAL') && r.stdout.includes(citing), r.stdout)
})

test('lint <id> shows ID-DUPLICATE for an id that two files carry', () => {
  const dup = mint('duplicated')
  const f = fileOf(dup)
  fs.copyFileSync(f, f.replace(/\.md$/, '-copy.md'))
  const r = cli(['lint', dup])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes('ID-DUPLICATE'), r.stdout)
})

test('the clean line prints the normalized uppercase id, whatever spelling was typed', () => {
  const id = mint('clean card')
  for (const spelling of [id.toLowerCase(), `TRDD-${id.toLowerCase()}`]) {
    const r = cli(['lint', spelling])
    assert.equal(r.status, 0, `${spelling}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stdout.includes(`TRDD ${id} `), r.stdout)
    assert.ok(!r.stdout.includes(spelling), r.stdout)
  }
})

test('lint with an odd id exits 2 with the no-such-card line and no stack trace', () => {
  const id = mint('only card')
  // `show` answers these as not found (exit 1); lint keeps its own could-not-run exit 2 (a lint verdict is never given for no card).
  for (const odd of ['', 'TRDD-', `#${id}`, 'TRDD-20261129_092942+0100-ABCDEFGH-some-slug.md']) {
    const r = cli(['lint', odd])
    assert.equal(r.status, 2, `[${odd}]: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes('no TRDD with id'), r.stderr)
    assert.equal(r.stdout, '')
    assert.ok(!/\n\s+at /.test(r.stderr) && !r.stderr.includes('Error:'), `a stack trace for [${odd}]: ${r.stderr}`)
  }
})

// ---- the guard: a rule that names a second card must say so in `related`, or this fails ----

const STAMP = '20261129_120000+0100'
/** Write a fixture card straight into the corpus (an id of 8 characters, so `Xn00000k` ids never collide with the minted ones). */
function put(id, { column = 'backburner', zone = 'tasks', extra = [], name = 'fixture' } = {}) {
  fs.mkdirSync(path.join(DD, zone), { recursive: true })
  const lines = [
    '---', `trdd-id: ${id}`, `title: fixture ${id}`, `column: ${column}`, `status: ${zone === 'archived' ? 'archived' : 'tasked'}`,
    'created: 2026-11-29T12:00:00+0100', 'updated: 2026-11-29T12:00:00+0100', 'current-owner: user', 'created-by: user', 'task-type: bugfix',
    ...extra, '---', '', `# fixture ${id}`, '',
  ]
  fs.writeFileSync(path.join(DD, zone, `TRDD-${STAMP}-${id}-${name}.md`), lines.join('\n'))
}

/** Every cross-card finding the fixture below must produce: [rule, the card it is filed under, the ids its message names]. */
const CROSS_CARD = [
  ['PROJECT-CITES-LOCAL', 'XA000001', ['XA000009']],
  ['DERIVED-FLAG-MISSING', 'XB000002', ['XB000001']],
  ['DANGLING-REF', 'XC000001', ['XZ000001']],
  ['DANGLING-REF', 'XC000002', ['XZ000002']],
  ['BLOCKER-UNRESOLVED', 'XD000001', ['XZ000003']],
  ['GRAPH-UNKNOWN-BLOCKER', 'XD000001', ['XZ000003']],
  ['BLOCKER-RELEASED', 'XE000001', ['XE000002']],
  ['GRAPH-DANGLING-BLOCKER', 'XE000001', ['XE000002']],
  ['ORDER-NPT-VIOLATED', 'XF000001', ['XF000002']],
  ['GRAPH-BLOCKED-BY-DEFINITIVE', 'XG000001', ['XG000002']],
  ['GRAPH-BLOCKED-NOT-BLOCKED', 'XG000001', ['XG000002']],
  ['GRAPH-DEPTH1', 'XH000001', ['XH000002']],
  ['GRAPH-PARENT-IS-DERIVED', 'XI000001', ['XI000002']],
  ['GRAPH-CHILD-MISSING', 'XJ000001', ['XZ000004']],
  ['GRAPH-TWO-PARENTS', 'XK000003', ['XK000001', 'XK000002']],
  ['GRAPH-CYCLE', 'XM000001', ['XM000002']],
  ['GRAPH-KIND-MISMATCH', 'XN000002', ['XN000001']],
  ['GRAPH-PARENT-MISMATCH', 'XO000002', ['XO000001', 'XO000003']],
  ['GRAPH-CHILD-MISSING', 'XP000001', ['XZ000005']],
  ['GRAPH-DANGLING-V1-SLUG', 'XP000002', ['ABCDEF12-NPT-FOO']],
  ['GRAPH-CHILD-DERIVED-FALSE', 'XQ000001', ['XQ000002']],
  ['GRAPH-FALSE-COMPLETE', 'XR000001', ['XR000002']],
  ['GRAPH-ORDER-CYCLE', 'XS000001', ['XS000002']],
]
/** The graph kinds whose detail names NO local card (a gh: issue, a cross-project ref, a malformed decision, nothing): they carry no `related`. */
// GRAPH-MALFORMED-DECISION-BLOCKER stays here, not in DECISION_TEXT_RULES: its message carries the ref with NO text after the colon, so it has no decision text to name a card.
const GRAPH_NAMES_NO_CARD = new Set(['GRAPH-UNCLAIMED', 'GRAPH-EXTERNAL-BLOCKER', 'GRAPH-CROSS-PROJECT-BLOCKER', 'GRAPH-MALFORMED-DECISION-BLOCKER'])
// The rules whose message quotes free decision text, which CAN name a card (GRAPH-DECISION-BLOCKER, BLOCKER-DECISION-PENDING; a doctor rule, not a GRAPH code).
// Ruling of b0afad3 (TRDD-T2D3IT36): a card id inside decision text is prose, so these set NO related. Check 3 skips them by rule code, check 4 pins the ruling (TRDD-KVW05GYB).
// (TRDD-T2D3IT36's note listing GRAPH-DECISION-BLOCKER as naming no card was wrong: its message can name a card.)
const DECISION_TEXT_RULES = new Set(['GRAPH-DECISION-BLOCKER', 'BLOCKER-DECISION-PENDING', 'BLOCKED-BY-BY-HAND'])
const DECISION_CARD = 'XT000001'
const DECISION_NAMED = 'XT000002'

function writeFixture() {
  put('XA000001', { extra: ['supersedes: [XA000009]'] })
  put('XA000009', { name: 'cited_localscope' })
  put('XB000001', { extra: ['npt: [XB000002]'] })
  put('XB000002', { extra: ['parent-trdd: XB000001'] })
  put('XC000001', { extra: ['superseded-by: [XZ000001]'] })
  put('XC000002', { extra: ['supersedes: [XZ000002]'] })
  put('XD000001', { column: 'blocked', extra: ['blocked-by: [XZ000003]'] })
  put('XE000001', { column: 'blocked', extra: ['blocked-by: [XE000002]', 'pre-block-column: dev'] })
  put('XE000002', { column: 'complete' })
  put('XF000001', { column: 'testing', extra: ['npt: [XF000002]'] })
  put('XF000002', { column: 'dev' })
  put('XG000001', { column: 'dev', extra: ['blocked-by: [XG000002]'] })
  put('XG000002', { column: 'dev', zone: 'archived' })
  put('XH000001', { extra: ['derived: true', 'npt: [XH000002]'] })
  put('XH000002')
  put('XI000001', { extra: ['parent-trdd: XI000002'] })
  put('XI000002', { extra: ['derived: true'] })
  put('XJ000001', { extra: ['parent-trdd: XZ000004'] })
  put('XK000001', { extra: ['npt: [XK000003]'] })
  put('XK000002', { extra: ['npt: [XK000003]'] })
  put('XK000003')
  put('XM000001', { extra: ['npt: [XM000002]'] })
  put('XM000002', { extra: ['npt: [XM000001]'] })
  put('XN000001', { extra: ['npt: [XN000002]'] })
  put('XN000002', { extra: ['derived: true', 'derived-kind: eht', 'parent-trdd: XN000001'] })
  put('XO000001', { extra: ['npt: [XO000002]'] })
  put('XO000002', { extra: ['derived: true', 'parent-trdd: XO000003'] })
  put('XO000003')
  put('XP000001', { extra: ['npt: [XZ000005]'] })
  put('XP000002', { extra: ['npt: [ABCDEF12-npt-foo]'] })
  put('XQ000001', { extra: ['npt: [XQ000002]'] })
  put('XQ000002', { extra: ['derived: false'] })
  put('XR000001', { column: 'complete', extra: ['eht: [XR000002]'] })
  put('XR000002', { column: 'dev' })
  put('XS000001', { extra: ['blocked-by: [XS000002]'] })
  put('XS000002', { extra: ['blocked-by: [XS000001]'] })
  // TRDD-KVW05GYB: a blocked card whose decision text names another card (a well-formed decision fires GRAPH-DECISION-BLOCKER; with no card-blocker it also fires BLOCKER-DECISION-PENDING)
  put(DECISION_CARD, { column: 'blocked', extra: ['pre-block-column: dev', `blocked-by: [decision: ${DECISION_NAMED} owes the call]`] })
  put(DECISION_NAMED)
  // TRDD-1QS56HGG (gh#3): a release is judged ONLY from at least one LOCAL card blocker.
  // An external (`gh:`) or `decision:` blocker is never proven cleared offline, so an
  // external-only card must NOT read as BLOCKER-RELEASED (resolved would be empty and
  // every() vacuously true); the local-blocker control still does.
  put('XU000001', { column: 'blocked', extra: ['pre-block-column: todo', 'blocked-by: [gh:Owner/repo#1]'] })
  put('XU000002', { column: 'blocked', extra: ['pre-block-column: todo', 'blocked-by: [XU000003]'] })
  put('XU000003', { column: 'complete' })
}

test('every finding whose message names another card carries that card in related, and every cross-card rule is covered', async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-doctor.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-doctor.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { lintCorpus, LINT_RULE_CODES } = await import(pathToFileURL(out).href)
  writeFixture()
  const report = lintCorpus(DD)
  const fixtureIds = new Set(report.cardIds)
  assert.equal(report.cardIds.length, 41, 'the single walk reports every fixture card')

  // 1. each expected cross-card finding exists and holds the ids its message names
  for (const [rule, id, named] of CROSS_CARD) {
    const f = report.findings.find((x) => x.rule === rule && x.id === id)
    assert.ok(f, `no ${rule} filed under ${id}`)
    for (const n of named) assert.ok(f.related?.includes(n), `${rule} on ${id}: related ${JSON.stringify(f.related)} lacks ${n}`)
  }
  // 1b. (TRDD-1QS56HGG, gh#3) an EXTERNAL-only blocker never reads as released: offline lint cannot
  // prove a gh: issue cleared. The local-blocker twin, in the same fixture, still does.
  assert.ok(!report.findings.some((x) => x.rule === 'BLOCKER-RELEASED' && x.id === 'XU000001'), 'a gh:-only blocker was reported BLOCKER-RELEASED')
  assert.ok(report.findings.some((x) => x.rule === 'BLOCKER-RELEASED' && x.id === 'XU000002'), 'the local-blocker control lost its BLOCKER-RELEASED')
  // 2. every GRAPH-* kind sits in exactly ONE place: CROSS_CARD (names a card, tested above), GRAPH_NAMES_NO_CARD, or DECISION_TEXT_RULES. A new kind in none, or in two, fails here
  const tested = new Set(CROSS_CARD.map((x) => x[0]))
  for (const code of LINT_RULE_CODES) {
    if (!code.startsWith('GRAPH-')) continue
    const homes = [tested.has(code), GRAPH_NAMES_NO_CARD.has(code), DECISION_TEXT_RULES.has(code)].filter(Boolean).length
    assert.equal(homes, 1, `${code} must be in exactly one of CROSS_CARD, GRAPH_NAMES_NO_CARD, DECISION_TEXT_RULES (found in ${homes}): does its message name a card?`)
  }
  // 3. no message names a fixture card (other than the one it is filed under) that `related` does not hold: a new rule that forgets `related` fails.
  // The decision-text rules are skipped by rule code: the card id inside free decision text is prose, not a reference (TRDD-T2D3IT36, b0afad3), asserted in check 4.
  for (const f of report.findings) {
    if (DECISION_TEXT_RULES.has(f.rule)) continue
    for (const token of new Set(f.message.toUpperCase().match(/[A-Z0-9]{8}/g) ?? [])) {
      if (fixtureIds.has(token) && token !== f.id) assert.ok(f.related?.includes(token), `${f.rule} on ${f.id}: the message names ${token}, related is ${JSON.stringify(f.related)}`)
    }
  }
  // 4. (TRDD-KVW05GYB) the ruling that makes check 3 skip those rules: a card id inside decision text is prose, so both decision findings
  // are emitted, their message does carry the named card, yet they set no related, and the named card's own lint does not show them.
  for (const rule of DECISION_TEXT_RULES) {
    const f = report.findings.find((x) => x.rule === rule && x.id === DECISION_CARD)
    assert.ok(f, `no ${rule} filed under ${DECISION_CARD}`)
    assert.ok(f.message.toUpperCase().includes(DECISION_NAMED), `${rule}: the message no longer carries the decision text naming ${DECISION_NAMED}: ${f.message}`)
    assert.equal(f.related, undefined, `${rule}: decision text is prose, related must be unset, got ${JSON.stringify(f.related)}`)
  }
  const named = cli(['lint', DECISION_NAMED])
  // exit 0 or 1 (the fixture card may carry findings of its own, e.g. a clock-dependent one): what matters is that the run succeeded and shows no decision finding
  assert.ok(named.status === 0 || named.status === 1, `${named.stdout}${named.stderr}`)
  for (const rule of DECISION_TEXT_RULES) assert.ok(!named.stdout.includes(rule), `lint ${DECISION_NAMED} shows ${rule}: ${named.stdout}`)
})

// TRDD-4KCOFB8H: an offset with a colon made the day that of UTC, one day early, and the finding called it a `Z` instant.
test('a time with a colon in its offset counts for the same day as one without, and the finding says what is wrong', () => {
  const card = (id, column, stamp) => fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20260731_120000+0200-${id}-a.md`), [
    '---', `trdd-id: ${id}`, 'title: a card', `column: ${column}`, 'status: tasked', `created: ${stamp}`, `updated: ${stamp}`, 'current-owner: user',
    'created-by: user', 'assignee: user', 'task-type: feature', 'min-approval-requirement: none', 'release-via: publish', '---', '', '# a card', '',
  ].join('\n'))
  const found = (id) => cli(['lint', id]).stdout
  const rules = (text) => [...new Set(text.match(/\b[A-Z]{2,}(?:-[A-Z]+)+\b/g) ?? [])].filter((r) => r !== 'DATE-NOT-LOCAL-OFFSET').sort()
  for (const column of ['complete', 'dev']) {
    card('PLAIN001', column, '2026-07-31T00:30:00+0200')
    card('COLON001', column, '2026-07-31T00:30:00+02:00')
    assert.deepEqual(rules(found('COLON001')), rules(found('PLAIN001')), column)
  }
  card('PLAIN001', 'complete', '2026-07-31T00:30:00+0200')
  assert.match(found('PLAIN001'), /TERMINAL-WITHOUT-CHECKLIST/)
  card('COLON001', 'dev', '2026-07-31T00:30:00+02:00')
  card('ZULU0001', 'dev', '2026-07-31T00:30:00Z')
  card('BARE0001', 'dev', '2026-07-31T00:30:00')
  assert.match(found('COLON001'), /offset with a colon/)
  assert.doesNotMatch(found('COLON001'), /UTC/)
  assert.match(found('ZULU0001'), /UTC-`Z`/)
  assert.match(found('BARE0001'), /no offset/)
})

// TRDD-14GVNSRV: a long run of blanks after a claim was split in quadratic time, and the finding printed it whole.
test('a long run of blanks in a Status line costs lint no more than the same line without a claim, and is shown cut', async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-doctor.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-doctor.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { lintCorpus } = await import(pathToFileURL(out).href)
  const id = mint('long line')
  const was = fs.readFileSync(fileOf(id), 'utf8')
  const lintWith = (word) => {
    fs.writeFileSync(fileOf(id), `${was}\n${word}: dev${' '.repeat(200_000)}x\n`)
    const before = process.cpuUsage()
    const report = lintCorpus(DD)
    const { user, system } = process.cpuUsage(before)
    return { ms: (user + system) / 1000, report }
  }
  const plain = Math.min(...[1, 2, 3].map(() => lintWith('Note').ms))
  // Processor time, and the faster of two runs, so that a busy machine does not fail the test.
  const claims = [lintWith('Status'), lintWith('Status')]
  const claimed = Math.min(...claims.map((c) => c.ms))
  assert.ok(claimed < plain * 3 + 200, `${claimed} ms with a claim, ${plain} ms without`)
  const found = claims[0].report.findings.find((f) => f.rule === 'BODY-STATE-CLAIM')
  assert.ok(found, 'the claim was not found')
  const shown = /"([^"]*)"/.exec(found.message)[1]
  assert.ok(shown.length <= 200, `${shown.length} characters of the claim are shown`)
})

// TRDD-8M9SFWTQ: the text of a date line was cut at a comment by a quadratic expression, and a date the parser alone can read was called unreadable.
test('a date line with a long run of blanks is read as fast as a short one, and a month of one digit is still a date', async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-doctor-dates.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-doctor.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { lintCorpus } = await import(pathToFileURL(out).href)
  const write = (stamp) => fs.writeFileSync(path.join(DD, 'tasks', 'TRDD-20260705_100000+0200-DATE0001-a.md'), [
    '---', 'trdd-id: DATE0001', 'title: a card', 'column: complete', 'status: tasked', 'created: 2026-07-05T10:00:00+0200', `updated: ${stamp}`, 'current-owner: user',
    'created-by: user', 'assignee: user', 'task-type: feature', 'min-approval-requirement: none', 'release-via: publish', '---', '', '# a card', '',
  ].join('\n'))
  const time = (stamp) => {
    write(stamp)
    const before = process.cpuUsage()
    lintCorpus(DD)
    const { user, system } = process.cpuUsage(before)
    return (user + system) / 1000
  }
  const short = Math.min(...[1, 2, 3].map(() => time('2026-07-05T10:00:00Z')))
  const long = Math.min(...[1, 2].map(() => time(`2026-07-05T10:00:00Z${' '.repeat(100_000)}`)))
  assert.ok(long < short * 3 + 300, `${long} ms with the blanks, ${short} ms without`)
  for (const stamp of ['2026-7-5 10:00:00', '2026-07-05T10:00:00Z']) {
    write(stamp)
    const rules = lintCorpus(DD).findings.filter((f) => f.id === 'DATE0001').map((f) => f.rule)
    assert.ok(!rules.includes('TERMINAL-WITHOUT-CHECKLIST'), `${stamp}: ${rules}`)
  }
})

// TRDD-0DMA8A1D (issue 78): nobody may write an archived TRDD, so an error there keeps a gate on zero errors red for good.
test('a claimed state, an open prerequisite and a dead reference are warnings on an archived TRDD and errors on any other', () => {
  put('YZ000001', { column: 'dev' })
  const faults = (zone, n) => {
    put(`YA00000${n}`, { column: 'complete', zone })
    fs.appendFileSync(path.join(DD, zone, `TRDD-${STAMP}-YA00000${n}-fixture.md`), '\n**Column:** dev\n\n- [x] done\n')
    put(`YB00000${n}`, { column: 'complete', zone, extra: ['npt: [TRDD-YZ000001]'] })
    put(`YC00000${n}`, { column: 'superseded', zone, extra: ['superseded-by: [TRDD-YZ999999]'] })
  }
  faults('archived', 1)
  faults('tasks', 2)
  const findings = cli(['lint', '--porcelain', '--rule', 'BODY-STATE-CLAIM,ORDER-NPT-VIOLATED,DANGLING-REF']).stdout.trim().split('\n')
    .map((row) => row.split('\t')).map(([severity, rule, id, , message]) => ({ severity: severity.toLowerCase(), rule, id, message }))
  assert.deepEqual(findings.map((f) => `${f.id} ${f.rule} ${f.severity}`).sort(), [
    'YA000001 BODY-STATE-CLAIM warn', 'YA000002 BODY-STATE-CLAIM error',
    'YB000001 ORDER-NPT-VIOLATED warn', 'YB000002 ORDER-NPT-VIOLATED error',
    'YC000001 DANGLING-REF warn', 'YC000002 DANGLING-REF error',
  ])
  assert.ok(findings.filter((f) => f.severity === 'warn').every((f) => f.message.includes('history')), JSON.stringify(findings))
})

test('a TRDD whose body claims another state is not frozen: the move is refused, and passes once the line is gone', () => {
  for (const [column, said, ...more] of [['complete', 'in progress', '--allow-skip'], ['cancelled', 'in progress'], ['cancelled', 'implemented']]) {
    const id = mint(`claims a state ${column} ${said}`)
    fs.appendFileSync(fileOf(id), `\n**Status:** ${said}\n\n- [x] done\n`)
    const file = fileOf(id)
    const was = fs.readFileSync(file, 'utf8')
    const go = () => cli(['--error-class', 'move', id, column, '--approver', 'user', '--reason', 'probe', ...more])
    const r = go()
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, new RegExp(`says that its state is "${said}".*error-class: RULE`, 's'))
    assert.equal(fs.readFileSync(file, 'utf8'), was)
    // The way out that the message names.
    const line = /--at-line (\d+)/.exec(r.stderr)[1]
    const e = cli(['edit', id, '--at-line', line, '--expect', `**Status:** ${said}`, '--replace', '', '--allow-empty-replace'])
    assert.equal(e.status, 0, e.stderr)
    const again = go()
    assert.equal(again.status, 0, again.stderr)
  }
})

test('a TRDD that names a replacement or a replaced TRDD that nobody can find is not frozen, whether the header or the call names it', () => {
  const there = mint('there')
  for (const [field, column, ...more] of [['supersedes', 'complete', '--allow-skip'], ['supersedes', 'cancelled'], ['superseded-by', 'cancelled']]) {
    const id = mint(`names ${field} ${column}`)
    const clean = fs.readFileSync(fileOf(id), 'utf8') + '\n- [x] done\n'
    fs.writeFileSync(fileOf(id), clean.replace('\ntask-type:', `\n${field}: [TRDD-YZ999999]\ntask-type:`))
    const file = fileOf(id)
    const was = fs.readFileSync(file, 'utf8')
    const go = () => cli(['--error-class', 'move', id, column, '--approver', 'user', '--reason', 'probe', ...more])
    const r = go()
    assert.equal(r.status, 2, field + r.stdout + r.stderr)
    assert.match(r.stderr, /YZ999999.*error-class: RULE/s)
    assert.equal(fs.readFileSync(file, 'utf8'), was)
    fs.writeFileSync(file, was.replace('YZ999999', there))
    const again = go()
    assert.equal(again.status, 0, again.stderr)
  }
  const id = mint('replaced')
  const by = (other) => cli(['move', id, 'superseded', '--approver', 'user', '--reason', 'probe', '--superseded-by', other])
  const dead = by('YZ999999')
  assert.equal(dead.status, 2)
  assert.match(dead.stderr, /superseded-by: names YZ999999/)
  assert.ok(fs.existsSync(fileOf(id)))
  const done = by(there)
  assert.equal(done.status, 0, done.stderr)
})

test('a line that tells how the TRDD went from one column to the next claims nothing, and fix leaves it there', () => {
  const id = mint('went on')
  const line = '**Column:** `dev → human_review` directly. It never sat in `testing`.'
  for (const told of [line, 'Status: Not started -> dev', '**Column:** todo => dev => backburner']) {
    const was = fs.readFileSync(fileOf(id), 'utf8')
    fs.appendFileSync(fileOf(id), `\n${told}\n`)
    const r = cli(['lint', id, '--rule', 'BODY-STATE-CLAIM'])
    assert.equal(r.status, 0, told + r.stdout)
    cli(['fix', id])
    assert.ok(fs.readFileSync(fileOf(id), 'utf8').includes(told))
    fs.writeFileSync(fileOf(id), was)
  }
  // An arrow between other words hides no claim, nor does history hide the claim below it.
  fs.appendFileSync(fileOf(id), `\n${line}\n\n**Status:** testing -> see below\n`)
  const r = cli(['lint', id, '--rule', 'BODY-STATE-CLAIM'])
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /see below/)
})

// TRDD-0LZ1720D: with an empty column line fix wrote a second one, the header guard refused that, and the repair that lint promises never came.
test('fix moves a state out of status into an empty column line, and touches no line of the text that begins with column', () => {
  const read = (id) => fs.readFileSync(fileOf(id), 'utf8')
  const told = 'column: words of the text'
  for (const [empty, eol] of [['column:\n', '\n'], ['column: ""\n', '\n'], ['', '\n'], ['column:\n', '\r\n']]) {
    const id = mint('empty column')
    fs.writeFileSync(fileOf(id), (read(id).replace('column: backburner\n', empty).replace(/^status: .*$/m, 'status: todo') + `\n${told}\n`).replaceAll('\n', eol))
    const r = cli(['fix', id])
    assert.equal(r.status, 0, JSON.stringify([empty, eol]) + r.stdout + r.stderr)
    const header = read(id).split('\n---')[0]
    assert.deepEqual(header.match(/^column:.*$/gm), ['column: todo'], read(id))
    assert.deepEqual(header.match(/^status:.*$/gm), ['status: tasked'], read(id))
    assert.ok(read(id).includes(`\n${told}${eol}`))
    assert.doesNotMatch(cli(['lint', id]).stdout, /COLUMN-MISSING|STATUS-HOLDS|UNPARSEABLE/)
  }
})

test('fix takes a state out of status beside a column, also with Windows line endings', () => {
  const id = mint('two states')
  fs.writeFileSync(fileOf(id), fs.readFileSync(fileOf(id), 'utf8').replace(/^status: .*$/m, 'status: todo').replaceAll('\n', '\r\n'))
  const r = cli(['fix', id])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(fs.readFileSync(fileOf(id), 'utf8').split('\n---')[0].match(/^(?:column|status):.*$/gm).sort(), ['column: backburner', 'status: tasked'])
})
