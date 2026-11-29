// TRDD-A7S8L4AD (Emasoft/3-pillars-tasks-management#30): `trddgrep lint <id>` lints one card and exits on that card's
// findings alone. Runs the BUILT CLI (bin/lib/trddgrep.mjs) over a scratch corpus minted with `new`, under a fake HOME.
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
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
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
  assert.ok(r.stderr.includes('usage: trddgrep lint [<id>] [--strict]'), r.stderr)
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
    assert.ok(r.stderr.includes(`usage: trddgrep ${verb} [--strict]`), r.stderr)
  }
})
