// TRDD-CQ13W3P2: specgrep read the documents that stand directly in design/specs/, proposals/ and archived/, and passed over any other folder
// without a word, although its help says that every write to a spec goes through it. It reads their subfolders too, and says what it leaves out.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
let T, DD, SPECS, OUTSIDE

const put = (dir, name, id, text = 'a clause') => {
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, name)
  fs.writeFileSync(file, `---\nstatus: normative\n---\n\n\`${id}\` **${id.toLowerCase()}** — ${text}\n`)
  return file
}
const run = (...args) => {
  const r = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), '--design-dir', DD, ...args], { encoding: 'utf8', cwd: T, env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { code: r.status, stdout: r.stdout, stderr: r.stderr, all: r.stdout + r.stderr }
}
const listed = () => run('--porcelain').stdout.trim().split('\n').map((row) => row.split('\t'))

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'spec-subfolders-'))
})
beforeEach(() => {
  fs.rmSync(path.join(T, 'proj'), { recursive: true, force: true })
  DD = path.join(T, 'proj', 'design')
  SPECS = path.join(DD, 'specs')
  OUTSIDE = path.join(T, 'outside')
  put(SPECS, 'top.md', 'AA-TOP-01')
  put(path.join(SPECS, 'part'), 'one.md', 'AA-ONE-01', 'a clause in a part')
  put(path.join(SPECS, 'part', 'deep'), 'two.md', 'AA-TWO-01')
  put(path.join(SPECS, 'proposals', 'part'), 'three.md', 'AA-THR-01')
  put(path.join(SPECS, 'archived', 'part'), 'four.md', 'AA-FOU-01')
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('the list, the search, show and lint reach every subfolder, each document once and with its zone', () => {
  assert.deepEqual(listed().map(([file, id, , zone]) => [path.relative(SPECS, file).split(path.sep).join('/'), id, zone]).sort(), [
    ['archived/part/four.md', 'AA-FOU-01', 'archived'],
    ['part/deep/two.md', 'AA-TWO-01', ''],
    ['part/one.md', 'AA-ONE-01', ''],
    ['proposals/part/three.md', 'AA-THR-01', 'proposals'],
    ['top.md', 'AA-TOP-01', ''],
  ])
  assert.equal(run('a clause in a part').code, 0)
  assert.equal(run('show', 'AA-TWO-01').code, 0)
  const lint = run('lint')
  assert.equal(lint.code, 0, lint.all)
  assert.match(lint.stdout, /5 document\(s\), 5 record\(s\)/)
  // A clause declared twice is a finding, wherever the second one stands.
  put(path.join(SPECS, 'part'), 'again.md', 'AA-TOP-01')
  assert.equal(run('lint').code, 1)
})

test('a document in a subfolder is shown and edited by its path, and by its clause', () => {
  const file = path.join(SPECS, 'part', 'deep', 'two.md')
  const shown = run('show', '--path', file)
  assert.equal(shown.code, 0, shown.all)
  assert.match(shown.stdout, /^1\t---$/m)
  const byPath = run('edit', '--path', file, '--at-line', '2', '--expect', 'normative', '--replace', 'draft')
  assert.equal(byPath.code, 0, byPath.all)
  const byId = run('edit', 'AA-TWO-01', '--expect', 'a clause', '--replace', 'another clause')
  assert.equal(byId.code, 0, byId.all)
  assert.match(fs.readFileSync(file, 'utf8'), /status: draft[\s\S]*another clause/)
})

test('a linked folder is not read: it is named, and the answer is partial', () => {
  put(OUTSIDE, 'far.md', 'AA-FAR-01')
  fs.symlinkSync(OUTSIDE, path.join(SPECS, 'part', 'linked'), 'dir')
  for (const args of [[], ['a clause'], ['lint']]) {
    const r = run(...args)
    assert.equal(r.code, 3, `${args}: ${r.all}`)
    assert.ok(r.stderr.includes(path.join('part', 'linked')), `${args}: ${r.stderr}`)
    assert.ok(!r.all.includes('AA-FAR-01'), `${args}: ${r.all}`)
  }
  // Findings are worse news than a folder left out; both are told.
  put(path.join(SPECS, 'part'), 'again.md', 'AA-TOP-01')
  const lint = run('lint')
  assert.equal(lint.code, 1, lint.all)
  assert.ok(lint.stderr.includes(path.join('part', 'linked')), lint.stderr)
  const show = run('show', '--path', path.join(SPECS, 'part', 'linked', 'far.md'))
  assert.equal(show.code, 2, show.all)
})

test('a linked file is read, at the top as before and in a subfolder too', () => {
  const far = put(OUTSIDE, 'far.md', 'AA-FAR-01')
  fs.symlinkSync(far, path.join(SPECS, 'link.md'))
  assert.equal(run('show', 'AA-FAR-01').code, 0)
  fs.renameSync(path.join(SPECS, 'link.md'), path.join(SPECS, 'part', 'link.md'))
  assert.equal(run('show', 'AA-FAR-01').code, 0)
})

test('the help says it, and only where it holds', () => {
  assert.match(run('help').stdout, /Subfolders are read too/)
  const prrd = spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), 'help'], { encoding: 'utf8', cwd: T, env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.doesNotMatch(prrd.stdout, /Subfolders are read too/)
})

test('a folder that cannot be a spec folder is no fault: an empty one, one without documents, a README', () => {
  fs.mkdirSync(path.join(SPECS, 'empty'))
  fs.mkdirSync(path.join(SPECS, 'pictures'))
  fs.writeFileSync(path.join(SPECS, 'pictures', 'a.png'), '')
  fs.writeFileSync(path.join(SPECS, 'part', 'README.md'), '# a readme\n')
  const lint = run('lint')
  assert.equal(lint.code, 0, lint.all)
  assert.match(lint.stdout, /5 document\(s\)/)
})
