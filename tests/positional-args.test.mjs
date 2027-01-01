// B4 (TRDD-WADR21A3): every trddgrep verb reads its positionals through ONE shared parse (parseVerbArgs), so a
// flag may sit before, between or after the positionals, and a missing or extra positional exits 2 with a usage
// error. Each test pins the three orders as positive controls and the two arity refusals.
// The verbs that take NO positional (lint, validate, doctor, index-verify, next, roots, env) and the shared core's
// fixed-count verbs (prrdgrep/specgrep show, edit, list, lint, validate, env) refuse an extra token the same way.
// Runs the BUILT CLIs (bin/lib/trddgrep.mjs, bin/lib/prrdgrep.mjs, bin/lib/specgrep.mjs) under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const IDS = ['AAAA1111', 'BBBB2222', 'CCCC3333']
let T, DD

// Line 3 is the title, which `edit` targets; two acceptance boxes for `check-box`; a `## Notes` section for `append`.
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
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // Strip ANSI: several verbs colour their output even under NO_COLOR.
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const ok = (r, label) => assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`)
/** The two arity refusals every verb shares: exit 2, the usage line, and NO write. */
function refused(args, message, label) {
  const before = IDS.map(read)
  const r = cli(args)
  assert.equal(r.status, 2, `${label}: ${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes(message), `${label}: ${r.stderr}`)
  // TRDD-L75NW63W: the usage line names the launcher that is running, not the bare name.
  assert.ok(r.stderr.includes(' — usage: ' + DIST + ' '), label)
  assert.deepEqual(IDS.map(read), before, `${label}: a refused command wrote`)
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'positional-args-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const id of IDS) fs.writeFileSync(fileOf(id), card(id))
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('fix: --dry-run before or after the id targets the card; a missing, extra or --path-plus-id positional exits 2', () => {
  // The probe card lacks `status:`, so `fix` has one mechanical repair to make: a dry run must name it and write nothing.
  for (const args of [['fix', '--dry-run', 'AAAA1111'], ['fix', 'AAAA1111', '--dry-run']]) {
    const before = read('AAAA1111')
    const r = cli(args)
    ok(r, args.join(' '))
    // The pre-fix failure looked up a card called `--dry-run`.
    assert.ok(!r.stdout.includes('no TRDD with id'), `${args.join(' ')}: ${r.stdout}`)
    assert.match(r.stdout, /WOULD REPAIR 1 file\(s\):\n\n {2}AAAA1111 /, args.join(' '))
    assert.equal(read('AAAA1111'), before, `${args.join(' ')}: a dry run wrote`)
  }
  refused(['fix', '--dry-run'], '`fix` is missing <id>', 'missing')
  refused(['fix', 'AAAA1111', 'BBBB2222'], 'unrecognised argument(s) on `fix`: BBBB2222', 'extra')
  refused(['fix', '--path', fileOf('AAAA1111'), 'BBBB2222'], 'unrecognised argument(s) on `fix`: BBBB2222', '--path + id')
})

// TRDD-ERDX17AL: --path is read by `fix` alone. Every other verb dropped it and worked on the corpus of the folder.
test('--path is refused on every verb but fix, naming the verb, and nothing is written', () => {
  const before = IDS.map(read)
  const other = fileOf('BBBB2222')
  const runs = [
    [['edit', 'AAAA1111', '--at-line', '3', '--expect', 'title: positional probe', '--replace', 'title: one', '--path', other], 'edit'],
    [['set', 'AAAA1111', 'title', 'one', `--path=${other}`], 'set'],
    [['show', 'AAAA1111', '--path', other], 'show'],
    [['lint', '--path', other], 'lint'],
    [['--path', other], 'board'],
    [['probe', '--path', other], 'a search'],
  ]
  for (const [args, verb] of runs) {
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(`--path applies only to fix, not to ${verb}`), `${args.join(' ')}: ${r.stderr}`)
  }
  assert.deepEqual(IDS.map(read), before, 'a refused command wrote')
})
test("edit requires a line for each edit before corpus or target checks", () => {
  const missing = ["edit", "ZZZZ9999", "--expect", "X", "--replace", "Y"]
  const missingRoot = path.join(T, "missing-design")
  const absentCorpus = spawnSync(NODE, [DIST, "--design-dir", missingRoot, ...missing], {
    encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" },
  })
  const before = read("AAAA1111")
  const missingTarget = cli(missing)
  const missingSecondLine = cli(["edit", "AAAA1111", "--at-line", "3", "--replace", "title: one", "--replace", "title: two"])
  for (const [result, editNumber] of [[absentCorpus, 1], [missingTarget, 1], [missingSecondLine, 2]]) {
    assert.equal(result.status, 2, result.stdout + result.stderr)
    assert.ok(result.stderr.includes("edit #" + editNumber + " needs --at-line (a TRDD record spans the whole document)"), result.stderr)
  }
  assert.equal(fs.existsSync(missingRoot), false)
  assert.equal(read("AAAA1111"), before)
})

test('edit: --no-bump and the edit triple may sit before, between or after the id; a missing, extra or unknown token exits 2', () => {
  const triple = (from, to) => ['--at-line', '3', '--expect', `title: ${from}`, '--replace', `title: ${to}`]
  const orders = [
    [['edit', '--no-bump', 'AAAA1111', ...triple('positional probe', 'one')], 'AAAA1111', 'one'],
    [['edit', ...triple('positional probe', 'two'), 'BBBB2222'], 'BBBB2222', 'two'],
    [['edit', 'CCCC3333', ...triple('positional probe', 'three'), '--no-bump'], 'CCCC3333', 'three'],
  ]
  for (const [args, id, title] of orders) {
    ok(cli(args), args.join(' '))
    assert.equal(read(id).split('\n')[2], `title: ${title}`, args.join(' '))
  }
  refused(['edit', ...triple('one', 'x')], '`edit` is missing <id>', 'missing')
  refused(['edit', 'AAAA1111', 'BBBB2222', ...triple('one', 'x')], 'unrecognised argument(s) on `edit`: BBBB2222', 'extra')
  refused(['edit', 'AAAA1111', ...triple('one', 'x'), '--dry-run'], 'unrecognised option --dry-run on `edit`', 'unknown')
})

