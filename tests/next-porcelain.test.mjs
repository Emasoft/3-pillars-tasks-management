// TRDD-SD945Q0A: `next --porcelain` is the machine form of the ready queue, for the assignment mod of TRDD-8JXC8AJL.
// Before it, `next --porcelain` printed the human layout (ANSI colour, a header, titles cut to 54 characters), so a
// program could not read it. Now it prints one TAB line per workable card: path, id, column, zone, unblocks, title.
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
const LONG = 'a workable card whose title is far longer than sixty characters so a cut would show'
// [id, title, blocked-by]. Workable: NEXT0001 (unblocks 1), NEXT0003 (unblocks 2), NEXT0006 (unblocks 0).
const CARDS = [
  ['NEXT0001', LONG, []],
  ['NEXT0002', 'waits on one', ['NEXT0001']],
  ['NEXT0003', 'frees two', []],
  ['NEXT0004', 'waits on three', ['NEXT0003']],
  ['NEXT0005', 'waits on three too', ['NEXT0003']],
  ['NEXT0006', 'frees nothing', []],
]
// The ranked order: most unblocked first.
const WANT = [['NEXT0003', '2', 'frees two'], ['NEXT0001', '1', LONG], ['NEXT0006', '0', 'frees nothing']]
let T, DD

const file = (id) => path.join(DD, 'tasks', `TRDD-20261119_100000+0100-${id}-probe.md`)
function card(id, title, blockedBy) {
  return [
    '---', `trdd-id: ${id}`, `title: ${title}`, 'column: todo', 'status: tasked',
    'created: 2026-11-19T10:00:00+0100', 'updated: 2026-11-19T10:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'parent-trdd: null', 'npt: []', 'eht: []', `blocked-by: [${blockedBy.join(', ')}]`, 'implementation-commits: []',
    'created-by: main', '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [ ] one', '',
  ].join('\n')
}
/** Raw output: NO_COLOR is deliberately not set, so a colour code leaking into --porcelain is caught. */
function cli(args) {
  return spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T } })
}
const lines = (stdout) => stdout.split('\n').filter((l) => l !== '')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'next-porcelain-'))
  DD = path.join(T, 'proj', 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  for (const [id, title, by] of CARDS) fs.writeFileSync(file(id), card(id, title, by))
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// TRDD-MQP1HTX3: a first saved draft creates a design folder with no TRDD. next then claimed that every open card waits.
test('a design folder that holds only a draft: next says that there is no TRDD, validate and lint exit 2', () => {
  const drafts = path.join(T, 'drafts', 'design')
  fs.mkdirSync(path.join(drafts, 'requirements-drafts'), { recursive: true })
  fs.writeFileSync(path.join(drafts, 'requirements-drafts', 'idea.md'), '# a draft\n')
  const run = (args) => spawnSync(NODE, [DIST, '--design-dir', drafts, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T } })
  const next = run(['next'])
  assert.equal(next.status, 0, next.stdout + next.stderr)
  assert.match(next.stdout, /there is no TRDD under /, next.stdout)
  assert.doesNotMatch(next.stdout, /waits on another/, next.stdout)
  for (const verb of ['validate', 'lint']) {
    const r = run([verb])
    assert.equal(r.status, 2, `${verb}: ${r.stdout}${r.stderr}`)
    assert.match(r.stderr, /scanned 0 TRDDs under /, `${verb}: ${r.stderr}`)
  }
  // TRDDs that are there and wait on nothing: closed ones, then a proposal beside them.
  const put = (zone, id, column) => {
    fs.mkdirSync(path.join(drafts, zone), { recursive: true })
    fs.writeFileSync(path.join(drafts, zone, `TRDD-20261226_120000+0100-${id}-probe.md`), `---\ntrdd-id: ${id}\ntitle: probe\ncolumn: ${column}\n---\n\n# probe\n`)
  }
  put('archived', 'CLSD0001', 'complete')
  assert.match(run(['next', '--no-index']).stdout, /NOTHING IS READY — every TRDD is closed/)
  put('proposals', 'PROP0001', 'proposal')
  assert.match(run(['next', '--no-index']).stdout, /no open TRDD waits on another, and none of the 1 stands in a column that work is picked from/)
})
test('next --porcelain: one 6-field TAB line per workable card, no ESC byte, whole titles', () => {
  const r = cli(['next', '--porcelain'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(!r.stdout.includes('\x1b'), `ESC byte on stdout:\n${JSON.stringify(r.stdout)}`)
  const rows = lines(r.stdout).map((l) => l.split('\t'))
  assert.equal(rows.length, WANT.length, r.stdout)
  rows.forEach((f, i) => {
    const [id, unblocks, title] = WANT[i]
    assert.deepEqual(f.slice(1), [id, 'todo', 'tasks', unblocks, title], r.stdout)
    assert.ok(path.isAbsolute(f[0]), `path field of ${id} is not absolute`)
    // realpath on both sides: the OS temp dir may sit behind a symlink (macOS /var -> /private/var).
    assert.equal(fs.realpathSync(f[0]), fs.realpathSync(file(id)), `path field of ${id}`)
  })
  assert.ok(rows.some((f) => f[5] === LONG && LONG.length > 60), 'the long title is not printed whole')
})

test('next --porcelain --limit 0: every workable card, in the order of the text output', () => {
  const text = cli(['next', '--limit', '0'])
  assert.equal(text.status, 0, text.stdout + text.stderr)
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the text output prints, on purpose
  const textIds = [...text.stdout.replace(/\x1b\[[0-9;]*m/g, '').matchAll(/^\s+(NEXT\d{4})\s+P/gm)].map((m) => m[1])
  assert.deepEqual(textIds, WANT.map((w) => w[0]), text.stdout)
  const r = cli(['next', '--porcelain', '--limit', '0'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(lines(r.stdout).map((l) => l.split('\t')[1]), textIds, r.stdout)
})

test('next --porcelain --limit 1: one line, the top-ranked card', () => {
  const r = cli(['next', '--porcelain', '--limit', '1'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const got = lines(r.stdout)
  assert.equal(got.length, 1, r.stdout)
  assert.equal(got[0].split('\t')[1], WANT[0][0], r.stdout)
  // The cap is owed to the reader, but on stderr: stdout stays records only.
  assert.match(r.stderr, /… and 2 more \(--limit 0 for all\)/, r.stderr)
})

test('next --porcelain on an all-blocked corpus: nothing on stdout, the reason on stderr', () => {
  for (const [id] of CARDS) fs.rmSync(file(id))
  // A two-card cycle: neither is ready, so the queue is empty.
  fs.writeFileSync(file('LOOP0001'), card('LOOP0001', 'waits on two', ['LOOP0002']))
  fs.writeFileSync(file('LOOP0002'), card('LOOP0002', 'waits on one', ['LOOP0001']))
  const r = cli(['next', '--porcelain'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout, '', r.stdout)
  assert.match(r.stderr, /NOTHING IS READY/, r.stderr)
})

// TRDD-YTMZIMXM: why, unblocks and roots print prose, which a program would read as rows.
test('why, unblocks and roots refuse --porcelain, naming the verbs that have it', () => {
  for (const words of [['why', 'NEXT0002'], ['unblocks', 'NEXT0001'], ['roots']]) {
    for (const line of [['--porcelain', ...words], [...words, '--porcelain']]) {
      const r = cli(line)
      assert.equal(r.status, 2, `${line.join(' ')}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stdout, '', r.stdout)
      assert.ok(r.stderr.includes(`--porcelain has no meaning on \`${words[0]}\``), r.stderr)
      assert.ok(r.stderr.includes('it belongs to lint, validate, doctor, show, next, board and a search'), r.stderr)
    }
  }
})