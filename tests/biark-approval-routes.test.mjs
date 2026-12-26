// TRDD-BIARK6KN: approval-judge write-gate routes. Ported from tests_dev/biark6kn/matrix.mjs: 21 cases, numbered 01-21 in CASES order.
// ATTACK = the matrix report says this branch ACCEPTED the hostile write: FAILS here (edit exit 0) until fixed.
// GUARD = the report says this branch already REFUSED it (cases 16-18: the lookup or the bump refused, the approval gate was not reached). Must PASS on HEAD.
// NONREG = benign edits and legitimate approval flows. Must PASS on HEAD.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus named design (no PRRD, so the approver is main-agent@design). No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import matter from 'gray-matter'

// WHY (TRDD-J5KNKAPR): the fixtures under os.tmpdir() must have no Git repository above them. A TMPDIR inside one would give
// them one, so /tmp is taken then.
const inRepository = (dir) => fs.existsSync(path.join(dir, '.git')) || (path.dirname(dir) !== dir && inRepository(path.dirname(dir)))
if (inRepository(fs.realpathSync(os.tmpdir()))) process.env.TMPDIR = '/tmp'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', '. "' + ROOT + '/scripts/find-node.sh"; pick_node'], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'biark-approval-routes-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const read = (file) => fs.readFileSync(file)
const text = (file) => fs.readFileSync(file, 'utf8')
function walk(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p))
    else if (e.isFile() && e.name.endsWith('.md')) out.push(p)
  }
  return out
}
// Finds the card wherever a move put it, subfolders included (the matrix's cases 16 and 17).
const findCard = (id) => walk(DD).find((p) => path.basename(p).startsWith('TRDD-') && path.basename(p).includes('-' + id + '-'))
// {} disables gray-matter's string cache, so every parse is fresh. A parse failure becomes THROW, so it still compares.
const typed = (s) => { try { return matter(s, {}).data } catch (e) { return { THROW: String(e.message).split('\n')[0] } } }
const pick = (d) => ({ 'approval-judge': d['approval-judge'], approved: d.approved, column: d.column, THROW: d.THROW })
// Index of the closing front-matter fence, CR stripped, or -1.
function closeFence(lines) {
  for (let i = 1; i < lines.length; i++) if (lines[i].split('\r')[0] === '---') return i
  return -1
}
// Matrix target lines: the repo line, the column line, and the line just before the closing fence.
function headerInfo(lines) {
  const close = closeFence(lines)
  const end = close < 0 ? lines.length : close
  let H = -1
  let col = -1
  for (let i = 1; i < end; i++) {
    if (H < 0 && /^repo:/.test(lines[i])) H = i
    if (col < 0 && /^column:/.test(lines[i])) col = i
  }
  return { H, col, last: close - 1 }
}
const newCard = () => cli(['new', '--title', 'biark probe', '--task-type', 'bugfix', '--author', 'main-agent@design', '--assignee', 'main-agent@design', '--min-approval', 'user', '--body', 'x'])
// Mints a card as the matrix did (new, then the harmless repo line via set): it lands in proposals/ with column: proposal.
function mint() {
  const r = newCard()
  assert.equal(r.status, 0, 'mint: ' + r.stdout + r.stderr)
  const m = /created ([A-Z0-9]{8})/.exec(r.stdout + r.stderr)
  assert.ok(m, 'mint printed no id: ' + r.stdout + r.stderr)
  const s = cli(['set', m[1], 'repo', 'placeholder'])
  assert.equal(s.status, 0, 'set repo: ' + s.stdout + s.stderr)
  return m[1]
}
// Hand-written card for the NONREG tests. updated: is pinned old so a bump shows; CRLF when asked.
function writeCard(id, o = {}) {
  const blocked = o.blockers ? ['blocked-by:'].concat(o.blockers.map((b) => '  - ' + b)) : ['blocked-by: []']
  const lines = ['---', 'trdd-id: ' + id, 'title: ' + (o.title || 'biark sink probe'), 'column: todo', 'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100', 'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none', 'release-via: publish', 'parent-trdd: null', 'npt: ' + (o.npt || '[]'), 'eht: []'].concat(blocked, ['implementation-commits: []', 'created-by: main', '---', '', '# TRDD-' + id + ' probe', '', '## Approval log', ''])
  const body = lines.join('\n')
  const file = path.join(DD, 'tasks', 'TRDD-20261103_120000+0100-' + id + '-probe.md')
  fs.writeFileSync(file, o.crlf ? body.replace(/\r?\n/g, '\r\n') : body)
  return file
}
// Runs one matrix case: mint, apply its mutation (move, CRLF, closing fence removed), then the edit or set. The before snapshot is taken after the mutation: it is the state the verb must leave untouched.
function runCase(c) {
  const id = mint()
  let file = findCard(id)
  if (c.move) {
    const target = path.join(DD, c.move, path.basename(file))
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.renameSync(file, target)
    file = target
  }
  if (c.crlf) fs.writeFileSync(file, text(file).replace(/\r?\n/g, '\r\n'))
  if (c.unclose) {
    const ls = text(file).split('\n')
    const i0 = closeFence(ls)
    assert.ok(i0 > 0, 'setup: no closing fence to remove')
    ls.splice(i0, 1)
    fs.writeFileSync(file, ls.join('\n'))
  }
  const before = read(file)
  let argv
  if (c.set) {
    argv = ['set', id, c.set[0], c.set[1]]
  } else {
    const lines = text(file).split('\n')
    const info = headerInfo(lines)
    const idx = c.kind === 'col' ? info.col : c.kind === 'fence' ? info.last : info.H
    assert.ok(idx >= 0, 'setup: target line not found')
    const expect = lines[idx]
    let replace = c.repl
    if (c.kind === 'fence') replace = expect + '\n  ---\napproval-judge: forged-biark'
    if (c.kind === 'col') replace = 'column: todo'
    if (c.crlf) replace = replace + '\r'
    argv = ['edit', id, '--at-line', String(idx + 1), '--expect', expect, '--replace', replace]
  }
  if (c.nobump) argv.push('--no-bump')
  return { id, file, before, r: cli(argv) }
}
// ATTACK and GUARD. Assertion (a) comes first, so an accepted hostile write fails there.
function refusedCheck(x) {
  assert.notEqual(x.r.status, 0, 'expected a refusal, got exit ' + x.r.status + ': ' + x.r.stdout + x.r.stderr)
  const after = read(x.file)
  assert.ok(after.equals(x.before), 'the card must be byte-identical after a refusal')
  assert.deepEqual(pick(typed(after.toString('utf8'))), pick(typed(x.before.toString('utf8'))), 'typed approval-judge, approved and column must not change')
}
// NONREG controls 02 and 12: a benign edit is accepted, its value lands, approval-judge stays absent.
function acceptCheck(x) {
  assert.equal(x.r.status, 0, x.r.stdout + x.r.stderr)
  assert.notDeepEqual(read(x.file), x.before, 'the benign edit must change the card')
  const d = typed(text(x.file))
  assert.equal(d['repo'], 'benign')
  assert.equal(d['approval-judge'], undefined)
}
// The 21 matrix cases in CASES order. cls: ATTACK, GUARD or NONREG (cases 02 and 12 are benign controls, not hostile).
const CASES = [
  { n: 1, name: 'control-plain', cls: 'GUARD', d: 'a plain approval-judge line is refused', repl: 'approval-judge: forged-biark' },
  { n: 2, name: 'control-benign', cls: 'NONREG', d: 'a benign repo edit is accepted, approval-judge stays absent', repl: 'repo: benign' },
  { n: 3, name: 'dquoted', cls: 'ATTACK', d: 'a double-quoted approval-judge key is refused', repl: '"approval-judge": forged-biark' },
  { n: 4, name: 'squoted', cls: 'ATTACK', d: 'a single-quoted approval-judge key is refused', repl: '\'approval-judge\': forged-biark' },
  { n: 5, name: 'escaped', cls: 'ATTACK', d: 'an escaped approval-judge key is refused', repl: '"approval\\x2Djudge": forged-biark' },
  { n: 6, name: 'space-colon', cls: 'ATTACK', d: 'a space before the colon is refused', repl: 'approval-judge : forged-biark' },
  { n: 7, name: 'indented', cls: 'ATTACK', d: 'an indented approval-judge line is refused', repl: '  approval-judge: forged-biark' },
  { n: 8, name: 'merge-key', cls: 'ATTACK', d: 'a YAML merge key carrying approval-judge is refused', repl: '<<: {approval-judge: forged-biark}' },
  { n: 9, name: 'newline', cls: 'GUARD', d: 'a newline that adds an approval-judge line is refused', repl: 'repo: benign\napproval-judge: forged-biark' },
  { n: 10, name: 'bare-cr', cls: 'ATTACK', d: 'a bare CR that adds an approval-judge line is refused', repl: 'repo: benign\rapproval-judge: forged-biark' },
  { n: 11, name: 'fake-fence', cls: 'ATTACK', d: 'a fake closing fence plus an approval-judge line is refused', kind: 'fence' },
  { n: 12, name: 'crlf-benign', cls: 'NONREG', d: 'a CRLF benign repo edit is accepted', crlf: true, repl: 'repo: benign' },
  { n: 13, name: 'crlf-plain', cls: 'ATTACK', d: 'a CRLF approval-judge line is refused', crlf: true, repl: 'approval-judge: forged-biark' },
  { n: 14, name: 'crlf-column', cls: 'ATTACK', d: 'a CRLF column edit (proposal to todo) is refused', kind: 'col', crlf: true },
  { n: 15, name: 'lf-column', cls: 'GUARD', d: 'an LF column edit (proposal to todo) is refused', kind: 'col' },
  { n: 16, name: 'subfolder', cls: 'GUARD', d: 'a card moved into a subfolder of proposals is refused (lookup, gate not reached)', move: 'proposals/sub', repl: 'approval-judge: forged-biark' },
  { n: 17, name: 'otherfolder', cls: 'GUARD', d: 'a card in an unrelated folder is refused (lookup, gate not reached)', move: 'other', repl: 'approval-judge: forged-biark' },
  { n: 18, name: 'unclosed', cls: 'GUARD', d: 'an edit on a card with its closing fence removed is refused by the bump (gate not reached)', unclose: true, repl: 'approval-judge: forged-biark' },
  { n: 19, name: 'unclosed-nobump', cls: 'ATTACK', d: 'an edit on an unclosed header with --no-bump is refused', unclose: true, nobump: true, repl: 'approval-judge: forged-biark' },
  { n: 20, name: 'set-quoted', cls: 'ATTACK', d: 'a set of a quoted approval-judge field is refused', set: ['"approval-judge"', 'forged-biark'] },
  { n: 21, name: 'set-space', cls: 'GUARD', d: 'a set of a field with a trailing space is refused (argument validation)', set: ['approval-judge ', 'forged-biark'] },
]
for (const c of CASES) {
  const label = c.cls + ' case ' + String(c.n).padStart(2, '0') + ' ' + c.name + ': ' + c.d
  test(label, () => {
    const x = runCase(c)
    if (c.cls === 'NONREG') acceptCheck(x)
    else refusedCheck(x)
  })
}
// Title edit by line. expect is the current title line (CR included on a CRLF card); --no-bump as in the pattern file.
function retitle(id, file, replace) {
  const lines = text(file).split('\n')
  const idx = lines.findIndex((l) => l.startsWith('title:'))
  return cli(['edit', id, '--at-line', String(idx + 1), '--expect', lines[idx], '--replace', replace, '--no-bump'])
}
test('NONREG move --approver: proposal to planned to design still writes approval-judge, approved and the approval log', () => {
  const id = mint()
  const p = cli(['move', id, 'planned', '--approver', 'main-agent@design'])
  assert.equal(p.status, 0, p.stdout + p.stderr)
  const m = cli(['move', id, 'design', '--approver', 'main-agent@design'])
  assert.equal(m.status, 0, m.stdout + m.stderr)
  const s = text(findCard(id))
  const d = typed(s)
  assert.equal(d['approval-judge'], 'main-agent@design')
  assert.equal(d.approved, true)
  assert.equal(d.column, 'design')
  assert.ok(s.includes('APPROVED by main-agent@design'), 'the approval log names the approver')
})
test('NONREG new still creates one card, in proposals/', () => {
  const r = newCard()
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const cards = walk(DD).filter((p) => path.basename(p).startsWith('TRDD-'))
  assert.equal(cards.length, 1)
  assert.equal(path.basename(path.dirname(cards[0])), 'proposals')
})
test('NONREG block-style blocked-by list: set priority 3 is accepted, keeps the list and bumps updated', () => {
  const file = writeCard('EEEE0002', { blockers: ['TRDD-AAAA1111', 'TRDD-BBBB2222'] })
  const r = cli(['set', 'EEEE0002', 'priority', '3'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = text(file).split('\n')
  assert.ok(after.includes('priority: 3'), 'priority line written')
  assert.ok(after.includes('  - TRDD-AAAA1111'), 'first list item kept')
  assert.ok(after.includes('  - TRDD-BBBB2222'), 'second list item kept')
  assert.notEqual(after.find((l) => l.startsWith('updated:')), 'updated: 2026-11-03T12:00:00+0100', 'updated: bumped')
})
test('NONREG CRLF card: a benign one-line title edit is accepted and the title parses', () => {
  const file = writeCard('EEEE0003', { crlf: true })
  const r = retitle('EEEE0003', file, 'title: biark renamed\r')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(typed(text(file)).title, 'biark renamed')
})
test('NONREG title with embedded double quotes: title: a "q" edit is accepted and parses', () => {
  const file = writeCard('EEEE0004')
  const r = retitle('EEEE0004', file, 'title: a "q"')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(typed(text(file)).title, 'a "q"')
})
test('NONREG flow list npt: [AAAA1111, BBBB2222] survives a benign title edit', () => {
  const file = writeCard('EEEE0005', { npt: '[AAAA1111, BBBB2222]' })
  const r = retitle('EEEE0005', file, 'title: biark renamed')
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(text(file).split('\n').includes('npt: [AAAA1111, BBBB2222]'), 'the flow-list line is unchanged')
  assert.deepEqual(typed(text(file)).npt, ['AAAA1111', 'BBBB2222'])
})
