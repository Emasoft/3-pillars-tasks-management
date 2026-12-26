// The findings of the two reviews of the fixes for the security review of TRDD-BIARK6KN (2026-12-23): how long a lock is held, in which
// order the locks are taken, and what is left behind in the header and in the Approval log. Runs the BUILT CLI, and the library from src/.
import { test, beforeEach, afterEach, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'
import matter from 'gray-matter'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
const [A, B] = ['AAAA0001', 'BBBB0002']
const ZONES = ['tasks', 'proposals', 'archived']
let T, DD

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'write-review-'))
  DD = path.join(T, 'proj', 'design')
  for (const z of ZONES) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

const fileOf = (id) => ZONES.flatMap((z) => fs.readdirSync(path.join(DD, z)).filter((f) => f.includes(id)).map((f) => path.join(DD, z, f)))[0]
const read = (id) => fs.readFileSync(fileOf(id), 'utf8')
function card(id, { zone = 'tasks', column = 'todo', extra = [], above = '', body = ['- x'], log = [] } = {}) {
  for (const z of ZONES) for (const f of fs.readdirSync(path.join(DD, z))) if (f.includes(id)) fs.rmSync(path.join(DD, z, f), { recursive: true })
  fs.writeFileSync(path.join(DD, zone, `TRDD-20261220_120000+0100-${id}-p.md`), above + [
    '---', `trdd-id: ${id}`, 'title: p', ...(column ? [`column: ${column}`] : []), `status: ${{ tasks: 'tasked', proposals: 'proposed', archived: 'archived' }[zone]}`,
    'created: 2026-12-20T12:00:00+0100', 'updated: 2026-12-20T12:00:00+0100', 'current-owner: user', 'created-by: user', 'assignee: user', 'task-type: feature',
    'repo: a', 'min-approval-requirement: none', ...extra, '---', '', '# p', '', '## Notes', '', ...body, '', '## Acceptance', '', '- [x] done', '', '## Approval log', '', ...log, '',
  ].join('\n'))
}
const env = () => ({ ...process.env, HOME: T, NO_COLOR: '1' })
function cli(...args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', DD, ...args], { encoding: 'utf8', env: env() })
  return { status: r.status, out: `${r.stdout}${r.stderr}` }
}
/** Starts the CLI and leaves it running. */
function start(...args) {
  const p = spawn(NODE, [DIST, '--design-dir', DD, ...args], { env: env() })
  let out = ''
  p.stdout.on('data', (d) => { out += d })
  p.stderr.on('data', (d) => { out += d })
  return new Promise((done) => p.on('close', (status) => done({ status, out })))
}
const ok = (...args) => { const r = cli(...args); assert.equal(r.status, 0, `${JSON.stringify(args)}: ${r.out}`); return r.out }
const tree = () => ZONES.flatMap((z) => fs.readdirSync(path.join(DD, z)).sort().map((f) => [z, f, fs.statSync(path.join(DD, z, f)).isFile() ? fs.readFileSync(path.join(DD, z, f), 'utf8') : 'folder']))
function refused(why, ...args) {
  const was = tree()
  const r = cli(...args)
  assert.notEqual(r.status, 0, `${JSON.stringify(args)}: ${r.out}`)
  assert.match(r.out, why, JSON.stringify(args))
  assert.deepEqual(tree(), was, `${JSON.stringify(args)}: a refused write changed the design tree`)
}
const lineOf = (id, text) => { const n = read(id).split('\n').indexOf(text); assert.ok(n >= 0, `no line ${text}`); return String(n + 1) }
const editArgs = (id, from, to, ...rest) => ['edit', id, '--no-bump', '--at-line', lineOf(id, from), '--expect', from, '--replace', to, ...rest]

