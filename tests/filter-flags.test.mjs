// B1 (TRDD-HDJBEYKP): `lint`/`validate` --min-severity and --rule must refuse an unknown value (exit 2, valid values
// named) instead of filtering every finding away and reading a typo as a clean corpus. Positive controls pin that a
// valid value still filters exactly as before; the registry test pins LINT_RULE_CODES against the emission sites.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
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
const VERBS = ['lint', 'validate']
let T, DD

// AAAA1111 is valid apart from a STATUS-MISSING warn; BBBB2222 adds a COLUMN-UNKNOWN error. So the corpus carries
// exactly 1 error + 2 warns, and a filter that empties the result is visible against it.
function card(id, column) {
  return [
    '---', `trdd-id: ${id}`, 'title: filter probe', `column: ${column}`,
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // Strip ANSI: a defensive strip; trddgrep prints no colour to a pipe since TRDD-YTMZIMXM.
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  return { ...r, stdout: r.stdout.replace(/\x1b\[[0-9;]*m/g, '') }
}
const lines = (s) => s.split('\n').filter(Boolean)
const validCodesIn = (stderr) => stderr.split('valid codes (LINT_RULE_CODES in lib/trdd-doctor.ts): ')[1].trim().split(', ')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'filter-flags-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const [id, column] of [['AAAA1111', 'backburner'], ['BBBB2222', 'nonsense']]) {
    fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261023_130000+0200-${id}-probe.md`), card(id, column))
  }
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

for (const verb of VERBS) {
  test(`${verb} --min-severity: a prototype key, a wrong case or an unknown word exits 2 naming warn|error`, () => {
    for (const bad of ['toString', 'constructor', '__proto__', 'hasOwnProperty', 'ERROR', 'fatal']) {
      const r = cli([verb, '--min-severity', bad])
      assert.equal(r.status, 2, `${bad}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stderr, `trddgrep: --min-severity takes warn|error, not ${JSON.stringify(bad)}\n`, bad)
      assert.equal(r.stdout, '', bad)
    }
  })

  test(`${verb} --rule: an unknown code, alone or beside a valid one, exits 2 naming only the unknown and listing the valid codes`, () => {
    for (const [arg, unknown] of [['NO-SUCH-RULE', 'NO-SUCH-RULE'], ['COLUMN-UNKNOWN,BOGUS', 'BOGUS'], ['column-unknown', 'column-unknown'], ['BOGUS, COLUMN-UNKNOWN ,ALSO-BOGUS', 'BOGUS, ALSO-BOGUS']]) {
      const r = cli([verb, '--rule', arg])
      assert.equal(r.status, 2, `${arg}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stdout, '', arg)
      assert.match(r.stderr, new RegExp(`^trddgrep: --rule: unknown rule code\\(s\\) ${unknown} — valid codes `), arg)
      const valid = validCodesIn(r.stderr)
      for (const code of ['COLUMN-UNKNOWN', 'STATUS-MISSING', 'CREATED-MISSING', 'GRAPH-DANGLING-V1-SLUG']) assert.ok(valid.includes(code), `${arg}: ${code} not listed`)
      assert.deepEqual(valid, [...valid].sort(), arg)
    }
  })

  test(`${verb} --rule: an empty entry ("", A,,B, A,) exits 2 rather than being dropped`, () => {
    for (const arg of ['', 'COLUMN-UNKNOWN,,STATUS-MISSING', 'COLUMN-UNKNOWN,', ' , ']) {
      const r = cli([verb, '--rule', arg])
      assert.equal(r.status, 2, `${JSON.stringify(arg)}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stderr, `trddgrep: --rule takes a comma list of rule codes with no empty entry, not ${JSON.stringify(arg)}\n`)
      assert.equal(r.stdout, '')
    }
  })
}