test('move: --reason/--clear-blocker may sit before, between or after <id> <column>; a missing or extra positional exits 2', () => {
  const orders = [
    [['move', '--reason', 'r', 'AAAA1111', 'approval'], 'AAAA1111', 'approval'],
    [['move', 'BBBB2222', '--clear-blocker', 'approval'], 'BBBB2222', 'approval'],
    [['move', 'CCCC3333', 'approval', '--reason', 'r', '--clear-blocker'], 'CCCC3333', 'approval'],
  ]
  for (const [args, id, column] of orders) {
    ok(cli(args), args.join(' '))
    assert.match(read(id), new RegExp(`^column: ${column}$`, 'm'), args.join(' '))
  }
  refused(['move', '--reason', 'r', 'AAAA1111'], '`move` is missing <column>', 'missing')
  refused(['move', 'AAAA1111', 'design', 'extra'], 'unrecognised argument(s) on `move`: extra', 'extra')
  refused(['move', 'AAAA1111', 'design', '--reason', '--clear-blocker'], '--reason needs a value', 'flag eaten as value')
})

test('archive: its flags may sit before, between or after the target; a missing or extra positional exits 2', () => {
  refused(['archive', '--approver', 'user', '--as', 'cancelled'], '`archive` is missing <TRDD-ID | file path>', 'missing')
  refused(['archive', 'AAAA1111', 'BBBB2222', '--approver', 'user', '--as', 'cancelled'], 'unrecognised argument(s) on `archive`: BBBB2222', 'extra')
  const orders = [
    ['archive', '--approver', 'user', '--as', 'cancelled', '--reason', 'r', 'AAAA1111'],
    ['archive', '--clear-blocker', 'BBBB2222', '--approver', 'user', '--as', 'cancelled'],
    ['archive', 'CCCC3333', '--approver', 'user', '--as', 'cancelled', '--clear-blocker'],
  ]
  for (const args of orders) {
    ok(cli(args), args.join(' '))
    const id = args.find((a) => IDS.includes(a))
    assert.ok(!fs.existsSync(fileOf(id)), `${args.join(' ')}: still in tasks/`)
    assert.ok(fs.readdirSync(path.join(DD, 'archived')).some((f) => f.includes(id)), `${args.join(' ')}: not in archived/`)
  }
})

test('set: --no-bump may sit before, between or after <id> <field> <value>; a missing or extra positional exits 2', () => {
  for (const [args, id] of [
    [['set', '--no-bump', 'AAAA1111', 'priority', '2'], 'AAAA1111'],
    [['set', 'BBBB2222', '--no-bump', 'priority', '2'], 'BBBB2222'],
    [['set', 'CCCC3333', 'priority', '2', '--no-bump'], 'CCCC3333'],
  ]) {
    ok(cli(args), args.join(' '))
    assert.match(read(id), /^priority: 2$/m, args.join(' '))
    assert.match(read(id), /^updated: 2026-10-23T13:00:00\+0200$/m, `${args.join(' ')}: --no-bump lost`)
  }
  refused(['set', 'AAAA1111', 'priority', '--no-bump'], '`set` is missing <value>', 'missing')
  refused(['set', 'AAAA1111', 'priority', '3', 'extra'], 'unrecognised argument(s) on `set`: extra', 'extra')
})

test('append: --create/--no-bump may sit before, between or after <id> <heading> <line>; a missing or extra positional exits 2', () => {
  for (const [args, id, heading] of [
    [['append', '--no-bump', 'AAAA1111', 'Notes', 'added'], 'AAAA1111', '## Notes'],
    [['append', 'BBBB2222', '--create', 'Fresh', 'added'], 'BBBB2222', '## Fresh'],
    [['append', 'CCCC3333', 'Notes', 'added', '--no-bump'], 'CCCC3333', '## Notes'],
  ]) {
    ok(cli(args), args.join(' '))
    const body = read(id)
    assert.ok(body.includes(heading) && body.includes('added'), `${args.join(' ')}: ${body}`)
  }
  refused(['append', 'AAAA1111', '--create', 'Notes'], '`append` is missing <line>', 'missing')
  refused(['append', 'AAAA1111', 'Notes', 'a', 'b'], 'unrecognised argument(s) on `append`: b', 'extra')
})

test('check-box: --uncheck/--no-bump may sit before, between or after <id> <n>; a missing or extra positional exits 2', () => {
  ok(cli(['check-box', '--no-bump', 'AAAA1111', '1']), 'before')
  assert.ok(read('AAAA1111').includes('- [x] one'), 'before')
  ok(cli(['check-box', 'AAAA1111', '--uncheck', '1']), 'between')
  assert.ok(read('AAAA1111').includes('- [ ] one'), 'between')
  ok(cli(['check-box', 'AAAA1111', '2', '--no-bump']), 'after')
  assert.ok(read('AAAA1111').includes('- [x] two'), 'after')
  refused(['check-box', '--uncheck', 'BBBB2222'], '`check-box` is missing <box number>', 'missing')
  refused(['check-box', 'BBBB2222', '1', '2'], 'unrecognised argument(s) on `check-box`: 2', 'extra')
})

for (const verb of ['show', 'why', 'unblocks']) {
  // --no-index is the option that every verb takes; --limit, which these dropped before TRDD-XHYXGIJK, is refused.
  test(`${verb}: the id binds wherever the global flags sit; a missing or extra positional exits 2 instead of a not-found 1 or a silent drop`, () => {
    for (const args of [[verb, '--no-index', 'AAAA1111'], [verb, 'AAAA1111', '--no-index']]) {
      const r = cli(args)
      ok(r, args.join(' '))
      assert.ok(r.stdout.includes('AAAA1111'), `${args.join(' ')}: ${r.stdout}`)
    }
    refused([verb, '--no-index'], `\`${verb}\` is missing <id>`, 'missing')
    const before = IDS.map(read)
    const foreign = cli([verb, 'AAAA1111', '--limit', '5'])
    assert.equal(foreign.status, 2, `${foreign.stdout}${foreign.stderr}`)
    assert.match(foreign.stderr, /--limit belongs to .*, not to `/)
    assert.deepEqual(IDS.map(read), before)
    refused([verb, 'AAAA1111', 'BBBB2222'], `unrecognised argument(s) on \`${verb}\`: BBBB2222`, 'extra')
  })
}

