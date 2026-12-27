// TRDD-GJDICB30 gap (1): append must land under the REAL heading, not inside a fenced code block that shows the same heading as an example.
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
let T, DD, FILE

const cli = (args) => spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
const out = (r) => `${r.stdout}${r.stderr}`
const card = (body) => [
  '---', 'trdd-id: APP00001', 'title: append probe', 'column: todo', 'status: tasked', 'created: 2026-12-20T14:00:00+0100',
  'updated: 2026-12-20T14:00:00+0100', 'current-owner: user', 'created-by: user', 'task-type: bugfix', 'min-approval-requirement: none',
  '---', '', '# append probe', '', body, '',
].join('\n')

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'append-fence-'))
  DD = path.join(T, 'design')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  FILE = path.join(DD, 'tasks', 'TRDD-20261220_140000+0100-APP00001-append-probe.md')
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('append lands under the real heading, after a fenced example of the same heading', () => {
  fs.writeFileSync(FILE, card('```\n## Approval log\n\n- example\n```\n\n## Approval log\n\n- real entry'))
  const r = cli(['append', 'APP00001', 'Approval log', '- APPENDED'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.ok(text.indexOf('- APPENDED') > text.indexOf('- real entry'), 'the line was written above the real entry')
  assert.ok(text.indexOf('- APPENDED') > text.lastIndexOf('## Approval log'), 'the line was written above the real heading')
})

test('a heading spelled only inside a fence is not a section: append without --create refuses', () => {
  fs.writeFileSync(FILE, card('```\n## Notes\n\n- example\n```'))
  const r = cli(['append', 'APP00001', 'Notes', '- X'])
  assert.equal(r.status, 2, out(r))
  assert.ok(!fs.readFileSync(FILE, 'utf8').includes('- X'), 'the refused append still wrote')
})

test('a level-1 heading after the log ends the section: the line lands before it, not at the end of the file (gap 1)', () => {
  fs.writeFileSync(FILE, card('## Approval log\n\n- real entry\n\n# Appendix title\n\nappendix text'))
  const r = cli(['append', 'APP00001', 'Approval log', '- APPENDED'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.ok(text.indexOf('- APPENDED') > text.indexOf('- real entry'))
  assert.ok(text.indexOf('- APPENDED') < text.indexOf('# Appendix title'), 'the line was written after the appendix')
})

test('a heading spelled with two spaces finds the real section and adds no second one, with --create too (gap 1)', () => {
  fs.writeFileSync(FILE, card('## Approval log\n\n- real entry'))
  const r = cli(['append', 'APP00001', 'Approval  log', '- SPACED', '--create'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.equal((text.match(/^## Approval/gm) ?? []).length, 1, 'a second Approval heading was added')
  assert.ok(text.indexOf('- SPACED') > text.indexOf('- real entry'))
})
test('control: an unfenced section still takes the append at its end', () => {
  fs.writeFileSync(FILE, card('## Notes\n\n- first'))
  const r = cli(['append', 'APP00001', 'Notes', '- second'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.ok(text.indexOf('- second') > text.indexOf('- first'))
})

// TRDD-XR2TYSMX: the place of a NEW section was found by looking for headings inside fenced blocks too.
test('a new STATE section stands outside a fenced block at the start of the card', () => {
  const block = '```\n## Example\n\n- shown\n```'
  fs.writeFileSync(FILE, card(`${block}\n\n## Notes\n\n- first`))
  const r = cli(['append', 'APP00001', 'STATE', '- NOW', '--create'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.ok(text.includes(block), `the block was broken:\n${text}`)
  assert.ok(text.indexOf('## ⏵ STATE') > text.indexOf(block) + block.length, `STATE is not below the block:\n${text}`)
})

test('a new section stands outside a fenced block at the end of the card', () => {
  const block = '```\n## Approval log\n\n- example\n```'
  fs.writeFileSync(FILE, card(`## Notes\n\n- first\n\n${block}`))
  const r = cli(['append', 'APP00001', 'Extra', '- MORE', '--create'])
  assert.equal(r.status, 0, out(r))
  const text = fs.readFileSync(FILE, 'utf8')
  assert.ok(text.includes(block), `the block was broken:\n${text}`)
  assert.ok(text.indexOf('## Extra') > text.indexOf(block) + block.length, `Extra is not below the block:\n${text}`)
})
