// TRDD-AQZJL7AV (Emasoft/3-pillars-tasks-management#35): `trddgrep lint` can show every finding. A per-rule cap (default 6, `--limit N`, `--limit 0` = all),
// an uncut header, the message on an entry whose message differs from the header, and `--porcelain` TAB rows. Runs the BUILT CLI (bin/lib/trddgrep.mjs)
// over a scratch corpus under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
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
let T, DD

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

/** A card that has an assignee but no min-approval-requirement and no created-by: it raises META-MISSING twice, once per missing field, with two different messages. */
function putCard(id) {
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  const lines = [
    '---', `trdd-id: ${id}`, `title: fixture ${id}`, 'column: backburner', 'status: tasked',
    'created: 2026-11-29T12:00:00+0100', 'updated: 2026-11-29T12:00:00+0100', 'current-owner: user', 'assignee: user', 'task-type: bugfix',
    '---', '', `# fixture ${id}`, '',
  ]
  fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261129_120000+0100-${id}-fixture.md`), lines.join('\n'))
}

/** The ENTRY lines of the lint text view (those that start with the middle dot). */
const entryLines = (stdout) => stdout.split('\n').filter((l) => l.startsWith('      · '))

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'lint-limit-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const id of ['LA000001', 'LA000002', 'LA000003', 'LA000004']) putCard(id)
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
})

test('the default view keeps 6 entries per rule and says how many it hid and how to see them', () => {
  const r = cli(['lint', '--rule', 'META-MISSING'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.match(r.stdout, /META-MISSING ×8/, r.stdout)
  assert.equal(entryLines(r.stdout).length, 6, r.stdout)
  assert.ok(r.stdout.includes('… and 2 more (--limit 0 shows all)'), r.stdout)
})

test('--limit 0 shows all 8 entries and no more-line', () => {
  const r = cli(['lint', '--rule', 'META-MISSING', '--limit', '0'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(entryLines(r.stdout).length, 8, r.stdout)
  assert.ok(!r.stdout.includes('more'), r.stdout)
})

test('--limit 3 shows 3 entries and … and 5 more', () => {
  const r = cli(['lint', '--rule', 'META-MISSING', '--limit', '3'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(entryLines(r.stdout).length, 3, r.stdout)
  assert.ok(r.stdout.includes('… and 5 more (--limit 0 shows all)'), r.stdout)
})

test('--porcelain prints one TAB row of 5 fields per finding, no grouping and no summary line', () => {
  const r = cli(['lint', '--rule', 'META-MISSING', '--porcelain'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  const rows = r.stdout.split('\n').filter((l) => l !== '')
  assert.equal(rows.length, 8, r.stdout)
  for (const row of rows) {
    const fields = row.split('\t')
    assert.equal(fields.length, 5, row)
    assert.equal(fields[0], 'WARN', row)
    assert.equal(fields[1], 'META-MISSING', row)
  }
  assert.ok(!r.stdout.includes('scanned') && !r.stdout.includes('more'), r.stdout)
})

test('--porcelain keeps lint exit code: --strict turns the warnings into exit 1, a clean filter prints nothing and exits 0', () => {
  assert.equal(cli(['lint', '--rule', 'META-MISSING', '--porcelain', '--strict']).status, 1)
  const clean = cli(['lint', '--rule', 'TITLE-MISSING', '--porcelain'])
  assert.equal(clean.status, 0, `${clean.stdout}${clean.stderr}`)
  assert.equal(clean.stdout, '')
})

test('an entry whose message differs from the header prints its own message; an entry equal to the header does not', () => {
  const rows = cli(['lint', '--rule', 'META-MISSING', '--porcelain']).stdout.split('\n').filter((l) => l !== '').map((l) => l.split('\t'))
  const messages = new Set(rows.map((f) => f[4]))
  assert.equal(messages.size, 2, `two different messages expected: ${[...messages].join(' | ')}`)
  const r = cli(['lint', '--rule', 'META-MISSING', '--limit', '0'])
  const lines = r.stdout.split('\n')
  const header = lines[lines.findIndex((l) => l.includes('META-MISSING ×8')) + 1].trim()
  const other = [...messages].find((m) => m !== header)
  assert.ok(other, `the header ${header} must be one of the two messages`)
  const entries = entryLines(r.stdout)
  assert.equal(entries.filter((l) => l.includes(other)).length, 4, r.stdout)
  assert.equal(entries.filter((l) => l.includes(header)).length, 0, 'an entry equal to the header must not repeat it')
})

test('the header is the whole first message, not cut at 150 characters', () => {
  const rows = cli(['lint', '--rule', 'META-MISSING', '--porcelain']).stdout.split('\n').filter((l) => l !== '').map((l) => l.split('\t'))
  const r = cli(['lint', '--rule', 'META-MISSING', '--limit', '0'])
  const lines = r.stdout.split('\n')
  const header = lines[lines.findIndex((l) => l.includes('META-MISSING ×8')) + 1].trim()
  assert.ok(rows.some((f) => f[4] === header), `the header must be a whole message of a finding: ${header}`)
  assert.ok(header.length > 150, `the fixture header must be longer than 150 characters, is ${header.length}: ${header}`)
})

test('--porcelain ignores --limit: --limit 2 still prints all 8 rows', () => {
  const r = cli(['lint', '--rule', 'META-MISSING', '--porcelain', '--limit', '2'])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(r.stdout.split('\n').filter((l) => l !== '').length, 8, r.stdout)
})

test('the usage line of a bad lint call names every option of lint', () => {
  const r = cli(['lint', 'AAAAAAAA', 'BBBBBBBB'])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.includes('usage: ' + DIST + ' lint [<id>] [--strict] [--min-severity warn|error] [--rule CODE[,CODE]] [--limit N] [--porcelain]'), r.stderr)
})