// WHY these fixtures: prrdgrep/specgrep resolve their corpus under the same --design-dir, so one PRRD rule pair and
// one spec clause pair (the edit-expect-flags shapes) give `show`/`edit` a REAL record to hit — a not-found 1 would
// hide whether the extra token was dropped or refused.
const PILLARS = {
  prrdgrep: { rel: 'requirements/PRRD.md', id: 'G1.1', id2: 'G2.1', body: '# PRRD\n\n## Golden\n\n- **G1.1** — first rule\n\n- **G2.1** — second rule\n' },
  specgrep: { rel: 'specs/s.md', id: 'AB-CD-01', id2: 'AB-CD-02', body: '# Spec\n\n`AB-CD-01` **one** — first clause\n\n`AB-CD-02` **two** — second clause\n' },
}
function pillarCli(tool, args) {
  for (const p of Object.values(PILLARS)) {
    fs.mkdirSync(path.dirname(path.join(DD, p.rel)), { recursive: true })
    if (!fs.existsSync(path.join(DD, p.rel))) fs.writeFileSync(path.join(DD, p.rel), p.body)
  }
  return spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
}

// The verbs that take NO positional (help text and code agree: none reads argv beyond its own switches). At 0fff3dc
// `lint extra`, `index-verify extra` and `next extra` exited 0 with `extra` dropped. Each row: its own switches and
// the global flags still run (positive controls), an extra token and a foreign `--` switch exit 2 with the usage line.
for (const [verb, controls] of [
  ['lint', [['--strict'], ['--min-severity', 'error'], ['--rule', 'META-MISSING']]],
  ['validate', [['--strict'], ['--min-severity', 'error']]],
  ['doctor', [['--strict']]],
  ['index-verify', [[], ['--all'], ['--repair']]],
  ['next', [[], ['--limit', '5']]],
  ['roots', [[], ['--limit', '5']]],
  ['env', [[]]],
]) {
  test(`${verb}: takes no positional — its own flags still run, an extra token or a foreign switch exits 2`, () => {
    for (const flags of controls) {
      const r = cli([verb, ...flags])
      // lint/validate/doctor --strict exit 1 on the probe cards' warnings: a VERDICT, not a could-not-run.
      assert.ok(r.status === 0 || r.status === 1, `${verb} ${flags.join(' ')}: ${r.status} ${r.stdout}${r.stderr}`)
      assert.ok(!r.stderr.includes('usage:'), `${verb} ${flags.join(' ')}: ${r.stderr}`)
    }
    if (verb === 'lint') {
      // TRDD-A7S8L4AD: `lint` takes one optional card id, so a lone extra token is an unknown id (exit 2, names it, nothing written); a SECOND token is still the count refusal.
      const before = IDS.map(read)
      const r = cli([verb, 'extra'])
      assert.equal(r.status, 2, `lint extra: ${r.stdout}${r.stderr}`)
      assert.ok(r.stderr.includes("no TRDD with id 'extra'"), `lint extra: ${r.stderr}`)
      assert.deepEqual(IDS.map(read), before, 'lint extra: a refused command wrote')
      refused([verb, IDS[0], 'extra'], `unrecognised argument(s) on \`${verb}\`: extra`, `${verb} ${IDS[0]} extra`)
    } else {
      refused([verb, 'extra'], `unrecognised argument(s) on \`${verb}\`: extra`, `${verb} extra`)
    }
    // The refusal names the verb that has the option (TRDD-XHYXGIJK).
    const foreign = cli([verb, '--dry-run'])
    assert.equal(foreign.status, 2, `${verb} --dry-run: ${foreign.stdout}${foreign.stderr}`)
    assert.ok(foreign.stderr.includes(`--dry-run belongs to fix, not to \`${verb}\``), `${verb} --dry-run: ${foreign.stderr}`)
  })
}

for (const [tool, { id, id2 }] of Object.entries(PILLARS)) {
  test(`${tool}: show/edit/list/lint/validate/env refuse an extra positional with exit 2; the search joins its tokens`, () => {
    for (const args of [['show', id], ['show', id, '--porcelain'], ['list'], ['list', '--limit', '1'], ['lint'], ['validate'], ['env'], ['help', 'edit']]) {
      const r = pillarCli(tool, args)
      assert.equal(r.status, 0, `${tool} ${args.join(' ')}: ${r.stdout}${r.stderr}`)
    }
    assert.ok(pillarCli(tool, ['show', id]).stdout.includes(id), `${tool} show ${id}`)
    for (const [args, extra] of [
      [['show', id, 'extra'], 'extra'], [['show', id, id2], id2], [['list', 'extra'], 'extra'], [['lint', 'extra'], 'extra'],
      [['validate', 'extra'], 'extra'], [['env', 'extra'], 'extra'],
      [['edit', id, 'extra', '--at-line', '5', '--expect', 'x', '--replace', 'y'], 'extra'],
    ]) {
      const before = fs.readFileSync(path.join(DD, PILLARS[tool].rel), 'utf8')
      const r = pillarCli(tool, args)
      assert.equal(r.status, 2, `${tool} ${args.join(' ')}: ${r.stdout}${r.stderr}`)
      assert.ok(r.stderr.includes(`could not run — unrecognised argument(s) on \`${args[0]}\`: ${extra}`), `${tool} ${args.join(' ')}: ${r.stderr}`)
      assert.equal(fs.readFileSync(path.join(DD, PILLARS[tool].rel), 'utf8'), before, `${tool} ${args.join(' ')}: a refused command wrote`)
    }
    // Pinned as measured: the shared core's search JOINS every token into one pattern (none is dropped).
    const s = pillarCli(tool, [id, id2])
    assert.equal(s.status, 1, `${tool} ${id} ${id2}: ${s.stdout}${s.stderr}`)
    assert.ok(s.stderr.includes(`matches "${id} ${id2}"`), `${tool} ${id} ${id2}: ${s.stderr}`)
  })
}

