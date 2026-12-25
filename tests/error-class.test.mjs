// TRDD-6J0BA0JS (issue 46): `--error-class`, or THREEP_ERROR_CLASS=1, makes a refusal of the three tools end with one more line on stderr,
// `error-class: <CLASS>`, so that a program can tell a wrong command line from a missing author, from a rule and from a tool that could not work.
// Without it nothing changes. Runs the BUILT CLIs under a fake HOME and a temporary corpus.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const CLASSES = ['USAGE', 'AUTHOR', 'NOT-FOUND', 'RULE', 'STALE', 'FAILED', 'PARTIAL']
let T, DD, EMPTY, BROKEN

const card = (id, extra = {}, body = '## Acceptance\n\n- [ ] one\n') => {
  const header = {
    'trdd-id': id, title: 'error class probe', column: 'todo', created: '2026-12-25T12:00:00+0100', updated: '2026-12-25T12:00:00+0100',
    'current-owner': 'main', 'task-type': 'feature', 'min-approval-requirement': 'none', ...extra,
  }
  const text = ['---', ...Object.entries(header).map(([k, v]) => `${k}: ${v}`), '---', '', `# ${id}`, '', body].join('\n')
  fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261225_120000+0100-${id}-probe.md`), text)
}

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'refusal-kinds-'))
  DD = path.join(T, 'proj', 'design')
  EMPTY = path.join(T, 'nothing', 'design')
  BROKEN = path.join(T, 'broken', 'design')
  for (const dir of ['tasks', 'archived', 'proposals', 'requirements', 'specs']) fs.mkdirSync(path.join(DD, dir), { recursive: true })
  // A file where the folder of the TRDDs should be cannot be listed, on any system and by any user.
  fs.mkdirSync(BROKEN, { recursive: true })
  fs.writeFileSync(path.join(BROKEN, 'tasks'), '')
  card('AAAA1111')
  card('BBBB2222')
  fs.writeFileSync(path.join(DD, 'requirements', 'PRRD.md'),
    '---\nproject-id: probe\nprrd-version: 1.0\nupdated: 2026-12-25T12:00:00+0100\n---\n\n## SILVER\n\n- **S7.1** — a silver rule\n')
  fs.writeFileSync(path.join(DD, 'specs', 'probe-spec.md'), '---\nstatus: normative\n---\n\n`PR-ABC-01` **one** — a clause\n')
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

function run(tool, args, { dir = DD, env = {} } = {}) {
  const at = dir === null ? [] : ['--design-dir', dir]
  // The env value of the machine must not reach the run that shows the behaviour without the class.
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), ...at, ...args],
    { encoding: 'utf8', cwd: T, env: { ...process.env, HOME: T, NO_COLOR: '1', THREEP_ERROR_CLASS: '', ...env } })
  return { code: r.status, stdout: r.stdout, stderr: r.stderr }
}

/** Every run refuses without writing, so both runs of a case meet the same corpus. */
const CASES = [
  ['USAGE', 'trddgrep', ['--limit', 'x'], 2],
  ['USAGE', 'trddgrep', ['--limit'], 2],
  ['USAGE', 'trddgrep', ['--bogus'], 2],
  ['USAGE', 'trddgrep', ['move', 'AAAA1111'], 2],
  ['USAGE', 'trddgrep', ['move', 'AAAA1111', 'nowhere'], 2],
  ['USAGE', 'trddgrep', ['new', '--title', 'a: b', '--task-type', 'docs'], 2],
  ['USAGE', 'trddgrep', ['set', 'AAAA1111', 'bad key', 'x'], 2],
  ['USAGE', 'trddgrep', ['edit', 'AAAA1111', '--at-line', '3', '--expect', 'probe', '--replace', 'probe'], 2],
  ['AUTHOR', 'trddgrep', ['new', '--title', 'a card', '--task-type', 'docs', '--author', 'somebody'], 2],
  ['AUTHOR', 'trddgrep', ['new', '--title', 'a card', '--task-type', 'docs', '--author', 'main-agent@another'], 2],
  ['AUTHOR', 'trddgrep', ['archive', 'AAAA1111', '--approver', 'somebody', '--as', 'cancelled'], 2],
  ['AUTHOR', 'trddgrep', ['set', 'AAAA1111', 'assignee', 'some body'], 2],
  ['NOT-FOUND', 'trddgrep', ['show', 'ZZZZ9999'], 1],
  ['NOT-FOUND', 'trddgrep', ['move', 'ZZZZ9999', 'dev'], 1],
  ['NOT-FOUND', 'trddgrep', ['set', 'ZZZZ9999', 'priority', '1'], 1],
  ['NOT-FOUND', 'trddgrep', ['append', 'AAAA1111', '## No such section', 'a line'], 2],
  ['NOT-FOUND', 'trddgrep', ['check-box', 'AAAA1111', '9'], 2],
  ['NOT-FOUND', 'trddgrep', ['lint', 'ZZZZ9999'], 2],
  ['NOT-FOUND', 'trddgrep', ['validate'], 2, { empty: true }],
  ['RULE', 'trddgrep', ['move', 'AAAA1111', 'complete', '--approver', 'user'], 2],
  ['RULE', 'trddgrep', ['move', 'AAAA1111', 'blocked'], 2],
  ['RULE', 'trddgrep', ['set', 'AAAA1111', 'blocked-by', '[TRDD-BBBB2222]'], 2],
  ['RULE', 'trddgrep', ['new', '--title', 'a card', '--task-type', 'docs', '--column', 'todo'], 2],
  ['STALE', 'trddgrep', ['edit', 'AAAA1111', '--at-line', '3', '--expect', 'not this', '--replace', 'that'], 2],
  ['FAILED', 'trddgrep', ['--no-index', '--porcelain'], 2, { broken: true }],
  ['USAGE', 'prrdgrep', ['--limit', 'x'], 2],
  ['USAGE', 'prrdgrep', ['show'], 2],
  ['NOT-FOUND', 'prrdgrep', ['show', 'S99.1'], 1],
  ['NOT-FOUND', 'prrdgrep', ['edit', 'S99.1', '--expect', 'a', '--replace', 'b'], 1],
  ['NOT-FOUND', 'prrdgrep', ['list'], 2, { empty: true }],
  ['RULE', 'prrdgrep', ['add', 'golden', 'a rule'], 2],
  ['RULE', 'prrdgrep', ['promote', '7'], 2],
  ['RULE', 'prrdgrep', ['edit', 'S7.1', '--expect', 'a silver rule', '--replace', 'another text'], 2],
  ['STALE', 'prrdgrep', ['edit', 'S7.1', '--expect', 'not this', '--replace', 'that'], 2],
  ['USAGE', 'specgrep', ['add', 'golden', 'x'], 2],
  ['NOT-FOUND', 'specgrep', ['show', 'PR-ABC-99'], 1],
  ['RULE', 'specgrep', ['edit', 'PR-ABC-01', '--expect', 'PR-ABC-01', '--replace', 'PR-ABC-02'], 2],
  ['STALE', 'specgrep', ['edit', 'PR-ABC-01', '--expect', 'not this', '--replace', 'that'], 2],
]

const snapshot = () => fs.readdirSync(DD, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name.endsWith('.md'))
  .map((e) => [e.name, fs.readFileSync(path.join(e.parentPath, e.name), 'utf8')])

function check(errorClass, tool, args, code, { empty, broken } = {}) {
  const dir = empty ? EMPTY : broken ? BROKEN : DD
  const label = `${tool} ${args.join(' ')}`
  const plain = run(tool, args, { dir })
  assert.equal(plain.code, code, `${label}: ${plain.stdout}${plain.stderr}`)
  assert.ok(!plain.stderr.includes('error-class'), `${label}: a class nobody asked for: ${plain.stderr}`)
  const line = errorClass === null ? '' : `error-class: ${errorClass}\n`
  assert.deepEqual(run(tool, ['--error-class', ...args], { dir }), { ...plain, stderr: plain.stderr + line }, label)
}

for (const [errorClass, tool, args, ...rest] of CASES) {
  test(`${errorClass}, and nothing else changes: ${tool} ${args.join(' ')}`, () => {
    const files = snapshot()
    check(errorClass, tool, args, ...rest)
    assert.deepEqual(snapshot(), files, 'a refused command wrote')
  })
}

test('an answer has no class: no hit, findings, success', () => {
  for (const [tool, args, code] of [
    ['trddgrep', ['nothing-like-this'], 1], ['trddgrep', ['validate', '--strict'], 1], ['trddgrep', ['show', 'AAAA1111'], 0],
    ['prrdgrep', ['nothing-like-this'], 1], ['prrdgrep', ['list'], 0], ['specgrep', ['nothing-like-this'], 1],
  ]) check(null, tool, args, code)
})

test('a partial answer is PARTIAL in all three tools', () => {
  const dir = path.join(T, 'partial', 'design')
  for (const d of ['tasks', 'requirements', 'specs']) fs.mkdirSync(path.join(dir, d), { recursive: true })
  const good = snapshot().find(([name]) => name.includes('AAAA1111'))
  fs.writeFileSync(path.join(dir, 'tasks', good[0]), good[1])
  fs.writeFileSync(path.join(dir, 'tasks', good[0].replace('AAAA1111', 'CCCC3333')), '---\ntrdd-id: CCCC3333\ntitle: "open\n---\n')
  fs.writeFileSync(path.join(dir, 'requirements', 'PRRD.md'), '---js\n{}\n---\n\n- **S1.1** — a rule\n')
  fs.writeFileSync(path.join(dir, 'specs', 'probe-spec.md'), '---js\n{}\n---\n\n`PR-ABC-01` **one** — a clause\n')
  for (const [tool, args] of [['trddgrep', ['--porcelain']], ['prrdgrep', ['list']], ['specgrep', ['list']]]) {
    const r = run(tool, ['--error-class', ...args], { dir })
    assert.equal(r.code, 3, `${tool}: ${r.stdout}${r.stderr}`)
    assert.ok(r.stderr.endsWith('error-class: PARTIAL\n'), `${tool}: ${r.stderr}`)
  }
})

test('THREEP_ERROR_CLASS=1 is the same as the option, and any other value is not', () => {
  for (const tool of ['trddgrep', 'prrdgrep', 'specgrep']) {
    const asked = run(tool, ['--limit', 'x'], { env: { THREEP_ERROR_CLASS: '1' } })
    assert.deepEqual(asked, run(tool, ['--error-class', '--limit', 'x']), tool)
    assert.ok(asked.stderr.endsWith('error-class: USAGE\n'), asked.stderr)
    assert.ok(!run(tool, ['--limit', 'x'], { env: { THREEP_ERROR_CLASS: '0' } }).stderr.includes('error-class'), tool)
  }
})

test('after the end marker --error-class is a word, not the option', () => {
  const r = run('trddgrep', ['--', '--error-class'])
  assert.equal(r.code, 1, r.stdout + r.stderr)
  assert.ok(!r.stderr.includes('error-class:'), r.stderr)
})

test('the cases name every class but PARTIAL, which has a test of its own, and both helps list them all', () => {
  assert.deepEqual([...new Set(CASES.map(([c]) => c)), 'PARTIAL'].sort(), [...CLASSES].sort())
  for (const tool of ['trddgrep', 'prrdgrep', 'specgrep']) {
    const help = run(tool, ['help']).stdout.replace(/\s+/g, ' ')
    assert.ok(help.includes('--error-class'), tool)
    assert.ok(help.includes(CLASSES.join(', ')), tool)
  }
})

// A new refusal that ends the tool by itself would have no class, and nobody would notice: the message and the code are right.
test('the tools end with a code that is not 0 in one place only', () => {
  const files = fs.readdirSync(path.join(ROOT, 'src'), { recursive: true }).filter((f) => /\.(ts|mjs)$/.test(f))
  const found = []
  for (const file of files) {
    // finish.ts is that place. stdio.ts ends a run whose reader has gone, or whose stderr cannot be written.
    if (/[/\\](finish|stdio)\.ts$/.test(file)) continue
    fs.readFileSync(path.join(ROOT, 'src', file), 'utf8').split('\n').forEach((text, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(text)) return
      const code = text.replace(/\s\/\/ .*$/, '')
      if (/process\.exitCode\s*=/.test(code) || /process\.exit\((?!0\))/.test(code)) found.push(`${file}:${i + 1}: ${text.trim()}`)
    })
  }
  assert.deepEqual(found, [], 'end it with finish(<code>, <class>) of src/lib/pillar/finish.ts')
})
