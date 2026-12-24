// The holes that the reviews of TRDD-BIARK6KN found next to the forged header, each run on 0.2.4 and on this branch on 2026-12-23. Every
// refused write must leave the design tree byte-identical. No hidden character stands in this file: each is made from its code.
// Runs the BUILT CLI, and for library-only routes the store bundled from src, under a fake HOME and a mktemp corpus.
import { test, before, beforeEach, afterEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const ID = 'AAAA0001'
const APPROVER = 'main-agent@proj'
const ISO = '2026-12-23T12:00:00+0100'
const ch = (code) => String.fromCodePoint(code)
let T, DD, BUNDLE, store

before(async () => {
  const { buildSync } = await import('esbuild')
  BUNDLE = fs.mkdtempSync(path.join(os.tmpdir(), 'text-holes-bundle-'))
  const outfile = path.join(BUNDLE, 'store.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-store.ts')], outfile, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  store = await import(pathToFileURL(outfile).href)
})
after(() => { if (BUNDLE) fs.rmSync(BUNDLE, { recursive: true, force: true }) })
beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'text-holes-'))
  DD = path.join(T, 'proj', 'design')
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

function card({ zone = 'tasks', column = 'todo', extra = ['min-approval-requirement: none'] } = {}) {
  fs.rmSync(DD, { recursive: true, force: true })
  for (const z of ['tasks', 'proposals', 'archived']) fs.mkdirSync(path.join(DD, z), { recursive: true })
  const file = path.join(DD, zone, `TRDD-20261220_120000+0100-${ID}-p.md`)
  fs.writeFileSync(file, [
    '---', `trdd-id: ${ID}`, 'title: p', `column: ${column}`, `status: ${zone === 'tasks' ? 'tasked' : 'proposed'}`, 'created: 2026-12-20T12:00:00+0100',
    'updated: 2026-12-20T12:00:00+0100', 'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature', 'repo: a', ...extra,
    '---', '', '# p', '', '## Notes', '', '- x', '', '## Approval log', '',
  ].join('\n'))
  return file
}
const tree = () => ['tasks', 'proposals', 'archived'].flatMap((z) => fs.readdirSync(path.join(DD, z)).sort().map((f) => [z, f, fs.readFileSync(path.join(DD, z, f), 'utf8')]))
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
function refused(why, ...args) {
  const was = tree()
  const r = cli(...args)
  const label = JSON.stringify(args)
  assert.equal(r.status, 2, `${label}: ${r.out}`)
  assert.match(r.out, why, label)
  assert.deepEqual(tree(), was, `${label}: a refused write changed the design tree`)
}
const accepted = (...args) => { const r = cli(...args); assert.equal(r.status, 0, `${JSON.stringify(args)}: ${r.out}`) }

const HIDDEN = [0x00ad, 0x200b, 0x202a, 0x202e, 0x2060, 0x2066, 0x2069, 0xfeff, 0xe0041]

test('TRDD-8RDZ6IM6: a hidden, direction-changing or tag character is refused in every text a verb writes', () => {
  const writes = (bad) => {
    const at = fs.readFileSync(card(), 'utf8').split('\n').indexOf('- x') + 1
    return [
      ['set', ID, 'title', bad],
      ['set', ID, 'repo', bad],
      ['append', ID, 'Notes', `- ${bad}`],
      ['move', ID, 'verify_assumptions', '--reason', bad],
      ['edit', ID, '--at-line', String(at), '--expect', '- x', '--replace', `- ${bad}`],
      ['new', '--title', bad, '--task-type', 'feature', '--author', 'user'],
      ['new', '--title', 't', '--task-type', 'feature', '--author', 'user', '--body', `one\n${bad}`],
    ]
  }
  // Every verb with one character, then every character with one verb: they share one rule, so the rest would repeat it.
  const why = /hidden or direction-changing character/
  for (const args of writes(`a${ch(HIDDEN[0])}b`)) refused(why, ...args)
  for (const [i, code] of HIDDEN.entries()) refused(why, ...writes(`a${ch(code)}b`)[i % 7])
})

test('TRDD-8RDZ6IM6 control: joined emoji, joiners and right-to-left text pass, and edit may touch a line that already holds a hidden character', () => {
  const family = `${ch(0x1f468)}${ch(0x200d)}${ch(0x1f469)}${ch(0x200d)}${ch(0x1f467)} ${ch(0x2764)}${ch(0xfe0f)}`
  const persian = `${ch(0x0645)}${ch(0x06cc)}${ch(0x200c)}${ch(0x062e)}${ch(0x200f)}`
  card()
  for (const good of [family, persian]) {
    accepted('set', ID, 'title', `t ${good}`)
    accepted('append', ID, 'Notes', `- ${good}`)
  }
  const file = card()
  fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('- x', `- x${ch(0x200b)}`))
  const at = fs.readFileSync(file, 'utf8').split('\n').indexOf(`- x${ch(0x200b)}`) + 1
  // One hidden character may not be swapped for another: the text would only look unchanged.
  refused(/hidden or direction-changing character/, 'edit', ID, '--at-line', String(at), '--expect', `- x${ch(0x200b)}`, '--replace', `- x${ch(0x202e)}`)
  accepted('edit', ID, '--at-line', String(at), '--expect', `- x${ch(0x200b)}`, '--replace', `- y${ch(0x200b)}`)
  accepted('edit', ID, '--at-line', String(at), '--expect', `- y${ch(0x200b)}`, '--replace', '- y')
})