// TRDD-D70AP7A0: a multi-word trddgrep search used to compile its FIRST word only (`zzzz probe` searched /zzzz/i and
// dropped "probe"). The words are now ONE phrase joined by a single space, the shared core's join. The two extra cards
// discriminate: PHRA1111 holds the phrase, FRST2222 holds both words but never adjacent, so a first-word-only search
// (or any search that drops a word) lists it.
test('search: several words are one phrase — unquoted = quoted, flags never enter it, verbs stay verbs, help says so', () => {
  const titled = (id, title) => fs.writeFileSync(fileOf(id), card(id).replace('title: positional probe', `title: ${title}`))
  titled('PHRA1111', 'the alpha beta phrase card')
  titled('FRST2222', 'alpha only card beta absent')
  const unquoted = cli(['alpha', 'beta'])
  ok(unquoted, 'alpha beta')
  assert.ok(unquoted.stdout.includes('1 match(es) for /alpha beta/i'), unquoted.stdout)
  assert.ok(unquoted.stdout.includes('PHRA1111'), unquoted.stdout)
  assert.ok(!unquoted.stdout.includes('FRST2222'), `the first-word-only card was listed: ${unquoted.stdout}`)
  const quoted = cli(['alpha beta'])
  assert.equal(quoted.status, unquoted.status, 'quoted vs unquoted exit')
  assert.equal(quoted.stdout, unquoted.stdout, 'quoted vs unquoted stdout')
  assert.equal(quoted.stderr, unquoted.stderr, 'quoted vs unquoted stderr')
  // A flag and its value, between or after the words, are stripped before the join: same answer, same pattern.
  for (const args of [['alpha', '--limit', '5', 'beta'], ['alpha', 'beta', '--column', 'backburner'], ['alpha', '--porcelain', 'beta'], ['alpha', '--no-index', 'beta']]) {
    const r = cli(args)
    ok(r, args.join(' '))
    assert.ok(r.stdout.includes('PHRA1111') && !r.stdout.includes('FRST2222'), `${args.join(' ')}: ${r.stdout}`)
  }
  assert.ok(cli(['alpha', 'beta', '--limit', '5']).stdout.includes('for /alpha beta/i'), 'a flag value entered the pattern')
  // TRDD-D70AP7A0, review of a2a0007: a `--` switch search does not own (one the global allowlist passes for
  // another verb) used to be dropped from the phrase without a word, so `alpha --strict beta` answered as if
  // --strict were never typed. It is now refused like prrdgrep refuses it: exit 2, the token named, no search.
  for (const [flag, args] of [['--strict', ['alpha', '--strict', 'beta']], ['--dry-run', ['alpha', 'beta', '--dry-run']], ['--strict', ['--strict', 'alpha']]]) {
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(`trddgrep: could not run — ${flag} belongs to `) && r.stderr.includes(`, not to a search — see \`${DIST} help\``), `${args.join(' ')}: ${r.stderr}`)
    assert.ok(!r.stdout.includes('match(es)') && !r.stdout.includes('no TRDD matches'), `${args.join(' ')} still searched: ${r.stdout}`)
  }
  // An invalid regex is a could-not-run with ONE line naming the pattern as the fault — never a stack trace.
  const bad = cli(['fix (TRDD'])
  assert.equal(bad.status, 2, `fix (TRDD: ${bad.stdout}${bad.stderr}`)
  assert.ok(bad.stderr.includes('trddgrep: could not run — invalid search pattern: '), bad.stderr)
  assert.equal(bad.stderr.trim().split('\n').length, 1, `more than one line: ${bad.stderr}`)
  assert.ok(!/\n\s+at /.test(bad.stderr), `stack trace: ${bad.stderr}`)
  const miss = cli(['zzzz', 'probe'])
  assert.equal(miss.status, 1, `zzzz probe: ${miss.stdout}${miss.stderr}`)
  assert.ok(miss.stdout.includes('no TRDD matches /zzzz probe/i'), miss.stdout)
  // TRDD-D70AP7A0, review of a2a0007: a multi-word miss says WHY the words may have missed; a one-word miss does not.
  const HINT = 'the words are matched as ONE phrase; try fewer words, or a regex such as a.*b'
  assert.ok(miss.stdout.includes(HINT), `no phrase hint on a multi-word miss: ${miss.stdout}`)
  const oneWordMiss = cli(['zzzz'])
  assert.equal(oneWordMiss.status, 1, `zzzz: ${oneWordMiss.stdout}${oneWordMiss.stderr}`)
  assert.ok(!oneWordMiss.stdout.includes(HINT), `phrase hint on a one-word miss: ${oneWordMiss.stdout}`)
  // A first word that names a verb is still the verb: the words never reach the dispatch.
  refused(['next', 'foo'], 'unrecognised argument(s) on `next`: foo', 'next foo')
  const help = cli(['help'])
  ok(help, 'help')
  assert.match(help.stdout, /several words are matched as ONE phrase, in order, joined by a single space/, help.stdout)
})

/** Every file under the scratch root (corpus, index, the fake HOME registry) with its content: any write changes this. */
const corpusSnapshot = () => Object.fromEntries(
  fs.readdirSync(T, { recursive: true }).map((rel) => path.join(T, rel)).filter((p) => fs.statSync(p).isFile())
    .map((p) => [p, fs.readFileSync(p, 'utf8')]),
)

test('TRDD-YTMZIMXM box 44: <verb> --help and <verb> -h on every strict verb print its usage, exit 0 and write nothing', () => {
  // Before the fix every one exited 2 (`--help` refused as an unknown option or stray token, `-h` read AS the <id>),
  // except `archive -h`, which exited 1 after looking up a card called "-h".
  for (const verb of ['edit', 'new', 'move', 'set', 'append', 'check-box', 'archive']) {
    for (const flag of ['--help', '-h']) {
      const before = corpusSnapshot()
      const r = cli([verb, flag])
      ok(r, `${verb} ${flag}`)
      assert.ok(r.stdout.startsWith(`usage: ${DIST} ${verb} `), `${verb} ${flag}: ${r.stdout}`)
      assert.equal(r.stderr, '', `${verb} ${flag}: ${r.stderr}`)
      assert.deepEqual(corpusSnapshot(), before, `${verb} ${flag}: asking for help wrote to the corpus`)
    }
  }
  // ONE usage source: the line `move --help` prints is the line the arity refusal prints.
  const usage = cli(['move', '--help']).stdout.trim().replace(/^usage: /, '')
  assert.ok(cli(['move', 'AAAA1111']).stderr.includes(`— usage: ${usage}`), 'help and refusal usage lines differ')
  // A help token in a value slot is help too (the decision of 2026-12-26); only behind -- is it a value.
})

test('TRDD-YTMZIMXM box 45: a search miss under --porcelain prints nothing on stdout and still exits 1', () => {
  for (const args of [['--porcelain', 'zzzqqq'], ['--porcelain', 'zzzz', 'probe']]) {
    const r = cli(args)
    assert.equal(r.status, 1, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, '', `${args.join(' ')}: a porcelain miss printed prose on stdout`)
  }
  // Control: the human miss still says so.
  assert.ok(cli(['zzzqqq']).stdout.includes('no TRDD matches /zzzqqq/i'), 'the non-porcelain miss line is gone')
})