const BUNDLES = fs.mkdtempSync(path.join(os.tmpdir(), 'write-review-lib-'))
after(() => fs.rmSync(BUNDLES, { recursive: true, force: true }))
/** One src/lib module, loaded on its own. Two copies of a module share no memory, so they stand for two processes. */
async function lib(name, copy = '') {
  const outfile = path.join(BUNDLES, `${name.replace('/', '-')}.mjs`)
  if (!fs.existsSync(outfile)) {
    buildSync({
      entryPoints: [path.join(ROOT, 'src', 'lib', `${name}.ts`)], outfile, tsconfig: path.join(ROOT, 'tsconfig.json'),
      bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
      banner: { js: 'import{createRequire as __cr}from "module";const require=__cr(import.meta.url);' },
    })
  }
  return import(`${pathToFileURL(outfile).href}?copy=${copy}`)
}
const dependencyLock = () => path.join(DD, '.trdd-lock-DEPENDSO.lock')

// The CLI also refuses a stale expectation on its own read. That is not enough: only the read under the lock settles a race.
test('TRDD-TP2D0KV5: every transition that move can take compares expectColumn on the read of the store', async () => {
  const store = await lib('trdd-store')
  const iso = '2026-12-21T12:00:00+0100'
  card(A)
  card(B, { zone: 'proposals', column: 'proposal' })
  const was = tree()
  const stale = [
    () => store.advanceColumn(DD, A, 'dev', { iso, expectColumn: 'plan' }),
    () => store.archiveTrdd(DD, A, { approver: 'user', state: 'completed', iso, expectColumn: 'plan' }),
    () => store.promoteTrdd(DD, B, { approver: 'user', iso, expectColumn: 'plan' }),
    () => store.refuseTrdd(DD, B, { approver: 'user', iso, expectColumn: 'plan' }),
  ]
  for (const call of stale) {
    const r = await call()
    assert.equal(r.errorClass, 'STALE', JSON.stringify(r))
  }
  assert.deepEqual(tree(), was)
})
test('TRDD-YFM05I67: a lock that is still in use is not taken for an abandoned one, and an abandoned one is', async () => {
  const [one, two] = [await lib('json-io', 'one'), await lib('json-io', 'two')]
  const file = path.join(T, 'x')
  const log = []
  const slow = one.withJsonLock(file, async () => { log.push('in 1'); await sleep(1500); log.push('out 1') }, { staleMs: 400 })
  await sleep(100)
  await two.withJsonLock(file, async () => { log.push('in 2') }, { staleMs: 400 })
  await slow
  assert.deepEqual(log, ['in 1', 'out 1', 'in 2'])
  fs.mkdirSync(`${file}.lock`)
  const at = Date.now()
  await two.withJsonLock(file, async () => {}, { staleMs: 400 })
  assert.ok(Date.now() - at >= 300)
})

test('TRDD-YFM05I67: every verb that reads the column of another TRDD waits for the dependency lock', async () => {
  const calls = [
    ['set', A, 'depends-on', `[TRDD-${B}]`], ['move', A, 'complete', '--approver', 'user'], ['fix', A],
    ['new', '--title', 'child', '--task-type', 'feature', '--author', 'user', '--parent', A, '--derived', 'npt'],
    ['set', A, 'eht', `[${B}]`], ['set', A, 'derived-trdds', '[]'], ['set', B, 'parent-trdd', A],
  ]
  for (const args of calls) {
    card(A, { column: 'ai_review' })
    card(B)
    fs.mkdirSync(dependencyLock())
    const was = tree()
    let done = false
    const run = start(...args).then((r) => { done = true; return r })
    await sleep(4000)
    assert.equal(done, false, `${args[0]} did not wait`)
    assert.deepEqual(tree(), was, `${args[0]} wrote before it had the lock`)
    fs.rmdirSync(dependencyLock())
    const r = await run
    assert.equal(r.status, 0, r.out)
  }
})

test('TRDD-YFM05I67: the dependency lock is never taken inside the lock of a TRDD', async () => {
  const store = await lib('trdd-store')
  await assert.rejects(async () => store.withTrddLock(DD, A, () => store.withDependencyLock(DD, () => 'in')), /before the lock of a TRDD/)
  assert.equal(await store.withDependencyLock(DD, () => store.withTrddLock(DD, A, () => store.withDependencyLock(DD, () => 'in'))), 'in')
})

