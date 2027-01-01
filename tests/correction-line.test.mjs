// TRDD-GSRPMTMG: a refusal over one misspelled word ends with the command that was meant, built from what was typed. TRDD-A5T7SA7L: a filter by
// column is honoured or refused, and never answered for a column that does not exist.
// cspell:ignore archvied colum dcos devv eror formt limt porcelian strct tdoo testng titel (misspelled on purpose: the tool corrects them)
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const bundle = (tool) => path.join(ROOT, 'bin', 'lib', `${tool}.mjs`)
let T, DD

function card(id, column, ...lines) {
  fs.writeFileSync(path.join(DD, 'tasks', `TRDD-20261225_120000+0100-${id}-probe.md`), ['---', `trdd-id: ${id}`, `title: needle ${id}`, `column: ${column}`, 'created: 2026-12-25T12:00:00+0100',
    'updated: 2026-12-25T12:00:00+0100', 'current-owner: user', 'task-type: feature', ...lines, '---', '', '# probe', ''].join('\n'))
}
/** The corpus is found from the folder, as for a reader who types the command. */
function run(tool, ...args) {
  const r = spawnSync(NODE, [bundle(tool), ...args], { encoding: 'utf8', cwd: path.dirname(DD), env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const tried = (err) => err.split('\n').filter((line) => line.startsWith('try: ')).map((line) => line.replace(/^try: \S+\/(\w+)\.mjs/, 'try: $1'))
const ids = (out) => [...new Set(out.match(/[A-Z]{4}\d{4}/g) ?? [])].sort().join(' ')

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'correction-'))
})
beforeEach(() => {
  DD = path.join(T, 'proj', 'design')
  fs.rmSync(DD, { recursive: true, force: true })
  fs.mkdirSync(path.join(DD, 'tasks'), { recursive: true })
  card('AAAA1111', 'dev', 'key-phrases: [some-words]')
  card('BBBB2222', 'todo', 'key-phrases: [some-words]')
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('one misspelled option or column: the refusal ends with the whole command, corrected', () => {
  for (const [tool, args, meant] of [
    ['trddgrep', ['--limt', '5'], 'try: trddgrep --limit 5'], ['trddgrep', ['lint', '--strct'], 'try: trddgrep lint --strict'],
    ['trddgrep', ['new', '--titel', "it's a title", '--task-type', 'docs'], `try: trddgrep new --title 'it'\\''s a title' --task-type docs`],
    ['trddgrep', ['set', 'AAAA1111', 'priority', '1', '--no-bmup'], 'try: trddgrep set AAAA1111 priority 1 --no-bump'],
    ['trddgrep', ['move', 'AAAA1111', 'testng'], 'try: trddgrep move AAAA1111 testing'], ['trddgrep', ['--column=devv'], 'try: trddgrep --column=dev'],
    ['trddgrep', ['next', '--column', 'tdoo'], 'try: trddgrep next --column todo'], ['trddgrep', ['lint', '--min-severity', 'eror'], 'try: trddgrep lint --min-severity error'],
    ['trddgrep', ['lint', '--rule', 'TITLE-COLON,STATUS-MISING'], 'try: trddgrep lint --rule TITLE-COLON,STATUS-MISSING'],
    ['trddgrep', ['new', '--title', 'x', '--author', 'user', '--task-type=dcos'], 'try: trddgrep new --title x --author user --task-type=docs'],
    ['kanbangrep', ['--zone', 'tasks,archvied'], 'try: kanbangrep --zone tasks,archived'],
    ['prrdgrep', ['list', '--porcelian'], 'try: prrdgrep list --porcelain'], ['specgrep', ['--limt=4'], 'try: specgrep --limit=4'],
    ['kanbangrep', ['--formt', 'json'], 'try: kanbangrep --format json'], ['kanbangrep', ['--column', 'testng'], 'try: kanbangrep --column testing'],
  ]) {
    const { code, err } = run(tool, ...args, '--error-class')
    assert.equal(code, 2, err)
    assert.deepEqual(tried(err), [`${meant} --error-class`], `${tool} ${args}`)
    // The class stays the last line, for a program that reads it.
    assert.match(err, /\nerror-class: (USAGE|RULE)\n$/)
  }
})

test('the corrected command is one that runs', () => {
  const line = run('trddgrep', 'set', 'AAAA1111', 'title', "it's $HOME", '--no-bmup').err.split('\n').find((l) => l.startsWith('try: '))
  const r = spawnSync('sh', ['-c', `'${NODE}' ${line.slice('try: '.length)}`], { encoding: 'utf8', cwd: path.dirname(DD), env: { ...process.env, HOME: T } })
  assert.equal(r.status, 0, r.stderr)
  assert.match(run('trddgrep', 'show', 'AAAA1111').out, /it's \$HOME/)
})

test('nothing is offered where the tool cannot know: two such words, no near word, a right command that a rule refuses, a word after --', () => {
  for (const args of [['--limt', '5', '--colum', 'dev'], ['--nothing-like-it'], ['move', 'AAAA1111', 'elsewhere'], ['move', 'AAAA1111', 'complete'], ['set', 'AAAA1111', 'trdd-id', 'x'], ['set', 'AAAA1111', 'priority', '--', '1', '--no-bmup']]) {
    const { code, err } = run('trddgrep', ...args)
    assert.equal(code, 2, err)
    assert.deepEqual(tried(err), [], args.join(' '))
  }
  // A long text is not printed back.
  const { err } = run('trddgrep', 'new', '--titel', 'x', '--task-type', 'docs', '--body', 'word '.repeat(100))
  assert.deepEqual(err.split('\n').filter((line) => line.startsWith('try: ')), ['try: --title instead of --titel'])
})

test('the correction knows every option that the shared core of prrdgrep and specgrep reads', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'pillar', 'cli.ts'), 'utf8')
  const listed = new Set(/const OPTIONS = \[([^\]]*)\]/.exec(source)[1].match(/--[a-z-]+/g))
  const read = [...source.replace(/const OPTIONS = \[[^\]]*\]/, '').matchAll(/['"](--[a-z-]+)['"]/g)].map((m) => m[1])
  assert.ok(read.length > 15)
  assert.deepEqual(read.filter((option) => !listed.has(option)), [])
})

test('the board, next, a search and a search by key phrase show only the column that was asked for', () => {
  for (const args of [[], ['next'], ['needle'], ['--key-phrase', 'some-words'], ['--porcelain'], ['next', '--porcelain'], ['needle', '--porcelain']]) {
    assert.equal(ids(run('trddgrep', ...args).out), 'AAAA1111 BBBB2222', args.join(' '))
    const { code, out } = run('trddgrep', ...args, '--column', 'dev')
    assert.equal(code, 0)
    assert.equal(ids(out), 'AAAA1111', args.join(' '))
  }
  assert.match(run('trddgrep', 'next', '--column', 'testing').out, /no ready card in column "testing"/)
  const none = run('trddgrep', 'needle', '--column', 'testing')
  assert.equal(none.code, 1)
  assert.match(none.out, /no TRDD matches \/needle\/i in column testing/)
})

test('a verb that has no use for a column refuses it, and so does each verb for a column that is nowhere', () => {
  for (const args of [['lint'], ['roots'], ['why', 'AAAA1111'], ['show', 'AAAA1111'], ['cat', 'AAAA1111'], ['set', 'AAAA1111', 'priority', '1'], ['env']]) {
    const { code, out, err } = run('trddgrep', ...args, '--column', 'dev')
    assert.deepEqual([code, out], [2, ''], args.join(' '))
    assert.match(err, /--column narrows the board, `next` and a search/)
  }
  for (const args of [[], ['next'], ['needle'], ['--key-phrase', 'some-words'], ['new', '--title', 'x', '--task-type', 'docs', '--author', 'user']]) {
    const { code, err } = run('trddgrep', ...args, '--column', 'nowhere')
    assert.equal(code, 2, args.join(' '))
    assert.match(err, /"nowhere" is no column - one of: backburner /)
  }
  // An older board may hold a column of its own, and must be readable.
  card('CCCC3333', 'nowhere')
  for (const args of [[], ['needle']]) assert.equal(ids(run('trddgrep', ...args, '--column', 'nowhere').out), 'CCCC3333')
})

// TRDD-S9OG7ZNH: the correction was taken from one list for every verb, so it offered an option that the verb refuses.
test('a try: line offers no option that the verb refuses, and does offer the ones it has, in all three tools', () => {
  for (const [tool, args] of [
    ['trddgrep', ['validate', '--limt', '5']], ['trddgrep', ['why', 'AAAA1111', '--porcelan']], ['trddgrep', ['board', '--strct']],
    ['prrdgrep', ['lint', '--porcelan']], ['specgrep', ['env', '--porcelan']], ['prrdgrep', ['show', 'G1.1', '--limt', '5']],
  ]) {
    const { code, err } = run(tool, ...args)
    assert.equal(code, 2, err)
    assert.deepEqual(tried(err), [], `${tool} ${args}`)
  }
  for (const [tool, args, meant] of [
    ['trddgrep', ['board', '--porcelan'], 'try: trddgrep board --porcelain'], ['prrdgrep', ['list', '--limt', '5'], 'try: prrdgrep list --limit 5'],
    ['specgrep', ['words', '--porcelan'], 'try: specgrep words --porcelain'], ['trddgrep', ['needle', '--colum', 'dev'], 'try: trddgrep needle --column dev'],
  ]) assert.deepEqual(tried(run(tool, ...args).err), [meant], `${tool} ${args}`)
})

test('a search by key phrase refuses what narrows the text, prrdgrep validate <TRDD> what it does not read, and help none', () => {
  for (const option of ['--design-body', '--no-design-body']) {
    const { code, err } = run('trddgrep', '--key-phrase', 'some-words', option)
    assert.equal(code, 2, err)
    assert.match(err, /no meaning on `--key-phrase`/)
  }
  for (const extra of [['--scope', 'user'], ['--path', 'x'], ['--meta', 'a:b'], ['--upgrade'], ['--no-bump'], ['--limit', '5'], ['--porcelain'], ['--user']]) {
    const { code, err } = run('prrdgrep', 'validate', 'AAAA1111', ...extra, '--error-class')
    assert.equal(code, 2, err)
    assert.match(err, /accepts --design-dir and --json only/, extra.join(' '))
    assert.match(err, /error-class: USAGE\n$/)
  }
  for (const tool of ['prrdgrep', 'specgrep']) {
    for (const args of [['help', '--json'], ['help', '--at-line', '3'], ['--help', '--expect', 'x'], ['help', '--replace', 'x'], ['help', '--limit', '5']]) {
      const { code, out, err } = run(tool, ...args)
      assert.equal(code, 0, `${tool} ${args}: ${err}`)
      assert.match(out, /show/)
    }
  }
})