test('TRDD-YTMZIMXM box 46: help says a -- search word is never searched, names both arms, and [-]-no-bump really searches', () => {
  const help = cli(['help'])
  ok(help, 'help')
  const flat = help.stdout.replace(/\s+/g, ' ')
  assert.ok(flat.includes('a word starting with -- is never searched: a global flag (--porcelain, --limit,'), help.stdout)
  assert.ok(flat.includes('is taken as that flag, and any other is refused (exit 2)'), help.stdout)
  assert.ok(help.stdout.includes('"[-]-no-bump"'), help.stdout)
  // DASH1111's title holds both words, so a run that SEARCHED either one would print it.
  fs.writeFileSync(fileOf('DASH1111'), card('DASH1111').replace('title: positional probe', 'title: uses --no-bump and --strict probe'))
  // Arm 1 — any other -- word is refused (exit 2), never searched: unknown to every verb, or owned by another verb, which it names.
  for (const [args, why] of [[['--no-bump'], /--no-bump belongs to /], [['probe', '--no-bump'], /--no-bump belongs to /], [['probe', '--strict'], /--strict belongs to /],
    [['probe', '--zzz'], /unknown option --zzz/]]) {
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, why, args.join(' '))
    assert.ok(!r.stdout.includes('DASH1111'), `${args.join(' ')} searched: ${r.stdout}`)
  }
  // Arm 2 — a global flag is taken as that flag: --porcelain turns the search into TAB rows.
  const p = cli(['probe', '--porcelain'])
  ok(p, 'probe --porcelain')
  assert.match(p.stdout, /\tDASH1111\t/, p.stdout)
  // The workaround the help names must pass the stray-switch refusal and find a card mentioning --no-bump.
  const r = cli(['[-]-no-bump'])
  ok(r, '[-]-no-bump')
  assert.ok(r.stdout.includes('DASH1111'), r.stdout)
})

test('TRDD-YRUHOPQ9: general help gives the supported one-card repair usage', () => {
  const help = cli(['help'])
  ok(help, 'help')
  assert.equal(help.stdout.includes('yarn trdd:fix'), false, 'general help advertises an unavailable batch script')
  const fixHelp = cli(['fix', '--help'])
  ok(fixHelp, 'fix --help')
  const usage = fixHelp.stdout.trim().replace(/^usage: /, '')
  assert.ok(usage.startsWith(DIST + ' fix <id> '), 'repair usage must name a target')
  assert.ok(help.stdout.includes(usage), 'general help omits the supported repair syntax')
})

test('TRDD-YTMZIMXM: fix and index-verify answer <verb> --help / -h with their usage, exit 0 and write nothing', () => {
  // Before: `fix --help` and `index-verify --help` exited 2, `index-verify -h` exited 2, and `fix -h` looked up a card
  // called "-h" and exited 1 — the `archive -h` failure box 44 fixed for the strict verbs.
  for (const verb of ['fix', 'index-verify']) {
    for (const flag of ['--help', '-h']) {
      const before = corpusSnapshot()
      const r = cli([verb, flag])
      ok(r, `${verb} ${flag}`)
      assert.ok(r.stdout.startsWith(`usage: ${DIST} ${verb} `), `${verb} ${flag}: ${r.stdout}`)
      assert.equal(r.stderr, '', `${verb} ${flag}: ${r.stderr}`)
      assert.deepEqual(corpusSnapshot(), before, `${verb} ${flag}: asking for help wrote to the corpus`)
    }
  }
  // ONE usage source per verb: the line --help prints is the line the arity refusal prints.
  const fixUsage = cli(['fix', '--help']).stdout.trim().replace(/^usage: /, '')
  assert.ok(cli(['fix', 'AAAA1111', 'BBBB2222']).stderr.includes(`— usage: ${fixUsage}`), 'fix help and refusal usage differ')
  const ivUsage = cli(['index-verify', '--help']).stdout.trim().replace(/^usage: /, '')
  assert.ok(cli(['index-verify', 'extra']).stderr.includes(`— usage: ${ivUsage}`), 'index-verify help and refusal usage differ')
})

test('TRDD-YTMZIMXM: new --help lists --column, which new honours as the starting column', () => {
  assert.ok(cli(['new', '--help']).stdout.includes('[--column C]'), 'new --help omits --column')
  const args = ['new', '--title', 'column probe', '--task-type', 'feature', '--column', 'todo', '--author', 'user']
  // TRDD-TJODVJQR: a column past the entry columns is refused unless the skip is allowed with a reason.
  for (const extra of [[], ['--allow-skip'], ['--reason', 'why']]) {
    const refused = cli([...args, ...extra])
    assert.equal(refused.status, 2, `${extra.join(' ')}: ${refused.stdout}${refused.stderr}`)
    assert.match(refused.stderr, /refusing to create/)
  }
  const stray = cli(['new', '--title', 'column probe', '--task-type', 'feature', '--author', 'user', '--allow-skip'])
  assert.equal(stray.status, 2, `${stray.stdout}${stray.stderr}`)
  assert.match(stray.stderr, /apply only with a --column/)
  const twoLines = cli([...args, '--allow-skip', '--reason', 'one\n## Done when'])
  assert.equal(twoLines.status, 2, `${twoLines.stdout}${twoLines.stderr}`)
  assert.match(twoLines.stderr, /must be one line/)
  const audit = cli(['new', '--title', 'audit probe', '--task-type', 'audit', '--column', 'live_auditing', '--author', 'user'])
  ok(audit, 'an audit card enters at live_auditing')
  const proposal = cli([...args, '--min-approval', 'manager', '--allow-skip', '--reason', 'probe'])
  ok(proposal, 'a proposal keeps column proposal')
  assert.match(proposal.stdout, /column=proposal/, proposal.stdout)
  const proposed = /(\S+\.md)/.exec(proposal.stdout)[1]
  assert.doesNotMatch(fs.readFileSync(path.resolve(proposed), 'utf8'), /skipping the entry columns/)
  const r = cli([...args, '--allow-skip', '--reason', 'probe of the override'])
  ok(r, 'new --column todo with the override')
  assert.match(r.stdout, /column=todo/, r.stdout)
  const file = /(\S+\.md)/.exec(r.stdout)[1]
  assert.match(fs.readFileSync(path.resolve(file), 'utf8'), /created in column todo by user, skipping the entry columns\. probe of the override\./)
})

