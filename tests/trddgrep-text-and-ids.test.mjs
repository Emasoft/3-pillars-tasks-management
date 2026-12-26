// Text and ids that go through a command line unharmed. TRDD-2TLAWBAP: `cat` prints a TRDD byte for byte. TRDD-GBWYK8AD: `new` and `append` take
// their text from a file or from stdin, so that no shell changes it. TRDD-DXKVPO0J: an id is accepted in each spelling that names it, and the
// header holds the documented one. TRDD-J8K7NWG5: `env` names the copy that runs, and the other one that the bare name would run.
import { test, before, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const A = 'AAAA1111'
const B = 'BBBB2222'
let T, DD

const place = (id, zone = 'tasks') => path.join(DD, zone, `TRDD-20261225_120000+0100-${id}-probe.md`)
const text = (id, ...lines) => ['---', `trdd-id: ${id}`, 'title: probe', 'column: backburner', 'created: 2026-12-25T12:00:00+0100', 'updated: 2026-12-25T12:00:00+0100', 'current-owner: user',
  'task-type: feature', ...lines, '---', '', '# probe', '', '## Notes', '', '- a note', ''].join('\n')
/** stdout as bytes; `env` replaces or takes away (undefined) what this process has. */
function cli(args, { input, env = {} } = {}) {
  const r = spawnSync(NODE, [CLI, '--design-dir', DD, ...args], { cwd: T, input, env: { ...process.env, HOME: T, NO_COLOR: '1', ...env } })
  return { code: r.status, out: r.stdout, err: String(r.stderr) }
}
const passes = (...given) => { const r = cli(...given); assert.equal(r.code, 0, r.err); return r }
const refused = (says, ...given) => { const r = cli(...given); assert.equal(r.code, 2, r.err); assert.match(r.err, says) }
const mint = (...args) => ['new', '--title', 'a mint', '--task-type', 'docs', '--author', 'user', ...args]
/** The text of the one TRDD with that title, without what differs between any two. */
function minted() {
  const file = fs.readdirSync(path.join(DD, 'tasks')).filter((name) => name.endsWith('-a-mint.md')).map((name) => path.join(DD, 'tasks', name))
  assert.equal(file.length, 1)
  const read = fs.readFileSync(file[0], 'utf8')
  fs.unlinkSync(file[0])
  return read.replace(/^trdd-id: .*$/m, '').replace(/\d{4}-\d\d-\d\dT[\d:]+[+-]\d{4}/g, 'TIME')
}
const field = (id, name) => fs.readFileSync(place(id), 'utf8').match(new RegExp(`^${name}: (.*)$`, 'm'))?.[1]

before(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), 'text-and-ids-'))
})
beforeEach(() => {
  DD = path.join(T, 'proj', 'design')
  fs.rmSync(DD, { recursive: true, force: true })
  for (const zone of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, zone), { recursive: true })
  for (const id of [A, B]) fs.writeFileSync(place(id), text(id))
})
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

test('cat prints the file byte for byte, whatever its bytes are, also when its header does not parse', () => {
  const healthy = text(A)
  for (const [kind, bytes] of [
    ['as written', healthy], ['CR LF', healthy.replaceAll('\n', '\r\n')], ['a byte order mark', `\uFEFF${healthy}`], ['no last line break', healthy.trimEnd()],
    ['bytes that are no text', Buffer.concat([Buffer.from(healthy), Buffer.from([0xff, 0xfe, 0x00, 0x80])])], ['a broken header', healthy.replace('title: probe', 'title: "open')], ['nothing at all', ''],
  ]) {
    fs.writeFileSync(place(A), bytes)
    for (const id of [A, `trdd-${A.toLowerCase()}`]) {
      const { out, err } = passes(['cat', id])
      assert.ok(out.equals(Buffer.from(bytes)), kind)
      if (kind === 'a broken header') assert.match(err, /the header of AAAA1111 does not parse/)
    }
  }
})

test('cat prints the file that show names, and names every other file with that id on stderr', () => {
  fs.writeFileSync(place(A, 'archived'), text(A, 'priority: 3'))
  const shown = String(passes(['show', A, '--porcelain']).out).split('\t')[0]
  const { out, err } = passes(['cat', A])
  assert.ok(out.equals(fs.readFileSync(shown)))
  const other = [place(A), place(A, 'archived')].filter((file) => file !== shown)
  assert.equal(err, `trddgrep: ${A} is in another file too: ${other[0]}\n`)
  assert.equal(cli(['cat', 'ZZZZ9999']).code, 1)
  refused(/missing <id>/, ['cat'])
})