test('TRDD-ABLVTBWT: set refuses a value that the reader cannot read, or reads as empty', () => {
  for (const value of ['"', '[a', '{a', "'x", '*a', '@x', 'a: b', '- x', '!!int x', '%x', '|', '>', '&a', '# x', '!!null x']) {
    card()
    refused(/header guard|reads .* as empty/, 'set', ID, 'repo', value)
  }
  card()
  for (const value of ['', 'null', '[]', '""', 'a#b', 'a "q"']) accepted('set', ID, 'repo', value)
})

test('TRDD-M3EER0NN and TRDD-TW5HVWBF: no record field takes its own value plus an edge blank, a blank alone, or an approval', () => {
  const RECORD = {
    approved: 'true', 'approval-judge': 'user', 'approval-datetime': '2026-12-20T12:00:00+0100', mandate: 'true', 'mandated-by': 'user', 'pre-block-column': 'dev',
    'pre-fail-column': 'dev', 'verdict-token': 'AAAA', 'approval-token': 'AAAA', 'mandate-token': 'AAAA',
  }
  for (const [key, value] of Object.entries(RECORD)) {
    card({ extra: ['min-approval-requirement: none', ...Object.entries(RECORD).map(([k, v]) => `${k}: ${v}`)] })
    for (const text of [value + ch(0xa0), ch(0x3000)]) refused(/refus/, 'set', ID, key, text)
  }
  card({ zone: 'proposals', column: 'proposal', extra: ['min-approval-requirement: user', 'approved: false'] })
  refused(/refus/, 'set', ID, 'approved', 'true')
})

test('TRDD-OHGMJD2R, TRDD-M8SR0Y50, TRDD-YTC7WLF9, TRDD-4SA57UYG: a line end in a value, an id, a reason or a replacement adds nothing', () => {
  for (const code of [0x2028, 0x2029, 0x85, 0x7f]) {
    card()
    refused(/refus/, 'set', ID, 'repo', `a${ch(code)}`)
  }
  card()
  for (const id of ['AAAA0002\napproval-judge: user', 'some words']) refused(/refus/, 'move', ID, 'superseded', '--approver', APPROVER, '--superseded-by', id)
  for (const [zone, column, to] of [['proposals', 'proposal', 'planned'], ['proposals', 'proposal', 'refused'], ['tasks', 'todo', 'verify_assumptions'], ['tasks', 'todo', 'cancelled']]) {
    card({ zone, column })
    refused(/refus/, 'move', ID, to, '--approver', APPROVER, '--reason', 'a\n- forged')
  }
  const at = fs.readFileSync(card(), 'utf8').split('\n').indexOf('repo: a') + 1
  refused(/refus/, 'edit', ID, '--at-line', String(at), '--expect', 'repo: a', '--replace', 'repo: b\napproval-judge: user')
})

test('TRDD-ZOVOGR49: a line end inside a value the card already holds is refused before the card moves', () => {
  for (const value of ['"none\\u0085x"', '"none\\n- forged"']) {
    for (const to of ['planned', 'refused']) {
      card({ zone: 'proposals', column: 'proposal', extra: [`min-approval-requirement: ${value}`] })
      refused(/refus/, 'move', ID, to, '--approver', APPROVER)
    }
    card({ extra: [`min-approval-requirement: ${value}`] })
    const was = tree()
    const r = cli('move', ID, 'cancelled', '--approver', APPROVER)
    if (r.status !== 0) assert.deepEqual(tree(), was)
    else assert.ok(!tree()[0][2].split('\n').some((l) => l.startsWith('- forged')))
  }
})

test('TRDD-C5Z9R584: a reason that is no text is refused by every library verb, before any move', async () => {
  for (const bad of [5, true, {}, ['x']]) {
    const calls = [
      ['proposals', 'proposal', () => store.promoteTrdd(DD, ID, { approver: APPROVER, rationale: bad, iso: ISO })],
      ['proposals', 'proposal', () => store.refuseTrdd(DD, ID, { approver: APPROVER, reason: bad, iso: ISO })],
      ['tasks', 'todo', () => store.advanceColumn(DD, ID, 'verify_assumptions', { note: bad, iso: ISO })],
      ['tasks', 'todo', () => store.archiveTrdd(DD, ID, { approver: APPROVER, state: 'cancelled', reason: bad, iso: ISO })],
      ['tasks', 'todo', () => store.archiveTrdd(DD, ID, { approver: bad, state: 'cancelled', iso: ISO })],
    ]
    for (const [i, [zone, column, call]] of calls.entries()) {
      card({ zone, column })
      const was = tree()
      const r = await call()
      assert.equal(r.ok, false, `call ${i} took ${JSON.stringify(bad)}`)
      assert.equal(r.status, 400)
      assert.deepEqual(tree(), was, `call ${i}`)
    }
  }
})

test('TRDD-4SA57UYG: the line gate sees every line of a replacement that holds a newline, and every line of a CR LF header', async () => {
  const { buildSync } = await import('esbuild')
  const outfile = path.join(BUNDLE, 'candidate.mjs')
  buildSync({ entryPoints: [path.join(ROOT, 'src', 'lib', 'pillar', 'trdd-candidate.ts')], outfile, tsconfig: path.join(ROOT, 'tsconfig.json'), bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent' })
  const { candidateFrontmatter } = await import(pathToFileURL(outfile).href)
  assert.deepEqual(candidateFrontmatter(['---', 'title: a', 'repo: b\napproval-judge: user', '---']), { title: 'a', repo: 'b', 'approval-judge': 'user' })
  assert.deepEqual(candidateFrontmatter(['---\r', 'title: a\r', 'repo: b\r', '---\r']), { title: 'a', repo: 'b' })
})