test('TRDD-4A7C2Z8B: fix --path finds the card through a symlinked spelling of its path, on either side', () => {
  // Before the fix both sides went through path.resolve, a spelling compare: the same card given through a
  // symlink (on macOS, /tmp vs /private/tmp) was "no TRDD at path" and exit 1.
  const link = path.join(T, 'link')
  fs.symlinkSync(path.join(T, 'proj'), link)
  const linked = path.join(link, 'design', 'tasks', path.basename(fileOf('AAAA1111')))
  assert.notEqual(fs.realpathSync.native(linked), linked, 'precondition: the linked spelling must differ from its realpath')
  const viaLinkedPath = cli(['fix', '--path', linked, '--dry-run'])
  ok(viaLinkedPath, 'fix --path <symlinked spelling>')
  assert.match(viaLinkedPath.stdout, /WOULD REPAIR 1 file\(s\):\n\n {2}AAAA1111 /, viaLinkedPath.stdout)
  // The other side: the corpus named through the link, the card through its plain spelling.
  const r = spawnSync(NODE, [DIST, '--design-dir', path.join(link, 'design'), 'fix', '--path', fileOf('AAAA1111'), '--dry-run'],
    { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.equal(r.status, 0, `fix with a symlinked --design-dir: ${r.stdout}${r.stderr}`)
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  assert.match(r.stdout.replace(/\x1b\[[0-9;]*m/g, ''), /WOULD REPAIR 1 file\(s\):\n\n {2}AAAA1111 /, r.stdout)
  // A path that does not exist is still "no TRDD at path", exit 1.
  const missing = cli(['fix', '--path', path.join(DD, 'tasks', 'nope.md'), '--dry-run'])
  assert.equal(missing.status, 1, `${missing.stdout}${missing.stderr}`)
  assert.ok(missing.stdout.includes('no TRDD at path'), missing.stdout)
})

test('TRDD-6FV4PY3I: every write verb refuses --design-body and --no-design-body with exit 2, naming both, and writes nothing', () => {
  // Before the fix new, move, set, append, check-box and archive stripped the flag and ran: move, append and
  // check-box wrote and exited 0. Every args list here succeeds WITHOUT the flag, so only the refusal can stop it.
  const writes = [
    ['edit', 'AAAA1111', '--at-line', '3', '--expect', 'title: positional probe', '--replace', 'title: edited'],
    ['new', '--title', 'body probe', '--task-type', 'feature', '--author', 'user'],
    ['move', 'AAAA1111', 'approval'],
    ['set', 'AAAA1111', 'assignee', 'user'],
    ['append', 'AAAA1111', '## Notes', 'appended'],
    ['check-box', 'AAAA1111', '1'],
    ['archive', 'BBBB2222', '--as', 'cancelled', '--approver', 'user', '--reason', 'probe'],
    ['fix', 'AAAA1111'],
    ['index-verify', '--repair'],
  ]
  for (const args of writes) {
    for (const flag of ['--design-body', '--no-design-body']) {
      const before = corpusSnapshot()
      const r = cli([flag, ...args])
      const label = `${flag} ${args.join(' ')}`
      assert.equal(r.status, 2, `${label}: ${r.stdout}${r.stderr}`)
      assert.ok(r.stderr.includes(`trddgrep: ${flag} `) && r.stderr.includes(`\`${args[0]}\``), `${label}: ${r.stderr}`)
      assert.deepEqual(corpusSnapshot(), before, `${label}: a refused write verb wrote`)
    }
  }
})

test('TRDD-KHR08EBL: a card blocked on nothing cannot be made by set, and stays editable when it is there already', () => {
  const park = (id, blockedBy) => fs.writeFileSync(fileOf(id), read(id).replace('column: backburner', 'column: blocked')
    .replace('blocked-by: []', `blocked-by: [${blockedBy}]`).replace('created-by: main', 'created-by: main\npre-block-column: backburner'))
  park('AAAA1111', 'CCCC3333')
  park('BBBB2222', 'CCCC3333')
  for (const value of ['', '[]']) {
    const before = read('AAAA1111')
    assert.equal(cli(['set', 'AAAA1111', 'blocked-by', value]).status, 2)
    assert.equal(read('AAAA1111'), before, `set blocked-by ${JSON.stringify(value)}: a refused set wrote`)
  }
  // The sanctioned way out still works and leaves no blocker behind.
  ok(cli(['move', 'BBBB2222', 'backburner', '--clear-blocker']), 'move --clear-blocker')
  assert.match(read('BBBB2222'), /^column: backburner$/m)
  assert.match(read('BBBB2222'), /^blocked-by: \[\]$/m)
  // A card ALREADY blocked on nothing stays editable: the gate refuses introducing the empty blocker, never an unrelated write.
  park('CCCC3333', '')
  ok(cli(['set', 'CCCC3333', 'title', 'x']), 'set title on a card already blocked with blocked-by: []')
  // Found by id, not by the exact renamed filename (TRDD-KHR08EBL): the slug rule may change, the id and title may not.
  const renamed = fs.readdirSync(path.join(DD, 'tasks')).filter((n) => n.includes('-CCCC3333-'))
  assert.equal(renamed.length, 1, renamed.join(', '))
  assert.match(fs.readFileSync(path.join(DD, 'tasks', renamed[0]), 'utf8'), /^title: x$/m)
})

test('new --column blocked exits 2 before writing anything, naming --depends-on', () => {
  const before = corpusSnapshot()
  const args = ['new', '--title', 'born blocked', '--task-type', 'feature', '--author', 'user']
  const r = cli([...args, '--column', 'blocked'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.ok(r.stderr.includes('--depends-on'), r.stderr)
  // The discriminator against the post-write gate, which also exits 2 and leaves no file: it writes first.
  assert.ok(!r.stderr.includes('created and REMOVED'), r.stderr)
  assert.deepEqual(corpusSnapshot(), before)
  ok(cli(args), 'new without --column blocked')
})

test("TRDD-KG9AJOQ2: new saves an unchecked checklist before the task boundary", () => {
  const example = ["## Task", "Keep this wording.", "", "```markdown", "## Acceptance", "```"].join("\n")
  const items = "- [ ] Check the result\r\n\r\n* [ ] Review the change"
  const before = corpusSnapshot()
  for (const [title, boundary] of [["checklist approval", "## Approval log"], ["checklist design", "<!-- @trdd:design-body -->"]]) {
    const body = `${example}\n${boundary}\nExisting content.`
    const r = cli(["--no-index", "new", "--title", title, "--task-type", "feature", "--author", "user", "--body", body, "--acceptance", items])
    ok(r, title)
    const suffix = `-${title.replace(" ", "-")}.md`
    const added = Object.entries(corpusSnapshot()).filter(([file]) => !(file in before) && file.endsWith(suffix))
    assert.equal(added.length, 1, title)
    assert.ok(added[0][1].includes(`${example}\n\n## Acceptance\n\n- [ ] Check the result\n* [ ] Review the change\n\n${boundary}`), title)
    assert.ok(added[0][1].includes("Existing content."), title)
  }
})

test("TRDD-KG9AJOQ2: new refuses invalid checklist input without leaving a card", () => {
  const cards = () => Object.fromEntries(Object.entries(corpusSnapshot()).filter(([file]) => file.endsWith(".md")))
  const before = cards()
  const args = ["--no-index", "new", "--title", "invalid checklist", "--task-type", "feature", "--author", "user"]
  for (const [items, body, message] of [
    ["- [x] Already checked", "## Task\nExample", "needs unchecked Markdown checklist items"],
    ["- [ ]   ", "## Task\nExample", "needs unchecked Markdown checklist items"],
    ["- [] Malformed", "## Task\nExample", "needs unchecked Markdown checklist items"],
    ["- [ ] Read the result", "## Acceptance\n- [ ] Prior item", "cannot be combined with an Acceptance heading"],
    ["- [ ] Read the result", "```markdown\n## Acceptance", "would be hidden inside a fenced block"],
  ]) {
    const r = cli([...args, "--body", body, "--acceptance", items])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.ok(r.stderr.includes(message), r.stderr)
    assert.deepEqual(cards(), before, message)
  }
})

// The verbs of each tool, written out: a verb that fell out of the table in the source is still asked for its help here.
const HELP_VERBS = {
  trddgrep: ['lint', 'validate', 'doctor', 'show', 'next', 'board', 'roots', 'why', 'unblocks', 'cat', 'env', 'index-verify', 'fix', 'edit', 'new',
    'move', 'set', 'append', 'check-box', 'archive'],
  prrdgrep: ['list', 'show', 'edit', 'lint', 'validate', 'env', 'init', 'add', 'set', 'promote', 'demote'],
  specgrep: ['list', 'show', 'edit', 'lint', 'validate', 'env'],
}
const toolBin = (tool) => path.join(ROOT, 'bin', 'lib', `${tool}.mjs`)
/** One of the three tools over the scratch corpus; the USER corpus and HOME are scratch too. */
function toolRun(tool, args, designDir = DD) {
  return spawnSync(NODE, [toolBin(tool), '--design-dir', designDir, ...args], {
    encoding: 'utf8', cwd: T, env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
}

test('TRDD-YTMZIMXM: -h or --help anywhere behind a verb prints the usage of that verb, exits 0 and writes nothing', () => {
  const missing = path.join(T, 'nowhere', 'design')
  for (const [tool, verbs] of Object.entries(HELP_VERBS)) {
    for (const verb of verbs) {
      for (const [rest, designDir] of [[['-h']], [['--help'], missing], [['AAAA1111', 'x', '-h']], [['--no-such-option', '--help']]]) {
        const label = `${tool} ${verb} ${rest.join(' ')}`
        const before = corpusSnapshot()
        const r = toolRun(tool, [verb, ...rest], designDir)
        ok(r, label)
        assert.ok(r.stdout.startsWith(`usage: ${toolBin(tool)} ${verb}`), `${label}: ${r.stdout}`)
        assert.equal(r.stderr, '', `${label}: ${r.stderr}`)
        assert.deepEqual(corpusSnapshot(), before, `${label}: asking for help wrote`)
      }
    }
  }
})

test('TRDD-YTMZIMXM: -h and --help that are the value of an option, or stand behind --, ask for no help', () => {
  ok(cli(['set', 'AAAA1111', 'repo', '--', '--help']), 'set <id> <field> -- --help')
  assert.match(read('AAAA1111'), /^repo: --help$/m, 'the literal value --help was not written')
  const moved = cli(['move', 'BBBB2222', 'approval', '--reason', '-h'])
  ok(moved, 'move --reason -h')
  assert.ok(!moved.stdout.startsWith('usage:'), moved.stdout)
  assert.match(read('BBBB2222'), /^column: approval$/m)
  const marked = cli(['show', '--', '-h'])
  assert.equal(marked.status, 1, `show -- -h: ${marked.stdout}${marked.stderr}`)
  const stale = cli(['edit', 'AAAA1111', '--at-line', '3', '--expect', '-h', '--replace', 'x'])
  assert.equal(stale.status, 2, `--expect -h: ${stale.stdout}${stale.stderr}`)
  assert.match(stale.stderr, /STALE/)
  // In front of the verb, -h asks for the help of the whole tool.
  assert.equal(cli(['-h', 'show']).stdout, cli(['help']).stdout)
})

test('TRDD-YTMZIMXM: trddgrep help prints the help beside an option of another verb, and still refuses an unknown option', () => {
  const plain = cli(['help'])
  ok(plain, 'help')
  for (const extra of [['--json'], ['--porcelain'], ['--title', 'x'], ['--path', 'x'], ['--no-bump'], ['--approver', 'user'],
    ['--min-severity', 'error'], ['--design-body', '--no-design-body'], ['--limit=abc'], ['--strict']]) {
    const r = cli(['help', ...extra])
    ok(r, `help ${extra.join(' ')}`)
    assert.equal(r.stdout, plain.stdout, `help ${extra.join(' ')}`)
  }
  const unknown = cli(['help', '--zzz'])
  assert.equal(unknown.status, 2, unknown.stdout + unknown.stderr)
})

test('TRDD-YTMZIMXM: a search refuses --min-severity and --rule and searches nothing', () => {
  for (const [args, option] of [[['probe', '--min-severity', 'error'], '--min-severity'], [['probe', '--rule', 'TITLE-COLON'], '--rule'],
    [['--key-phrase', 'x', '--rule=TITLE-COLON'], '--rule']]) {
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, '', `${args.join(' ')} searched: ${r.stdout}`)
    assert.ok(r.stderr.includes(`${option} belongs to lint, validate and doctor, not to a search`), r.stderr)
  }
})

test('TRDD-YTMZIMXM: the refusal of an option that another verb has names that verb', () => {
  for (const [args, message] of [
    [['probe', '--strict'], 'could not run — --strict belongs to lint, validate and doctor, not to a search'],
    [['probe', '--no-bump'], 'could not run — --no-bump belongs to edit, set, append and check-box, not to a search'],
    [['show', 'AAAA1111', '--title', 'x'], 'could not run — --title belongs to new, not to `show`'],
    [['move', 'AAAA1111', 'approval', '--dry-run'], 'unrecognised option --dry-run on `move` (it belongs to fix)'],
  ]) {
    const before = read('AAAA1111')
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.includes(message), `${args.join(' ')}: ${r.stderr}`)
    assert.equal(read('AAAA1111'), before, `${args.join(' ')} wrote`)
  }
})

/** The table that the parsers of the tools read, built as scripts/build.mjs builds it. */
async function verbTables() {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'verb-options.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'pillar', 'verb-options.ts')], outfile: out,
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
  })
  const { TRDD_VERBS, pillarVerbs } = await import(pathToFileURL(out).href)
  return { trddgrep: TRDD_VERBS, prrdgrep: pillarVerbs('prrd'), specgrep: pillarVerbs('spec') }
}

test('TRDD-YTMZIMXM: the usage of every verb names exactly the options that its parser reads', async () => {
  for (const [tool, table] of Object.entries(await verbTables())) {
    assert.deepEqual([...table.keys()].sort(), [...HELP_VERBS[tool]].sort(), tool)
    for (const [verb, o] of table) {
      const r = toolRun(tool, [verb, '--help'])
      ok(r, `${tool} ${verb} --help`)
      // The launcher path is cut first, so that a folder name with `--` in it is not read as an option.
      const named = [...new Set(r.stdout.replaceAll(toolBin(tool), '').match(/--[a-z][a-z-]*/g) ?? [])].sort()
      assert.deepEqual(named, [...new Set([...o.switches, ...o.valued, ...o.global])].sort(), `${tool} ${verb}: ${r.stdout}`)
    }
  }
})

test('TRDD-YTMZIMXM: no verb refuses an option that its usage names', async () => {
  // A value that the option itself accepts, so that only the ownership of the option is judged.
  const VALUES = { '--min-severity': 'error', '--rule': 'TITLE-COLON', '--limit': '1', '--column': 'dev', '--at-line': '3', '--scope': 'project', '--meta': 'a:b', '--path': 'x' }
  const NOT_AN_OPTION_OF_THE_VERB = /unknown option|unrecognised option|unrecognised argument|applies only to|apply only to|belongs to|has no meaning/
  for (const [tool, table] of Object.entries(await verbTables())) {
    for (const [verb, o] of table) {
      // --json of `prrdgrep validate` belongs to its form with a card.
      const words = tool === 'prrdgrep' && verb === 'validate' ? ['AAAA1111'] : []
      const named = [...o.switches, ...o.valued, ...o.global].map((option) => (o.valued.includes(option) || Object.hasOwn(VALUES, option) ? [option, VALUES[option] ?? 'x'] : [option]))
      for (const extra of named) {
        const r = toolRun(tool, [verb, ...words, ...extra])
        assert.doesNotMatch(r.stderr, NOT_AN_OPTION_OF_THE_VERB, `${tool} ${verb} ${extra.join(' ')}: ${r.stderr}`)
      }
    }
  }
})

// TRDD-XHYXGIJK: an option that the verb does not use was taken off the line and dropped, so a mistyped call answered another question.
test('every option that the table does not give to a verb is refused with exit 2 and the verbs that have it, in all three tools', async () => {
  const tables = await verbTables()
  const VALUES = { '--min-severity': 'error', '--rule': 'TITLE-COLON', '--limit': '1', '--column': 'dev', '--at-line': '3', '--scope': 'project', '--meta': 'a:b', '--path': 'x', '--key-phrase': 'x', '--expect': 'x', '--replace': 'y' }
  const VALUED = new Set(Object.values(tables).flatMap((table) => [...table.values()].flatMap((o) => o.valued)).concat(Object.keys(VALUES)))
  const every = [...new Set([...Object.values(tables).flatMap((table) => [...table.values()].flatMap((o) => [...o.switches, ...o.valued, ...o.global])), '--key-phrase'])].sort()
  // The words a verb needs before its options are judged, so that a missing word is not what is refused.
  const WORDS = {
    trddgrep: { show: ['AAAA1111'], why: ['AAAA1111'], unblocks: ['AAAA1111'], cat: ['AAAA1111'], fix: ['AAAA1111'], edit: ['AAAA1111'], new: ['--title', 't', '--task-type', 'docs'], move: ['AAAA1111', 'approval'], set: ['AAAA1111', 'priority', '1'], append: ['AAAA1111', 'Notes', 'x'], 'check-box': ['AAAA1111', '1'], archive: ['AAAA1111'] },
    prrdgrep: { show: ['S1.1'], edit: ['S1.1'], set: ['S1.1', 'k', 'v'], add: ['silver', 'x'], promote: ['1'], demote: ['1'] },
    specgrep: { show: ['PROBE-01'], edit: ['PROBE-01'] },
  }
  const snapshot = () => IDS.map(read)
  const before = snapshot()
  const calls = []
  for (const [tool, table] of Object.entries(tables)) {
    for (const [verb, o] of table) {
      const own = new Set([...o.switches, ...o.valued, ...o.global])
      for (const option of every) {
        if (own.has(option)) continue
        const words = WORDS[tool][verb] ?? []
        // An option that `new` has itself is not given twice.
        if (words.includes(option)) continue
        const owners = [...table].filter(([, has]) => [...has.switches, ...has.valued, ...has.global].includes(option)).map(([name]) => name)
        calls.push({ tool, verb, option, owners, args: [verb, ...words, ...(VALUED.has(option) ? [option, VALUES[option] ?? 'x'] : [option])] })
      }
    }
  }
  const run = ({ tool, args }) => new Promise((done) => {
    const p = spawn(NODE, [toolBin(tool), '--design-dir', DD, ...args], { cwd: T, env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' } })
    let err = ''
    p.stderr.on('data', (d) => { err += d })
    p.stdout.on('data', () => {})
    p.on('close', (status) => done({ status, err }))
  })
  const wrong = []
  let next = 0
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let call = calls[next++]; call; call = calls[next++]) {
      const r = await run(call)
      // The verbs that have it, each named; --key-phrase is a search of its own and belongs to no verb.
      const unnamed = call.option === '--key-phrase' ? [] : call.owners.filter((name) => !new RegExp(`(^|[^a-z-])${name}([^a-z-]|$)`).test(r.err.split(' — see ')[0]))
      if (r.status !== 2 || unnamed.length > 0) wrong.push(`${call.tool} ${call.args.join(' ')}: exit ${r.status}, ${r.err.trim().split('\n')[0]}`)
    }
  }))
  assert.deepEqual(wrong.sort(), [], `${wrong.length} of ${calls.length} calls`)
  assert.deepEqual(snapshot(), before, 'a refused call wrote')
})
