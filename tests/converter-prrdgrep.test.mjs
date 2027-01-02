// The write path of the requirements-converter mod (TRDD-WYTB5TM5) against the real tool: the argument lists that
// hooks/requirements-converter/logic.ts builds for prrdgrep (the listing, the add of a new golden rule with --user and
// --meta, the numbered lines of the PRRD, the one edit of a merge) run through this plugin's own launcher bin/prrdgrep,
// which runs the built bin/lib/prrdgrep.mjs, on a scratch PRRD in a temporary folder. The kit of the mods cannot start a
// process (every $.process.run there is a stub), so this is a node test, and the builders are built from the sources
// with esbuild, as tests/index-resilience.test.mjs builds its module.
// No Node 22-26 => FAIL loudly, never skip.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const D1 = '20261103_211552+0100-9c6f86ede687'
const D2 = '20261104_090000+0100-0123456789ab'
const PREVIOUS = 'the background of the load panel must not be transparent.'
const MERGED = 'the background of the load panel must not be transparent and it should be of color blue'
let T
let PROJECT
let logic
let place

/** One call as the mod makes it with $.process.run: the program, its arguments, no shell, the test's own HOME. */
function run(call) {
  const r = spawnSync(call.command, call.argv, {
    encoding: 'utf8',
    input: call.stdin,
    cwd: PROJECT,
    env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user', 'design'), NO_COLOR: '1' },
  })
  return { exitCode: r.status ?? 1, stdout: r.stdout ?? '', truncated: false, stderr: r.stderr ?? '' }
}
const built = (call) => {
  assert.ok(!('refuse' in call), `the builder refused: ${call.refuse}`)
  return call
}
const listed = () => {
  const read = logic.readRuleList(run(built(logic.prrdgrepListCall(place))))
  assert.ok('rules' in read, `the listing failed: ${read.failed}`)
  return read.rules
}

before(async () => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'converter-prrdgrep-')))
  PROJECT = path.join(T, 'proj')
  fs.mkdirSync(PROJECT)
  // A git repository of the test's own: `prrdgrep init --scope project` makes design/ at its top.
  assert.equal(spawnSync('git', ['init', '-q'], { cwd: PROJECT }).status, 0)
  const init = spawnSync(path.join(ROOT, 'bin', 'prrdgrep'), ['init', '--scope', 'project'], { cwd: PROJECT, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.equal(init.status, 0, init.stdout + init.stderr)
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'converter-logic.mjs')
  buildSync({ entryPoints: [path.join(ROOT, 'hooks', 'requirements-converter', 'logic.ts')], outfile: out, bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent' })
  logic = await import(pathToFileURL(out).href)
  place = { pluginRoot: ROOT, draftsDir: path.join(PROJECT, 'design', 'requirements-drafts') }
})
after(() => {
  if (T !== undefined) fs.rmSync(T, { recursive: true, force: true })
})

test('the converter writes, lists, reads and merges golden rules through the real prrdgrep, with exactly its argument lists', () => {
  // An empty PRRD lists no rule.
  assert.deepEqual(listed(), [])

  // A new rule: add golden with --user, both draft keys, the text as one token after the end marker.
  const add = run(built(logic.prrdgrepAddCall(place, { text: PREVIOUS, draft: D1, user: true })))
  assert.equal(add.exitCode, 0, add.stderr)
  assert.equal(logic.readAddRow(add), 'G1.1')
  let rules = listed()
  assert.equal(rules.length, 1)
  assert.equal(rules[0].id, 'G1.1')
  assert.equal(rules[0].text, PREVIOUS)
  assert.equal(rules[0].lines, 1)
  assert.equal(rules[0].meta['source-draft'], D1)
  assert.equal(rules[0].meta['last-draft'], D1)
  assert.match(rules[0].meta.created, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/)
  assert.equal(rules[0].meta.updated, rules[0].meta.created)

  // The same add again is refused by the double-add guard, and the converter finds the rule it made.
  const again = run(built(logic.prrdgrepAddCall(place, { text: PREVIOUS, draft: D1, user: true })))
  assert.notEqual(again.exitCode, 0)
  assert.equal(logic.readAddRow(again), undefined)
  assert.equal(logic.findAdded(listed(), D1, PREVIOUS), 'G1.1')
  assert.equal(listed().length, 1)

  // Without the claim of a person, prrdgrep refuses a golden rule and writes nothing.
  const noUser = run(built(logic.prrdgrepAddCall(place, { text: 'the title must be bold', draft: D1, user: false })))
  assert.equal(noUser.exitCode, 2, noUser.stdout + noUser.stderr)
  assert.equal(listed().length, 1)

  // A text that looks like an option is the rule text, byte for byte.
  const dashed = '--porcelain is never typed by hand, $(date) is text'
  const odd = run(built(logic.prrdgrepAddCall(place, { text: dashed, draft: D2, user: true })))
  assert.equal(odd.exitCode, 0, odd.stderr)
  assert.equal(logic.readAddRow(odd), 'G2.1')
  assert.equal(listed()[1].text, dashed)

  // The merge of an earlier version: the line read from the numbered lines, then the one edit.
  rules = listed()
  const rule = rules[0]
  const line = logic.lineOf(run(built(logic.prrdgrepShowPathCall(place, rule))), rule.line)
  assert.ok(line !== undefined && line.startsWith('- **G1.1** — '), String(line))
  const edit = run(built(logic.mergeEditCall(place, { rule, line, merged: MERGED, draft: D2 })))
  assert.equal(edit.exitCode, 0, edit.stdout + edit.stderr)
  const after = logic.ruleByNumber(listed(), 'G1.1')
  assert.equal(after.id, 'G1.2')
  assert.equal(after.text, MERGED)
  assert.equal(after.meta['source-draft'], D1)
  assert.equal(after.meta['last-draft'], D2)
  assert.equal(after.meta.created, rule.meta.created)
  assert.ok(after.meta.updated >= rule.meta.updated, `${after.meta.updated} < ${rule.meta.updated}`)
  assert.equal(logic.isLaterVersion(after.id, 'G1.1'), true)

  // The same edit again finds the rule changed: prrdgrep refuses it, and nothing moves.
  const stale = run(built(logic.mergeEditCall(place, { rule, line, merged: MERGED, draft: D2 })))
  assert.notEqual(stale.exitCode, 0)
  assert.equal(logic.ruleByNumber(listed(), 'G1.1').id, 'G1.2')

  // The PRRD the converter wrote passes the tool's own lint.
  const lint = spawnSync(path.join(ROOT, 'bin', 'prrdgrep'), ['--design-dir', path.join(PROJECT, 'design'), 'lint'], { cwd: PROJECT, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  assert.equal(lint.status, 0, lint.stdout + lint.stderr)
})