test('TRDD-JEMBX02E: below an open code fence the Approval log keeps its end, and edit still protects it', () => {
  const log = ['- 2026-12-20T12:00:00+0100 — MANDATE issued by user.', '', '## After', '', 'text']
  // The closed block right above the open one: its text must stay text.
  card(A, { body: ['```', '## Approval log', '```', '```', 'never closed'], log })
  ok('move', A, 'verify_assumptions', '--reason', 'one')
  const [, below] = read(A).split('\n## Approval log\n\n')
  assert.match(below, /^- 2026-12-20T12:00:00\+0100 — MANDATE issued by user\.\n- [^\n]*one[^\n]*\n\n## After\n\ntext/)
  refused(/append-only/, ...editArgs(A, log[0], '', '--allow-empty-replace'))
})

test('TRDD-JEMBX02E: the rows of an entry of the Approval log are part of it', () => {
  const log = ['- 2026-12-20T12:00:00+0100 — MANDATE issued', '  by user.', '  - nested', 'goes on', '', '1. numbered']
  card(A, { log })
  for (const row of log.filter(Boolean)) refused(/append-only/, ...editArgs(A, row, `${row} x`))
})

test('TRDD-JEMBX02E: edit does not fill a column that is there without a value either', () => {
  card(A, { column: '', extra: ['column:'] })
  refused(/refus/, ...editArgs(A, 'column:', 'column: complete'))
  refused(/refus/, ...editArgs(A, 'column:', 'column: dev'))
})

test('TRDD-RVOOBX7W: a removed field leaves nothing of its value, and a comment stays', async () => {
  const { removeFrontmatterField, setFrontmatterField } = await lib('trdd-store')
  const text = (...rows) => ['---', ...rows, 'title: p', '---', ''].join('\n')
  const LIST = ['labels:', '  - a', '', '- b']
  assert.equal(removeFrontmatterField(text(...LIST), 'labels'), text())
  assert.equal(removeFrontmatterField(text('labels: |', '  a', '  # b'), 'labels'), text())
  assert.equal(setFrontmatterField(text('labels: a', '  # why'), 'labels', 'x'), text('labels: x', '  # why'))
  assert.equal(setFrontmatterField(text('labels:', '# why', '  - a'), 'labels', 'x'), text('labels: x'))
})

test('TRDD-3AL1R021: edit brings no other kind of line end into a TRDD', () => {
  const claim = '**Status:** Not started'
  for (const at of [{ zone: 'archived', column: 'complete' }, {}]) {
    card(A, { ...at, body: [claim] })
    refused(/refus/, ...editArgs(A, claim, '\r'))
  }
})

// ── the second round ─────────────────────────────────────────────────────────

const RECORD = ['approved: true', 'approval-judge: user', 'depends-on: []', 'blocked-by: []', 'priority: 1']
const seen = (id) => matter(read(id), {}).data
/** Writes `rows` over the row `row` of the card. */
const damage = (id, row, ...rows) => fs.writeFileSync(fileOf(id), read(id).split('\n').flatMap((l) => (l === row ? rows : [l])).join('\n'))
const FORGED = [['column: human_review', 'column: todo'], ['created-by: user', 'created-by: main-agent@x'], ['created: 2026-12-20T12:00:00+0100', 'created: 2020-01-01T00:00:00+0100'], ['approved: true', 'approved: false'], ['approval-judge: user', 'approval-judge: main-agent@x'], ['depends-on: []', `depends-on: [TRDD-${B}]`]]

test('TRDD-BIARK6KN R1: a header that is closed above some of its fields keeps them, and the honest repair passes', () => {
  for (const rows of [['title: p', '---'], ['title: p', '---', 'effort: M', '---']]) {
    card(A, { column: 'human_review', extra: RECORD })
    const healthy = seen(A)
    damage(A, 'title: p', ...rows)
    for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
    for (const args of [['fix', A], ['set', A, 'priority', '3'], ['append', A, 'Notes', '- y'], ['move', A, 'dev']]) refused(/line 4/, ...args)
    assert.match(cli('lint', A).out, /UNPARSEABLE[^]*line 4/)
    for (let left = rows.filter((r) => r === '---').length; left > 0; left--) {
      ok('edit', A, '--no-bump', '--at-line', String(read(A).split('\n').indexOf('---', 1) + 1), '--expect', '---', '--replace', '', '--allow-empty-replace')
    }
    assert.deepEqual({ ...seen(A), effort: undefined }, { ...healthy, effort: undefined })
    ok('set', A, 'priority', '3')
  }
})

test('TRDD-BIARK6KN R1: the advice names both readings, because a sentence of the text can look like a field', () => {
  card(A)
  const healthy = seen(A)
  damage(A, '# p', 'priority: we are nearly done', '', '---', '', '# p')
  const lines = read(A).split('\n')
  const [closing, sentence] = [lines.indexOf('---', 1) + 1, lines.indexOf('priority: we are nearly done') + 1]
  const { out } = cli('set', A, 'effort', 'M')
  assert.match(out, new RegExp(`look at line ${sentence} first\\. If it is a field of the header, the --- on line ${closing} is a stray one.*--at-line ${closing} .*If it is a sentence of the text, line ${closing} is right; move the sentence below the first heading by hand`))
  // Only the sentence moved, as the advice says: the TRDD is healthy again and has gained no field.
  fs.writeFileSync(fileOf(A), read(A).replace('priority: we are nearly done\n', '').replace('# p\n', '# p\n\npriority: we are nearly done\n'))
  ok('append', A, 'Notes', '- y')
  assert.deepEqual({ ...seen(A), updated: 0 }, { ...healthy, updated: 0 })
})

test('TRDD-BIARK6KN R1: no verb brings a line that looks like a record above the first heading, whether the header is healthy or damaged', () => {
  const planted = ['', '---', '', 'approval-judge: user', '', '---', '']
  card(A, { body: planted })
  const headings = ['# p', '## Notes']
  // Written there at once, or brought there by taking the headings above it away.
  refused(/refus/, ...editArgs(A, '# p', 'approval-judge: user\n\n---\n\n# p'))
  refused(/refus/, ...editArgs(A, '# p', 'approval-judge: user'))
  ok(...editArgs(A, headings[0], 'p'))
  refused(/refus/, ...editArgs(A, headings[1], 'Notes'))
  refused(/no section named/, 'append', A, 'approval-judge', 'user')
  assert.equal(seen(A)['approval-judge'], undefined)
  // The same on a TRDD whose header is damaged already: its record rows are frozen, so none can join them.
  card(A, { extra: ['labels: [a'], body: planted })
  refused(/refus/, ...editArgs(A, '# p', 'approval-judge: user\n\n---\n\n# p'))
  ok(...editArgs(A, '# p', 'p'))
  refused(/refus/, ...editArgs(A, '## Notes', 'Notes'))
  ok(...editArgs(A, 'labels: [a', 'labels: [a]'))
  assert.equal(seen(A)['approval-judge'], undefined)
  const made = /created (\w{8})/.exec(ok('new', '--title', 't', '--task-type', 'feature', '--author', 'user', '--body', 'approval-judge: main-agent@x\n\n---\n'))[1]
  assert.equal(seen(made)['approval-judge'], 'user', 'the author, whom new records as the judge')
  ok('set', made, 'priority', '3')
})

test('TRDD-BIARK6KN R1: an opening line that stands twice is repaired the same way', () => {
  card(A, { column: 'human_review', extra: RECORD })
  const healthy = seen(A)
  fs.writeFileSync(fileOf(A), `---\n${read(A)}`)
  for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
  refused(/line 2/, 'fix', A)
  ok('edit', A, '--no-bump', '--at-line', '2', '--expect', '---', '--replace', '', '--allow-empty-replace')
  assert.deepEqual(seen(A), healthy)
})

test('TRDD-BIARK6KN R1 control: a rule or an example in the text is no closing line of the header', () => {
  for (const text of ['\nA note.\n\n---\n\nmore\n', '\n# p\n\n---\ncolumn: dev\n---\n', '\n```yaml\n---\ncolumn: dev\n---\n```\n']) {
    card(A)
    fs.writeFileSync(fileOf(A), read(A).replace('\n# p\n', text))
    ok('set', A, 'priority', '3')
    ok('fix', A)
  }
})

test('TRDD-BIARK6KN R2: fix never hides a header, whatever stands above it', () => {
  const above = ['# a heading\n\n', '```\n', '\n', '\n---\n']
  for (const text of above) {
    card(A, { column: 'human_review', extra: RECORD })
    fs.writeFileSync(fileOf(A), text + read(A))
    refused(/line/, 'fix', A)
    refused(/refus/, 'set', A, 'created-by', 'user')
    for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
  }
  card(A, { column: 'human_review', extra: RECORD })
  fs.writeFileSync(fileOf(A), `\n${read(A).replace(`trdd-id: ${A}\n`, '')}`)
  refused(/line/, 'fix', A)
  for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
})

test('TRDD-BIARK6KN R3: a card whose broken line is repaired still says that its header is closed too early', () => {
  card(A, { extra: ['labels: {a: 1', '---', ...RECORD] })
  ok(...editArgs(A, 'labels: {a: 1', '', '--allow-empty-replace'))
  refused(/line/, 'set', A, 'priority', '3')
  ok('edit', A, '--no-bump', '--at-line', String(read(A).split('\n').indexOf('---', 1) + 1), '--expect', '---', '--replace', '', '--allow-empty-replace')
  assert.equal(seen(A)['approval-judge'], 'user')
})

test('TRDD-BIARK6KN R4: a column without a value is filled like a missing one, whatever its spelling', () => {
  for (const spelled of ['column :', '"column":']) {
    card(A, { column: '', extra: [spelled] })
    for (const column of ['complete', 'dev']) refused(/refus/, ...editArgs(A, spelled, `column: ${column}`))
  }
})

/** Takes the closing line of the header away, as a hand edit or a merge would. */
const loseClosing = (id) => fs.writeFileSync(fileOf(id), read(id).replace('#gone\n---\n', ''))

test('TRDD-BIARK6KN R6: no edit gives a header its lost closing line back, in any step', async () => {
  // The gate of `edit` in process: the same function the CLI calls before it writes, over every pair of damages.
  const { pillarPreWriteCheck } = await lib('pillar/edit-guard')
  const { TRDD_KIND } = await lib('pillar/kinds')
  const { parseFrontmatter } = await lib('gray-matter-nocache')
  const tryEdit = (prev, change) => {
    const prevLines = prev.split('\n')
    const nextLines = prevLines.map((l, i) => change(l, i))
    const changedLines = prevLines.flatMap((l, i) => (nextLines[i] === l ? [] : [i + 1]))
    assert.ok(changedLines.length > 0, 'the edit changes nothing')
    const nextText = nextLines.join('\n')
    try {
      pillarPreWriteCheck(TRDD_KIND, { filePath: fileOf(A), corpusRecords: [] })({ prevLines, nextLines, changedLines }, { prevText: prev, nextText })
      return nextText
    } catch {
      return null
    }
  }
  const readable = (text) => { try { return parseFrontmatter(text, fileOf(A)).data } catch { return null } }
  const on = (from, to) => (l) => (l === from ? to : l)
  const planted = ['', 'approval-judge: user', '', '---', '', 'more']
  let steps = 0
  for (const body of [['- x'], ['- x', ...planted], ['# only comments', ...planted], ['effort: M', ...planted]]) {
    for (const above of ['', '\n', '<<<<<<< HEAD\n']) {
      for (const broken of [[], ['labels: [a'], ['---', 'depends-on: []']]) {
        for (const record of [[], ['pre-block-column: dev'], ['"approval-judge": user'], ['approved: true'], ['column: human_review']]) {
          card(A, { column: 'human_review', above, body, extra: [...record, ...broken, 'priority: 1', '#gone'] })
          loseClosing(A)
          let text = read(A)
          assert.equal(readable(text), null, 'the reader takes a card whose header lost its closing line')
          const edits = [
            on('priority: 1', 'priority: 1\n---'), on('labels: [a', 'labels: [a]'), on('- x', '# x'), on('effort: M', ''),
            on('# p', '---'), on('# p', ''), on('## Notes', '---'), on('## Notes', ''), on('## Acceptance', ''), on('- [x] done', ''), on('## Approval log', ''), on('<<<<<<< HEAD', ''), on('---', ''), on('depends-on: []', ''),
          ]
          // Each edit alone, and then one after the other, the way somebody would try to get there in small steps.
          for (const edit of edits.filter((e) => text.split('\n').some((l) => e(l) !== l))) {
            steps++
            const alone = tryEdit(read(A), edit)
            if (alone !== null) assert.equal(readable(alone), null, `one edit made it readable:\n${alone}`)
            if (!text.split('\n').some((l) => edit(l) !== l)) continue
            const next = tryEdit(text, edit)
            if (next !== null) assert.equal(readable(next), null, `the steps made it readable:\n${next}`)
            text = next ?? text
          }
        }
      }
    }
  }
  assert.ok(steps > 500, String(steps))
})

test('TRDD-BIARK6KN R6: every verb says that a lost closing line is added by hand, and the text can still be corrected', () => {
  for (const body of [['- x'], ['- x', '', '---', '', 'more']]) {
    card(A, { body, extra: ['approval-judge: user', 'priority: 1', '#gone'] })
    loseClosing(A)
    refused(/by hand/, ...editArgs(A, 'priority: 1', 'priority: 1\n---'))
    refused(/repair it by hand[^]*add a line `---` right below the last field/, 'set', A, 'priority', '3')
    for (const args of [['fix', A], ['move', A, 'dev']]) assert.doesNotMatch(cli(...args).out, /only .*edit.* can repair it|--at-line/)
    ok(...editArgs(A, '- x', '- y'))
    assert.match(read(A), /\napproval-judge: user\npriority: 1\n\n# p\n/)
  }
})

test('TRDD-BIARK6KN R6: a stray closing line above fields that nothing closes hides none of them', () => {
  card(A, { column: 'human_review', extra: [...RECORD, '#gone'] })
  loseClosing(A)
  damage(A, 'title: p', 'title: p', '---')
  for (const args of [['fix', A], ['set', A, 'priority', '3'], ['set', A, 'created-by', 'user']]) refused(/repair it by hand/, ...args)
  for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
  // The stray line may be moved or emptied; the TRDD stays unreadable until a person closes the header.
  ok('edit', A, '--no-bump', '--at-line', '4', '--expect', '---', '--replace', '', '--allow-empty-replace')
  for (const [from, to] of FORGED) refused(/refus/, ...editArgs(A, from, to))
  refused(/repair it by hand/, 'set', A, 'priority', '3')
})

test('TRDD-BIARK6KN R6: every field of the spec counts as part of the header, wherever a stray line stands', async () => {
  const { TRDD_FIELDS } = await lib('trdd-fields')
  const { parseFrontmatter } = await lib('gray-matter-nocache')
  const name = `TRDD-20261220_120000+0100-${A}-p.md`
  assert.ok(TRDD_FIELDS.size > 70)
  for (const field of TRDD_FIELDS) {
    if (field === 'trdd-id') continue
    // Below a stray line; and the same line as text above the first heading, the price of the rule.
    for (const text of [`---\ntrdd-id: ${A}\n---\n${field}: x\n---\n\n# p\n`, `---\ntrdd-id: ${A}\n---\n${field}: x\n\n# p\n`]) assert.throws(() => parseFrontmatter(text, name), /the header/, field)
    assert.doesNotThrow(() => parseFrontmatter(`---\ntrdd-id: ${A}\n---\n\nSome words.\n\n# p\n\n${field}: x\n`, name), field)
  }
  card(A)
  damage(A, '# p', 'status: we are nearly done', '', '# p')
  refused(/no line may look like a field/, 'set', A, 'priority', '3')
})

test('TRDD-BIARK6KN R6: with two rules in the text the advice is still a repair by hand, not to empty one of them', () => {
  card(A, { body: ['- x', '', '---', '', 'approval-judge: user', '', '---'], extra: ['priority: 1', '#gone'] })
  loseClosing(A)
  const { out } = cli('set', A, 'priority', '3')
  assert.match(out, /to repair it by hand: add a line/)
  assert.doesNotMatch(out, /--at-line/)
})

test('TRDD-BIARK6KN R6: no edit takes a header into that state, and an archived TRDD does not leave it either', () => {
  card(A, { extra: ['labels: [a', '# a comment', 'priority: 1'] })
  refused(/without a closing ---/, ...editArgs(A, 'labels: [a', '', '--allow-empty-replace'))
  ok(...editArgs(A, 'labels: [a', 'labels: [a]'))
  // The rules of an archived TRDD refuse these first: the one line they let through is no heading, so it cannot change where the text starts.
  const claim = '**Status:** Not started'
  card(A, { zone: 'archived', column: 'complete', body: [claim, '', '---', ''], extra: ['priority: 1', '#gone'] })
  loseClosing(A)
  refused(/refus/, ...editArgs(A, claim, '---'))
  refused(/refus/, ...editArgs(A, '# p', '', '--allow-empty-replace'))
})

test('TRDD-BIARK6KN R6: the price of the rule: a comment of the header with a blank line over it reads as the start of the text', () => {
  card(A, { extra: ['', '# why', 'priority: 1'] })
  refused(/no comment with a blank line over it/, 'set', A, 'priority', '3')
})

test('TRDD-BIARK6KN R6 control: a comment right below a field is no text of the card', () => {
  card(A, { extra: ['# why', 'priority: 1', '', 'effort: M'] })
  ok('set', A, 'priority', '3')
  ok(...editArgs(A, '- x', '---'))
  ok('set', A, 'priority', '4')
})

test('TRDD-RVOOBX7W R7: a list with a row at column 0 is replaced, and its TRDD is released', () => {
  for (const list of [['depends-on: [', `  TRDD-${B}`, ']'], ['depends-on:', `  - TRDD-${B}`, '# note', `  - TRDD-${B}`]]) {
    card(A, { column: 'blocked', extra: ['pre-block-column: dev', ...list, `blocked-by: [TRDD-${B}]`] })
    card(B, { column: 'ai_review' })
    ok('move', B, 'complete', '--approver', 'user')
    assert.deepEqual([seen(A).column, seen(A)['blocked-by']], ['dev', []], list.join())
    ok('set', A, 'depends-on', '[]')
  }
})

test('TRDD-JEMBX02E R8: edit names the right reason when the value of updated stands on the next row', () => {
  card(A)
  damage(A, 'updated: 2026-12-20T12:00:00+0100', 'updated:', '  2026-12-20T12:00:00+0100')
  refused(/more than one line/, ...editArgs(A, '- x', '- y').filter((x) => x !== '--no-bump'))
})

test('TRDD-JEMBX02E R9: an entry is protected in every form a list item has', () => {
  const entry = '2026-12-20T12:00:00+0100 — REFUSED by user.'
  for (const [heading, row] of [['## Approval log', ` - ${entry}`], ['## Approval log', `1. ${entry}`], ['## Approval log ##', `- ${entry}`]]) {
    card(A, { log: [row] })
    fs.writeFileSync(fileOf(A), read(A).replace('## Approval log', heading))
    refused(/append-only/, ...editArgs(A, row, row.replace('REFUSED', 'APPROVED')))
  }
})

test('TRDD-3AL1R021 R11: a hidden character does not move from the text into the header', () => {
  const hidden = String.fromCodePoint(0x202e)
  card(A, { body: [`a${hidden}b`] })
  refused(/hidden/, ...editArgs(A, `a${hidden}b`, 'ab'), '--at-line', lineOf(A, 'title: p'), '--expect', 'title: p', '--replace', `title: p${hidden}`)
  ok(...editArgs(A, `a${hidden}b`, 'ab'))
})

test('TRDD-YFM05I67: new --derived takes the new TRDD away again when the write in its parent fails', { skip: process.platform === 'win32' || process.getuid?.() === 0 }, () => {
  card(A)
  fs.chmodSync(path.join(DD, 'tasks'), 0o555)
  try {
    refused(/EACCES/, 'new', '--title', 'child', '--task-type', 'feature', '--author', 'main-agent@design', '--min-approval', 'user', '--parent', A, '--derived', 'eht')
  } finally {
    fs.chmodSync(path.join(DD, 'tasks'), 0o755)
  }
})
