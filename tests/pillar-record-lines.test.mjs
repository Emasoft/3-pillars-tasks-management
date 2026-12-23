// A spec clause or a PRRD rule often goes on after its first line. TRDD-H9LSPDV0: `show` printed the first line alone, cut in the middle
// of a sentence. TRDD-3RM68BZO: a search for a word further down said that nothing matches.
// Runs the BUILT CLIs (bin/lib, or the folder $PILLAR_BIN_DIR names, for a build under test) on a scratch corpus.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const BIN = process.env.PILLAR_BIN_DIR || path.join(ROOT, 'bin', 'lib')
let T, DD

// `PRB-TWO-02` is a citation: the wrapping of the paragraph put it at the start of a line. No document here declares it.
const FIRST = [
  '`PRB-ONE-01` **first** — `MUST`: only `a | b',
  '| c` may enter. The long',
  'rule wraps, and',
  '`PRB-TWO-02` says more of it here.',
  '',
  'A second paragraph speaks of the quiet lighthouse.',
  '',
  '```text',
  '## not a heading',
  '---',
  '```',
  '',
  'The end of the first.',
]
const SPEC = [
  '---', 'title: probe', '---', '', '# Probe', '', ...FIRST, '',
  '`PRB-ONE-02` **second** — one line.', '',
  '`PRB-TWO-01` has no bold name and is a clause of its own.', 'It has two lines.', '',
  '## A heading', '', 'Prose about a hidden harbour.', '',
].join('\n')
const RULE = ['- **S1.1** — a rule that goes on', '  about the copper kettle', '', '  and ends here']
const PRRD = [
  '---', 'prrd-version: 0.1', 'updated: 2026-12-23T10:00:00+0100', 'project: probe', '---', '', '# Rules', '',
  '## 🥈 SILVER — revisable without USER approval', '', ...RULE, '- **S2.1** — the next rule', '', '---', '', 'Prose about a hidden harbour.', '',
].join('\n')

const run = (tool, ...args) => spawnSync(NODE, [path.join(BIN, `${tool}.mjs`), '--design-dir', DD, ...args], {
  encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
})
const shown = (tool, id) => {
  const r = run(tool, 'show', id)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return r.stdout.replace(/\n$/, '').split('\n').slice(3) // below the id, the place and the empty line
}
const foundIds = (tool, words) => {
  const r = run(tool, words, '--porcelain')
  return r.status === 1 ? [] : r.stdout.trimEnd().split('\n').map((row) => row.split('\t')[1])
}

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'pillar-record-lines-'))
  DD = path.join(T, 'proj', 'design')
  for (const dir of ['requirements', 'specs', 'tasks']) fs.mkdirSync(path.join(DD, dir), { recursive: true })
  fs.writeFileSync(path.join(DD, 'specs', 'probe-spec.md'), SPEC)
  fs.writeFileSync(path.join(DD, 'requirements', 'PRRD.md'), PRRD)
})
after(() => fs.rmSync(T, { recursive: true, force: true }))

test('specgrep show prints the whole clause: over a citation at the start of a line, blank lines and a code block', () => {
  assert.deepEqual(shown('specgrep', 'PRB-ONE-01'), FIRST)
})

test('a clause ends at the next clause, with a bold name or without, and at a heading', () => {
  assert.deepEqual(shown('specgrep', 'PRB-ONE-02'), ['`PRB-ONE-02` **second** — one line.'])
  assert.deepEqual(shown('specgrep', 'PRB-TWO-01'), ['`PRB-TWO-01` has no bold name and is a clause of its own.', 'It has two lines.'])
})

test('prrdgrep show prints the whole rule, and a rule ends at the next rule or at a divider', () => {
  assert.deepEqual(shown('prrdgrep', 'S1.1'), RULE)
  assert.deepEqual(shown('prrdgrep', '2'), ['- **S2.1** — the next rule'])
})

test('a search finds a clause and a rule by words of their later lines, also when the text wraps between them', () => {
  assert.deepEqual(foundIds('specgrep', 'quiet lighthouse'), ['PRB-ONE-01'])
  assert.deepEqual(foundIds('specgrep', 'the long rule wraps'), ['PRB-ONE-01'])
  assert.deepEqual(foundIds('prrdgrep', 'copper kettle'), ['S1.1'])
  assert.match(run('specgrep', 'quiet lighthouse').stdout, /^PRB-ONE-01 +probe-spec\.md:7 +`PRB-ONE-01` \*\*first\*\*/)
})

test('a search does not find a clause or a rule by words that stand below a heading or a divider', () => {
  for (const tool of ['specgrep', 'prrdgrep']) assert.deepEqual(foundIds(tool, 'hidden harbour'), [], tool)
  assert.deepEqual(foundIds('specgrep', 'two lines'), ['PRB-TWO-01'])
})
