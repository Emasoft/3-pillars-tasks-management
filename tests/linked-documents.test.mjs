// A card, a rules document or a spec that is a link to a file elsewhere is read, and no command writes it (TRDD-TJJO30DT). The write goes to a
// temporary file that takes the place of the document, so a link became a copy, and two files with one id and different text were left.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
let T, DD, AWAY

const name = (id) => `TRDD-20261228_120000+0100-${id}-probe.md`
function card(folder, id, column, ...lines) {
  fs.mkdirSync(folder, { recursive: true })
  const file = path.join(folder, name(id))
  fs.writeFileSync(file, ['---', `trdd-id: ${id}`, 'title: probe', `column: ${column}`, 'status: tasked', 'created: 2026-12-28T12:00:00+0100', 'updated: 2026-12-28T12:00:00+0100', 'current-owner: user', 'created-by: user',
    'task-type: bugfix', 'min-approval-requirement: none', ...lines, '---', '', '# probe', '', '## Acceptance', '', '- [ ] one', '', '## Notes', '', 'text', ''].join('\n'))
  return file
}
function run(tool, ...args) {
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), '--design-dir', DD, ...args], { encoding: 'utf8', cwd: T, env: { ...process.env, HOME: path.join(T, 'home'), NO_COLOR: '1', THREEP_ERROR_CLASS: '1' } })
  return { code: r.status, all: r.stdout + r.stderr }
}
/** Every file below the folder: a link with where it leads, a file with its text. The index and its ignore line are no documents. */
const state = (dir) => fs.readdirSync(dir, { recursive: true }).filter((at) => /\.md$|\.tmp/.test(at)).sort().map((at) => {
  const file = path.join(dir, at)
  return [at, fs.lstatSync(file).isSymbolicLink() ? `-> ${fs.readlinkSync(file)}` : fs.readFileSync(file, 'utf8')]
})

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'linked-documents-'))
})
beforeEach(() => {
  fs.rmSync(T, { recursive: true, force: true })
  DD = path.join(T, 'proj', 'design')
  AWAY = path.join(T, 'away')
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('no verb writes a card that is a link: it stays a link, the file behind it stays as it is, and the refusal names that file', () => {
  const real = card(AWAY, 'AAAA1111', 'todo')
  fs.symlinkSync(real, path.join(DD, 'tasks', name('AAAA1111')))
  const was = [state(DD), state(AWAY)]
  assert.match(run('trddgrep', 'show', 'AAAA1111').all, /probe/)
  for (const args of [['set', 'AAAA1111', 'priority', '1'], ['set', 'AAAA1111', 'title', 'other'], ['set', 'AAAA1111', 'priority', '--unset'], ['append', 'AAAA1111', 'Notes', 'x'], ['check-box', 'AAAA1111', '1'],
    ['edit', 'AAAA1111', '--at-line', '3', '--expect', 'title: probe', '--replace', 'title: other'], ['move', 'AAAA1111', 'verify_assumptions'], ['move', 'AAAA1111', 'cancelled', '--approver', 'user', '--reason', 'r'],
    ['archive', 'AAAA1111', '--as', 'cancelled', '--approver', 'user', '--reason', 'r']]) {
    const { code, all } = run('trddgrep', ...args)
    assert.equal(code, 2, `${args.join(' ')}: ${all}`)
    assert.ok(all.includes(real), `${args.join(' ')}: ${all}`)
    assert.match(all, /is a link/)
    assert.match(all, /error-class: RULE/, args.join(' '))
    assert.deepEqual([state(DD), state(AWAY)], was, args.join(' '))
  }
})

test('fix names a linked card and leaves it, and a card in a linked folder is written as ever', () => {
  const broken = card(AWAY, 'AAAA1111', 'todo')
  fs.writeFileSync(broken, fs.readFileSync(broken, 'utf8').replace('column: todo\n', 'column:\n'))
  fs.symlinkSync(broken, path.join(DD, 'tasks', name('AAAA1111')))
  const was = [state(DD), state(AWAY)]
  assert.match(run('trddgrep', 'fix', 'AAAA1111').all, /is a link/)
  assert.deepEqual([state(DD), state(AWAY)], was)
  card(path.join(T, 'shared'), 'AAAA2222', 'todo')
  fs.symlinkSync(path.join(T, 'shared'), path.join(DD, 'proposals'))
  const { code, all } = run('trddgrep', 'set', 'AAAA2222', 'priority', '1')
  assert.equal(code, 0, all)
  assert.match(fs.readFileSync(path.join(T, 'shared', name('AAAA2222')), 'utf8'), /^priority: 1$/m)
})

test('a move whose dependent is a link is done, and the dependent is named and left', () => {
  const first = card(path.join(DD, 'tasks'), 'AAAA1111', 'human_review')
  fs.writeFileSync(first, fs.readFileSync(first, 'utf8').replace('- [ ] one', '- [x] one'))
  const real = card(AWAY, 'AAAA2222', 'blocked', 'depends-on: [TRDD-AAAA1111]', 'blocked-by: [TRDD-AAAA1111]', 'pre-block-column: todo')
  fs.symlinkSync(real, path.join(DD, 'tasks', name('AAAA2222')))
  const was = state(AWAY)
  const { code, all } = run('trddgrep', 'move', 'AAAA1111', 'complete', '--approver', 'user')
  assert.equal(code, 0, all)
  assert.ok(fs.existsSync(path.join(DD, 'archived', name('AAAA1111'))), all)
  assert.match(all, /AAAA2222.* was not updated .*is a link/)
  assert.deepEqual(state(AWAY), was)
  assert.ok(fs.lstatSync(path.join(DD, 'tasks', name('AAAA2222'))).isSymbolicLink())
})

test('prrdgrep and specgrep do not write a document that is a link', () => {
  fs.mkdirSync(AWAY)
  // A document that the tool itself made, so that nothing but the link can be refused.
  assert.equal(run('prrdgrep', 'init').code, 0)
  assert.equal(run('prrdgrep', 'add', 'silver', 'a rule').code, 0)
  const rules = path.join(AWAY, 'PRRD.md')
  fs.renameSync(path.join(DD, 'requirements', 'PRRD.md'), rules)
  const spec = path.join(AWAY, 's.md')
  fs.writeFileSync(spec, ['---', 'status: normative', '---', '', '`AB-CD-01` **one** — a clause', ''].join('\n'))
  for (const [folder, target] of [['requirements', rules], ['specs', spec]]) {
    fs.mkdirSync(path.join(DD, folder), { recursive: true })
    fs.symlinkSync(target, path.join(DD, folder, path.basename(target)))
  }
  const was = [state(DD), state(AWAY)]
  for (const [tool, target, ...args] of [['prrdgrep', rules, 'add', 'silver', 'another'], ['prrdgrep', rules, 'edit', '1', '--expect', '**S1.1** — a rule', '--replace', '**S1.2** — the rule'], ['specgrep', spec, 'edit', 'AB-CD-01', '--expect', 'a clause', '--replace', 'the clause']]) {
    const { code, all } = run(tool, ...args)
    assert.equal(code, 2, `${tool} ${args.join(' ')}: ${all}`)
    assert.ok(all.includes(target), all)
    assert.deepEqual([state(DD), state(AWAY)], was, `${tool} ${args.join(' ')}`)
  }
})
