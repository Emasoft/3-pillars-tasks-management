// TRDD-0L8OPJFX: the TRDD files are the kanban, and kanbangrep prints a picture of them. So every format has to say what trddgrep says of the
// same files, a TRDD that cannot be read may not be left out silently, and nothing may be written anywhere.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const FORMATS = ['text', 'json', 'ndjson', 'xml', 'html', 'md', 'tsv']
// What breaks a format that does not escape: markup, quotes, a table bar, a CDATA end, a character of two code units.
const NASTY = String.raw`a & b <script>alert(1)</script> "q" 'x' | ]]> \ é 日本 🧩`
let T, HOME, ALPHA, BETA

function card(design, zone, id, column, title, ...lines) {
  const dir = path.join(design, zone)
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261225_120000+0100-${id}-probe.md`)
  fs.writeFileSync(file, ['---', `trdd-id: ${id}`, `title: ${JSON.stringify(title)}`, `column: ${column}`, 'created: 2026-12-25T12:00:00+0100', 'updated: 2026-12-25T13:00:00+0100', ...lines, '---', '', `# ${id}`, '', `text of ${id}`, ''].join('\n'))
  return file
}
function run(tool, ...args) {
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), ...args], { encoding: 'utf8', cwd: path.dirname(ALPHA), env: { ...process.env, HOME, NO_COLOR: '1' } })
  return { code: r.status, out: r.stdout, err: r.stderr }
}
const kanban = (...args) => run('kanbangrep', ...args)
/** The answer as records, each read with a parser of its format. */
function records(format, ...args) {
  const { out } = kanban('--format', format, ...args)
  if (format === 'json') return JSON.parse(out).cards
  if (format === 'ndjson') return out.split('\n').filter(Boolean).map((row) => JSON.parse(row))
  if (format === 'tsv') {
    const [head, ...rows] = out.split('\n').filter(Boolean).map((row) => row.split('\t'))
    return rows.map((row) => { assert.equal(row.length, head.length); return Object.fromEntries(head.map((name, i) => [name, row[i]])) })
  }
  const read = 'import json, sys, xml.etree.ElementTree as E\nprint(json.dumps([{f.tag: f.text for f in c} for c in E.fromstring(sys.stdin.buffer.read()).iter("card")]))'
  const py = spawnSync('python3', ['-I', '-c', read], { input: out, encoding: 'utf8' })
  assert.equal(py.status, 0, py.stderr)
  return JSON.parse(py.stdout)
}
const ids = (...args) => records('json', ...args).map((c) => c.id).sort().join(' ')
/** Every file and folder below the test folder with its time and content. */
const everything = () => fs.readdirSync(T, { recursive: true }).sort().map((name) => {
  const at = fs.lstatSync(path.join(T, name))
  return [name, at.mtimeMs, at.isFile() ? fs.readFileSync(path.join(T, name), 'utf8') : '']
})

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'kanbangrep-'))
})
beforeEach(() => {
  fs.rmSync(T, { recursive: true, force: true })
  HOME = path.join(T, 'home')
  ALPHA = path.join(T, 'alpha', 'design')
  BETA = path.join(T, 'beta', 'design')
  card(ALPHA, 'tasks', 'AAAA1111', 'dev', NASTY, 'assignee: main', 'priority: 2', 'task-type: feature')
  card(ALPHA, 'tasks', 'AAAA2222', 'blocked', 'waits', 'depends-on: [TRDD-AAAA1111]', 'blocked-by: [TRDD-AAAA1111]', 'labels: [slow, needle]')
  card(ALPHA, 'proposals', 'AAAA3333', 'proposal', 'an idea')
  card(ALPHA, 'archived', 'AAAA4444', 'complete', 'done')
  card(BETA, 'tasks', 'BBBB1111', 'dev', 'of the other project', 'assignee: someone')
  fs.mkdirSync(path.join(HOME, '.claude', '3-pillars'), { recursive: true })
  fs.symlinkSync(path.join(T, 'beta'), path.join(T, 'beta-again'))
  const corpora = Object.fromEntries([ALPHA, BETA, path.join(T, 'beta-again', 'design'), path.join(T, 'gone', 'design')].map((dir) => [dir, { path: dir, scope: 'project', firstSeen: '2026-12-25T12:00:00Z' }]))
  fs.writeFileSync(path.join(HOME, '.claude', '3-pillars', 'corpora.json'), JSON.stringify({ version: 1, corpora }))
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('json, ndjson, xml and tsv, each read by a parser, hold the cards that trddgrep lists', () => {
  const said = run('trddgrep', '--design-dir', ALPHA, '--porcelain').out.trim().split('\n').map((row) => row.split('\t')).sort()
  assert.equal(said.length, 4)
  for (const format of ['json', 'ndjson', 'xml', 'tsv']) {
    const cards = records(format)
    assert.deepEqual(cards.map((c) => [c.path, c.id, c.column, c.zone, c.title]).sort(), said, format)
    const waits = cards.find((c) => c.id === 'AAAA2222')
    assert.deepEqual([waits.project, waits.scope, waits.updated, String(waits['depends-on']), String(waits['blocked-by'])], ['alpha', 'project', '2026-12-25T13:00:00+0100', 'AAAA1111', 'AAAA1111'], format)
    const first = cards.find((c) => c.id === 'AAAA1111')
    assert.deepEqual([first.title, first.assignee, first.priority, first['task-type']], [NASTY, 'main', '2', 'feature'], format)
  }
})

test('a card is of LOCAL scope by its name, in a zone that links to a LOCAL folder, and as a link into one; no other is', () => {
  const local = path.join(T, 'alpha', '.claude', 'local', 'design')
  card(local, 'proposals', 'LLLL1111', 'proposal', 'in a linked zone')
  const single = card(local, 'tasks', 'LLLL2222', 'dev', 'a linked card')
  const named = card(ALPHA, 'tasks', 'LLLL3333', 'dev', 'named so')
  fs.renameSync(named, named.replace(/\.md$/, '_localscope.md'))
  fs.symlinkSync(single, path.join(ALPHA, 'tasks', path.basename(single)))
  fs.rmSync(path.join(ALPHA, 'proposals'), { recursive: true })
  fs.symlinkSync(path.join(local, 'proposals'), path.join(ALPHA, 'proposals'))
  const other = card(path.join(T, 'elsewhere'), 'tasks', 'AAAA7777', 'dev', 'a link to no LOCAL folder')
  fs.symlinkSync(other, path.join(ALPHA, 'tasks', path.basename(other)))
  assert.deepEqual(records('json').map((c) => `${c.id} ${c.scope}`).sort(), ['AAAA1111 project', 'AAAA2222 project', 'AAAA4444 project', 'AAAA7777 project', 'LLLL1111 local', 'LLLL2222 local', 'LLLL3333 local'])
  assert.deepEqual([...new Set(records('json', '--design-dir', local).map((c) => c.scope))], ['local'])
})

test('a dependency outside this project keeps its project and its TRDD, whatever the format', () => {
  card(ALPHA, 'tasks', 'AAAA5555', 'blocked', 'waits for others', 'depends-on: [other-project:TRDD-ZZZZ0009, TRDD-aaaa1111, some-project, overseer]', 'blocked-by: [other-project:TRDD-ZZZZ0009, overseer]')
  // A header older than depends-on: its blocked-by names no project, so eight letters are an id in either case.
  card(ALPHA, 'tasks', 'AAAA6666', 'blocked', 'an older header', 'blocked-by: ["gh:Owner/repo#145", "decision:owner", other-project:TRDD-ZZZZ0009, aaaa1111]')
  const dependsOn = 'other-project:TRDD-ZZZZ0009, AAAA1111, some-project, overseer'
  const older = 'gh:Owner/repo#145, decision:owner, other-project:TRDD-ZZZZ0009, AAAA1111'
  for (const format of ['json', 'ndjson', 'tsv']) {
    const rows = records(format)
    const listed = (id, field) => String(rows.find((c) => c.id === id)[field]).replace(/, */g, ', ')
    assert.equal(listed('AAAA5555', 'depends-on'), dependsOn, format)
    assert.equal(listed('AAAA5555', 'blocked-by'), 'other-project:TRDD-ZZZZ0009, overseer', format)
    assert.equal(listed('AAAA6666', 'blocked-by'), older, format)
  }
  // XML has one element for each entry.
  const inXml = (title, field) => [...kanban('--format', 'xml', title).out.matchAll(new RegExp(`<${field}>([^<]*)</`, 'g'))].map((m) => m[1]).join(', ')
  assert.equal(inXml('waits for others', 'depends-on'), dependsOn)
  assert.equal(inXml('waits for others', 'blocked-by'), 'other-project:TRDD-ZZZZ0009, overseer')
  assert.equal(inXml('an older header', 'blocked-by'), older)
})

test('text, md and html name every card, in the column order of the kanban page, and html holds no markup of a card and no script', () => {
  for (const format of ['text', 'md', 'html']) {
    const { code, out } = kanban('--format', format)
    assert.equal(code, 0)
    const places = ['AAAA3333', 'AAAA1111', 'AAAA4444', 'AAAA2222'].map((id) => out.indexOf(id))
    assert.ok(places.every((at, i) => at > (places[i - 1] ?? -1)), `${format}: ${places}`)
  }
  assert.doesNotMatch(kanban('--format', 'html').out, /<script|https?:/)
  assert.match(kanban('--format', 'md').out, /a & b \\<script\\>.* \\\| /)
})

test('--all leaves out a scratch copy that an older version registered, so that no card stands there twice (TRDD-16S4BFQT)', () => {
  const copy = path.join(T, 'alpha', 'reports_dev', 'agent', 'copy', 'design')
  card(copy, 'tasks', 'AAAA1111', 'todo', 'the old state')
  fs.mkdirSync(path.join(T, 'alpha', '.git'))
  const list = path.join(HOME, '.claude', '3-pillars', 'corpora.json')
  const registry = JSON.parse(fs.readFileSync(list, 'utf8'))
  registry.corpora[copy] = { path: copy, scope: 'project', firstSeen: '2026-11-19T12:00:00Z' }
  fs.writeFileSync(list, JSON.stringify(registry))
  assert.equal(ids('--all'), 'AAAA1111 AAAA2222 AAAA3333 AAAA4444 BBBB1111')
  assert.match(kanban('--all').err, /1 scratch copies in a \*_dev folder left out/)
  assert.equal(ids('--design-dir', copy), 'AAAA1111', 'a copy that is named is read')
})

test('--all reads every registered project once, and a folder that is gone is said and no failure', () => {
  const { code, err } = kanban('--all')
  assert.equal(code, 0, err)
  assert.match(err, /1 registered folder\(s\) are gone/)
  assert.equal(ids('--all'), 'AAAA1111 AAAA2222 AAAA3333 AAAA4444 BBBB1111')
  assert.equal(ids('--all', '--project', 'beta'), 'BBBB1111')
  assert.equal(ids('--design-dir', ALPHA, '--design-dir', BETA, '--column', 'dev'), 'AAAA1111 BBBB1111')
  assert.equal(kanban('--all', '--counts').out, '1\tproposal\talpha\n1\tdev\talpha\n1\tcomplete\talpha\n1\tblocked\talpha\n1\tdev\tbeta\n')
  assert.deepEqual(JSON.parse(kanban('--project', 'alpha', '--column', 'dev', '--counts', '--format', 'json').out).counts, [{ project: 'alpha', column: 'dev', cards: 1 }])
})

test('the filters and the pattern leave the matching cards, and no match is exit 1', () => {
  assert.equal(ids('--column', 'dev,blocked'), 'AAAA1111 AAAA2222')
  assert.equal(ids('--zone', 'archived,proposals'), 'AAAA3333 AAAA4444')
  assert.equal(ids('--all', '--assignee', 'someone'), 'BBBB1111')
  for (const [words, id] of [[['aaaa3333'], 'AAAA3333'], [['AN', 'IDEA'], 'AAAA3333'], [['needle'], 'AAAA2222'], [['^text of AAAA4'], ''], [['text of .*4$'], ''], [['text of AAAA4'], 'AAAA4444']]) {
    assert.equal(ids(...words), id, words.join(' '))
    const other = run('trddgrep', '--porcelain', ...words)
    assert.equal(other.out.split('\t')[1] ?? '', id, `trddgrep ${words.join(' ')}`)
  }
  const none = kanban('no such text')
  assert.deepEqual([none.code, none.out, none.err], [1, '', 'kanbangrep: no TRDD matches\n'])
})

test('TRDD-OKISKPC7: with --all and no known project the answer says so, and is not a board without a match', () => {
  fs.rmSync(path.join(HOME, '.claude', '3-pillars', 'corpora.json'))
  for (const args of [[], ['--column', 'dev'], ['--counts']]) {
    const none = kanban('--all', ...args)
    assert.deepEqual([none.code, none.out], [1, ''], args.join(' '))
    assert.match(none.err, /^kanbangrep: no project is known yet: trddgrep puts one on the list .+\n$/)
  }
  assert.deepEqual(JSON.parse(kanban('--all', '--format', 'json').out).projects, [])
})

test('a card whose header cannot be read is in every format with the reason, whatever the filter, and the answer is partial', () => {
  const file = card(ALPHA, 'tasks', 'AAAA5555', 'todo', 'broken', 'note: "never closed')
  for (const format of FORMATS) {
    const { code, out, err } = kanban('--format', format, '--column', 'dev', 'alert')
    assert.equal(code, 3, format)
    assert.ok(err.includes(file), err)
    assert.ok(out.includes('AAAA5555') && out.includes('AAAA1111') && !out.includes('AAAA3333'), format)
    assert.match(out, /unexpected end of the stream|double\W+quoted|quoted scalar/i, format)
  }
  assert.match(kanban('--error-class').err, /error-class: PARTIAL\n$/)
})

test('no call writes anything, in the projects or in the home folder', () => {
  const was = everything()
  for (const format of FORMATS) kanban('--all', '--format', format)
  for (const args of [[], ['--counts'], ['--design-dir', BETA], ['needle'], ['--help'], ['--version'], ['--column', 'nowhere']]) kanban(...args)
  assert.deepEqual(everything(), was)
})

test('a wrong call is refused with exit 2 and says why', () => {
  for (const [args, says] of [
    [['--column', 'nowhere'], /--column takes .*"nowhere"/], [['--zone', 'x'], /--zone takes/], [['--format', 'pdf'], /--format takes/], [['--format', 'json,xml'], /one format/],
    [['--all', '--design-dir', ALPHA], /exclude each other/], [['--counts', '--format', 'xml'], /--counts/], [['--fix'], /--fix/], [['a('], /invalid search pattern/],
    [['--design-dir', path.join(T, 'gone')], /could not run/],
  ]) {
    const { code, out, err } = kanban('--error-class', ...args)
    assert.deepEqual([code, out], [2, ''], `${args}: ${err}`)
    assert.match(err, says)
    assert.match(err, /error-class: (USAGE|NOT-FOUND|FAILED)\n$/)
  }
})