test('new takes its text from a file or from stdin, and writes what the same text as an argument gives', () => {
  const file = path.join(T, 'body.txt')
  for (const body of ['one line', 'a `tick`, $(id), "quotes", \\ and é 🧩\n\n- [ ] a box\n\n\n', 'with\ttab\n']) {
    fs.writeFileSync(file, body)
    passes(mint('--body', body.replace(/\n+$/, '')))
    const wanted = minted()
    assert.ok(wanted.includes(body.trimEnd()))
    passes(mint('--body-file', file))
    assert.equal(minted(), wanted)
    passes(mint('--body', '-'), { input: body })
    assert.equal(minted(), wanted)
  }
  refused(/not both/, mint('--body', 'x', '--body-file', file))
  refused(/could not read the text from .*gone\.txt/, mint('--body-file', path.join(T, 'gone.txt')))
  fs.writeFileSync(file, Buffer.from([0x61, 0xff]))
  refused(/could not read the text/, mint('--body-file', file))
  assert.deepEqual(fs.readdirSync(path.join(DD, 'tasks')).filter((name) => name.endsWith('-a-mint.md')), [])
})

test('append takes its line from stdin, and still one line only', () => {
  passes(['append', A, 'Notes', '-'], { input: '- `ticks` and $HOME\n' })
  assert.match(fs.readFileSync(place(A), 'utf8'), /^- a note\n- `ticks` and \$HOME$/m)
  refused(/one line/, ['append', A, 'Notes', '-'], { input: 'one\ntwo\n' })
})

test('an id may have its prefix and lower case letters, and the header holds the documented form TRDD-<id>', () => {
  const low = (id) => `trdd-${id.toLowerCase()}`
  passes(mint('--npt', low(A), '--eht', B, '--parent', B))
  const header = minted()
  for (const line of [`npt: [TRDD-${A}]`, `eht: [TRDD-${B}]`, `parent-trdd: TRDD-${B}`, `depends-on: [TRDD-${A}]`]) assert.ok(header.includes(`\n${line}\n`), line)
  assert.match(String(passes(['set', B, 'npt', `[${low(A)}]`]).out), new RegExp(`${B}  npt: \\[TRDD-${A}\\]`))
  assert.equal(field(B, 'npt'), `[TRDD-${A}]`)
  passes(['set', A, 'parent-trdd', B.toLowerCase()])
  assert.equal(field(A, 'parent-trdd'), `TRDD-${B}`)
  // What is no id is not made into one.
  refused(/npt entries must be 8-char/, mint('--npt', 'TRDD-ABC'))
})

test('a derived TRDD is made and listed in its parent, whatever the spelling of the parent, and so is a second one', () => {
  for (const [parent, kind] of [[A, 'eht'], [`trdd-${A.toLowerCase()}`, 'eht'], [`TRDD-${B}`, 'npt']]) {
    const made = /created (\w{8})/.exec(String(passes(mint('--parent', parent, '--derived', kind)).out))[1]
    const id = parent.slice(-8).toUpperCase()
    for (const list of ['derived-trdds', kind]) assert.ok(field(id, list).includes(`TRDD-${made}`), `${list}: ${field(id, list)}`)
    const file = fs.readdirSync(path.join(DD, 'tasks')).find((name) => name.includes(made))
    assert.match(fs.readFileSync(path.join(DD, 'tasks', file), 'utf8'), new RegExp(`^parent-trdd: TRDD-${id}$`, 'm'))
  }
  assert.match(field(A, 'derived-trdds'), /^\[TRDD-\w{8}, TRDD-\w{8}\]$/)
})

test('env names the copy that runs, and another one only when the bare name would run it', () => {
  const folder = (name, content) => {
    const dir = path.join(T, name)
    fs.mkdirSync(dir, { recursive: true })
    if (content !== undefined) fs.writeFileSync(path.join(dir, 'trddgrep'), content, { mode: 0o755 })
    return dir
  }
  const other = folder('other', '#!/bin/sh\nexit 0\n')
  const shim = folder('shim', `#!/bin/sh\nexec '${path.join(ROOT, 'bin', 'trddgrep')}' "$@"\n`)
  const dead = folder('dead')
  fs.writeFileSync(path.join(dead, 'trddgrep'), 'not runnable', { mode: 0o644 })
  const lines = (...dirs) => String(passes(['env'], { env: { PATH: dirs.join(path.delimiter) } }).out).split('\n').filter((line) => /^(binary|shadowed-by)=/.test(line))
  assert.deepEqual(lines(folder('empty')), [`binary=${CLI}`])
  assert.deepEqual(lines(path.join(ROOT, 'bin'), other), [`binary=${CLI}`])
  assert.deepEqual(lines(shim, other), [`binary=${CLI}`])
  assert.deepEqual(lines(dead, other, path.join(ROOT, 'bin')), [`binary=${CLI}`, `shadowed-by=${path.join(other, 'trddgrep')}`])
})
