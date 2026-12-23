// TRDD-NG8SIGQ6: a header that lost its opening `---`, or has another line in its place, was read as no header at all. lint called every
// field missing and promised repairs that fix refused, and `edit` let the author be rewritten, which counted once a person put the line back.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs, or $TRDDGREP_DIST for a build under test) on a scratch corpus.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const DIST = process.env.TRDDGREP_DIST || path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const ID = 'OPENLIN1'
let T, DD, FILE

const FIELDS = [`trdd-id: ${ID}`, 'title: a card', 'column: dev', 'status: tasked', 'created: 2026-12-23T10:00:00+0100', 'updated: 2026-12-23T10:00:00+0100',
  'current-owner: anna', 'created-by: anna', 'assignee: anna', 'task-type: feature', 'min-approval-requirement: none']
const TEXT = ['', '# a card', '', '## Notes', '', 'line one', '', '## Acceptance', '', '- [ ] one', '']
const card = (open, close = ['---']) => [...open, ...FIELDS, ...close, ...TEXT].join('\n')
const DAMAGED = {
  'four dashes': card(['----']),
  'four dashes at both ends': card(['----'], ['----']),
  'two dashes': card(['--']),
  'an indented line': card([' ---']),
  'another rule': card(['***']),
  'no line': card([]),
  // The sentence below the heading once made the closing line look like the opening one.
  'four dashes, with a sentence like a field in the text,': `${card(['----'])}status: we are done\n`,
  'no line at either end': card([], []),
}
const cli = (...args) => spawnSync(NODE, [DIST, '--design-dir', DD, ...args], {
  cwd: T, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
})
const lineOf = (text, line) => String(text.split('\n').indexOf(line) + 1)
const rulesOf = () => [...new Set(cli('validate').stdout.split('\n').filter((l) => l.includes(ID)).map((l) => l.split('\t')[1]))]

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLI cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'header-opening-line-'))
  DD = path.join(T, 'proj', 'design')
  for (const zone of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, zone), { recursive: true })
  FILE = path.join(DD, 'tasks', `TRDD-20261220_120000+0100-${ID}-a-card.md`)
})
after(() => fs.rmSync(T, { recursive: true, force: true }))

for (const [name, text] of Object.entries(DAMAGED)) {
  test(`${name} in place of the opening line: lint names the damage, and no verb writes`, () => {
    fs.writeFileSync(FILE, text)
    assert.deepEqual(rulesOf(), ['UNPARSEABLE'])
    assert.match(cli('lint').stdout, new RegExp(`no opening --- right above its first field: line ${lineOf(text, FIELDS[0])} looks like a field`))
    const swap = (from, to) => ['edit', ID, '--no-bump', '--at-line', lineOf(text, from), '--expect', from, '--replace', to]
    for (const args of [
      swap('created-by: anna', 'created-by: user'), swap('column: dev', 'column: complete'), ['set', ID, 'title', 'another'],
      ['append', ID, 'Notes', 'line two'], ['check-box', ID, '1'], ['move', ID, 'testing'], ['fix', ID],
      ...(text.startsWith(FIELDS[0]) ? [] : [swap(text.split('\n')[0], '---')]),
    ]) {
      const r = cli(...args)
      assert.notEqual(r.status, 0, `${args.join(' ')}: ${r.stdout}`)
      assert.equal(fs.readFileSync(FILE, 'utf8'), text, `${args.join(' ')} changed the file`)
    }
    assert.match(cli('fix', ID).stderr, /repair it by hand: put a line `---` right above the first field/)
  })
}

test('edit does not take the opening line of a healthy card away, nor put another one in its place', () => {
  const text = card(['---'])
  fs.writeFileSync(FILE, text)
  assert.deepEqual(rulesOf(), [])
  for (const to of ['----', '***', 'x']) {
    const r = cli('edit', ID, '--no-bump', '--at-line', '1', '--expect', '---', '--replace', to)
    assert.equal(r.status, 2, r.stdout)
    assert.equal(fs.readFileSync(FILE, 'utf8'), text)
  }
})

test('a card that never had a header still gets one from fix, also with a rule or a sentence on top', () => {
  for (const top of [[], ['----', ''], ['Note: a sentence.', '']]) {
    fs.writeFileSync(FILE, [...top, ...TEXT.slice(1)].join('\n'))
    assert.ok(!rulesOf().includes('UNPARSEABLE'), top[0])
    const r = cli('fix', ID)
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(fs.readFileSync(FILE, 'utf8'), new RegExp(`^---\ntrdd-id: ${ID}\n`))
  }
})