test('validate positive controls: a valid --min-severity / --rule still filters exactly as before', () => {
  const rows = (r) => lines(r.stdout).map((l) => l.split('\t').slice(0, 3).join(' '))
  const all = cli(['validate'])
  assert.equal(all.status, 1)
  assert.deepEqual(rows(all), ['WARN STATUS-MISSING AAAA1111', 'ERROR COLUMN-UNKNOWN BBBB2222', 'WARN STATUS-MISSING BBBB2222'])
  assert.deepEqual(rows(cli(['validate', '--min-severity', 'warn'])), rows(all))
  const err = cli(['validate', '--min-severity', 'error'])
  assert.equal(err.status, 1, err.stderr)
  assert.deepEqual(rows(err), ['ERROR COLUMN-UNKNOWN BBBB2222'])
  const warn = cli(['validate', '--rule', 'STATUS-MISSING'])
  assert.equal(warn.status, 0, warn.stderr)
  assert.deepEqual(rows(warn), ['WARN STATUS-MISSING AAAA1111', 'WARN STATUS-MISSING BBBB2222'])
  const both = cli(['validate', '--rule', ' COLUMN-UNKNOWN , STATUS-MISSING'])
  assert.equal(both.status, 1, both.stderr)
  assert.deepEqual(rows(both), rows(all))
  // A valid code with no finding on this corpus is an honest empty answer, exit 0 — not a could-not-run.
  const none = cli(['validate', '--rule', 'TITLE-COLON'])
  assert.equal(none.status, 0, none.stderr)
  assert.equal(none.stdout, '')
  const combo = cli(['validate', '--rule', 'STATUS-MISSING', '--min-severity', 'error'])
  assert.equal(combo.status, 0, combo.stderr)
  assert.equal(combo.stdout, '')
})

test('lint (and its doctor alias) positive controls: a valid --min-severity / --rule still filters exactly as before', () => {
  for (const verb of ['lint', 'doctor']) {
    const err = cli([verb, '--min-severity', 'error'])
    assert.equal(err.status, 1, err.stderr)
    assert.match(err.stdout, /2 scanned · 1 error · 0 warn/)
    assert.match(err.stdout, /ERROR COLUMN-UNKNOWN ×1/)
    assert.doesNotMatch(err.stdout, /STATUS-MISSING/)
    const warn = cli([verb, '--rule', 'STATUS-MISSING'])
    assert.equal(warn.status, 0, warn.stderr)
    assert.match(warn.stdout, /2 scanned · 0 error · 2 warn/)
    assert.match(warn.stdout, /STATUS-MISSING ×2/)
    assert.doesNotMatch(warn.stdout, /COLUMN-UNKNOWN/)
    const none = cli([verb, '--rule', 'TITLE-COLON'])
    assert.equal(none.status, 0, none.stderr)
    assert.match(none.stdout, /✓ 2 TRDDs — no findings match the filter/)
    assert.equal(cli([verb, '--min-severity', 'toString']).status, 2, `${verb} alias must refuse too`)
  }
})

test('LINT_RULE_CODES is exactly the set of codes trdd-doctor.ts emits (literal sites + the two computed families)', () => {
  const doctor = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'trdd-doctor.ts'), 'utf8')
  const graph = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'trdd-graph.ts'), 'utf8')
  // Every `rule:` property in the file is a literal code or one of the two helper calls; anything else is an
  // emission site this test (and the registry) would not see.
  const ruleProps = [...doctor.matchAll(/^\s*rule: (.+?),?$/gm)].map((m) => m[1])
  const literal = /^'([A-Z0-9-]+)'$/
  const other = ruleProps.filter((v) => !literal.test(v) && v !== 'LintRuleCode')
  assert.deepEqual(other.sort(), ['dateMissingRule(req)', 'graphRuleCode(v.kind)'])
  const kindsBlock = graph.match(/export const VIOLATION_KINDS = \[([\s\S]*?)\] as const/)[1]
  const kinds = [...kindsBlock.matchAll(/'([A-Za-z0-9]+)'/g)].map((m) => m[1])
  assert.ok(kinds.length >= 19, `parsed only ${kinds.length} violation kinds`)
  const expected = new Set([
    ...ruleProps.filter((v) => literal.test(v)).map((v) => v.match(literal)[1]),
    'CREATED-MISSING', 'UPDATED-MISSING',
    ...kinds.map((k) => `GRAPH-${k.replace(/([A-Z])/g, '-$1').toUpperCase()}`),
  ])
  const r = cli(['lint', '--rule', 'NO-SUCH-RULE'])
  assert.equal(r.status, 2, r.stderr)
  assert.deepEqual(validCodesIn(r.stderr), [...expected].sort())
})
