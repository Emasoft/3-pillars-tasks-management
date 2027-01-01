// TRDD-KU91EW63 (issue 50): `move` and `archive` refuse a move that skips columns, let it through with --allow-skip and a reason, and log every
// move. The table itself is pinned by column-transitions.test.mjs. The first tests run src/lib/column-order.ts, the others the BUILT CLI.
import { test, before, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { buildSync } from 'esbuild'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ID = 'AAAA1111'
let T, DD, orderBreach

before(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'column-order-'))
  try {
    const out = path.join(dir, 'order.mjs')
    buildSync({
      entryPoints: [path.join(ROOT, 'src/lib/column-order.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
      bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
      banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    })
    ;({ orderBreach } = await import(pathToFileURL(out).href))
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
beforeEach(() => {
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'column-order-'))
  DD = path.join(T, 'proj', 'design')
  for (const zone of ['tasks', 'archived']) fs.mkdirSync(path.join(DD, zone), { recursive: true })
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

const legal = (from, to, fields = {}) => assert.equal(orderBreach(from, to, fields), null, `${from} -> ${to} ${JSON.stringify(fields)}`)
const breaks = (from, to, why, fields = {}) => {
  const breach = orderBreach(from, to, fields)
  assert.ok(breach, `${from} -> ${to} ${JSON.stringify(fields)} was let through`)
  assert.match(breach.why, why)
}

test('one column forward is legal, all the way, with every review asked for', () => {
  const fields = { 'review-requirements': ['human-review'], 'min-approval-requirement': 'user' }
  const board = ['planned', 'backburner', 'approval', 'design', 'design_ai_review', 'design_human_review', 'todo', 'verify_assumptions', 'plan', 'dispatch', 'dev', 'testing', 'ai_review', 'human_review', 'complete']
  for (const [via, tail] of [['publish', ['publish', 'published']], ['deploy', ['deploy', 'live', 'live_auditing']]]) {
    const all = [...board, ...tail]
    all.slice(1).forEach((to, i) => legal(all[i], to, { ...fields, 'release-via': via }))
    // Two at once skips the one between.
    all.slice(2).forEach((to, i) => breaks(all[i], to, new RegExp(`^it would skip ${all[i + 1]}$`), { ...fields, 'release-via': via }))
  }
})

test('a refused move names every column it would skip and the one to go to', () => {
  const breach = orderBreach('todo', 'testing', {})
  assert.equal(breach.why, 'it would skip verify_assumptions, plan, dispatch, dev')
  assert.match(breach.instead, /'verify_assumptions' first/)
  assert.match(breach.log, /verify_assumptions, plan, dispatch, dev/)
})

test('a column that does not apply to the TRDD is not asked for', () => {
  legal('ai_review', 'complete')
  legal('ai_review', 'complete', { 'review-requirements': [] })
  legal('ai_review', 'complete', { 'review-requirements': ['security-review'] })
  breaks('ai_review', 'complete', /human_review/, { 'review-requirements': ['security-review', 'human-review'] })
  breaks('ai_review', 'complete', /human_review/, { 'review-requirements': 'human-review' })
  legal('design_ai_review', 'todo', { 'min-approval-requirement': 'none' })
  breaks('design_ai_review', 'todo', /design_human_review/)
  breaks('design_ai_review', 'todo', /design_human_review/, { 'min-approval-requirement': 'user' })
  for (const from of ['planned', 'backburner']) {
    legal(from, 'design', { approved: true })
    legal(from, 'design', { approved: 'true' })
    breaks(from, 'design', /approval/, { approved: false })
    breaks(from, 'design', /approval/)
  }
})

test('completed counts as complete', () => {
  legal('ai_review', 'completed')
  legal('completed', 'complete')
  breaks('dev', 'completed', /testing, ai_review/)
  legal('completed', 'publish', { 'release-via': 'publish' })
})

test('going back is legal from everywhere', () => {
  for (const [from, to] of [['testing', 'dev'], ['ai_review', 'dev'], ['design_ai_review', 'design'], ['dev', 'todo'], ['published', 'planned'], ['live_auditing', 'complete']]) legal(from, to)
})

test('blocked, failed, superseded and cancelled are entered from everywhere', () => {
  for (const to of ['blocked', 'failed', 'superseded', 'cancelled']) for (const from of ['planned', 'todo', 'complete', 'live', 'failed', 'blocked', '']) legal(from, to)
})

test('a TRDD leaves blocked or failed no further than the column it held before', () => {
  for (const [from, field] of [['blocked', 'pre-block-column'], ['failed', 'pre-fail-column']]) {
    for (const to of ['dev', 'todo', 'backburner']) legal(from, to, { [field]: 'dev' })
    breaks(from, 'testing', /^'dev' is the last column it held/, { [field]: 'dev' })
    breaks(from, 'complete', /^'dev' is the last column it held/, { [field]: 'dev' })
    // No record, or one that names a column that is no place in the order.
    for (const record of [undefined, '', 'blocked', 'superseded', 'nonsense']) {
      legal(from, 'backburner', { [field]: record })
      breaks(from, 'approval', /./, { [field]: record })
      breaks(from, 'dev', /./, { [field]: record, approved: true })
    }
  }
  // The record of the other column says nothing.
  breaks('blocked', 'dev', /no column/, { 'pre-fail-column': 'dev' })
})

test('a TRDD in a column with no place in the order goes no further than backburner', () => {
  for (const from of ['superseded', 'cancelled', '', 'nonsense', 'constructor']) {
    legal(from, 'backburner')
    breaks(from, 'todo', /no place in the order/)
  }
})

test('a proposal is approved before it goes anywhere else', () => {
  for (const from of ['proposal', 'refused']) {
    legal(from, 'superseded')
    for (const to of ['backburner', 'dev', 'complete']) breaks(from, to, /not approved yet/)
  }
  legal('proposal', 'planned')
  assert.match(orderBreach('proposal', 'complete', {}).instead, /'planned'/)
  // TRDD-MY723WF9: a refused proposal is proposed again before it is approved.
  breaks('refused', 'planned', /refused/)
  for (const to of ['planned', 'complete']) assert.match(orderBreach('refused', to, {}).instead, /'proposal'/)
})

test('a column of the other release way is refused, and none has neither', () => {
  breaks('complete', 'deploy', /release-via is publish/, { 'release-via': 'publish' })
  breaks('complete', 'publish', /release-via is deploy/, { 'release-via': 'deploy' })
  for (const via of [undefined, 'none', 'nonsense', 'constructor']) for (const to of ['publish', 'published', 'deploy', 'live']) breaks('complete', to, /release-via is/, { 'release-via': via })
  legal('live', 'publish', { 'release-via': 'deploy' })
})

const fileOf = (zone = 'tasks') => path.join(DD, zone, `TRDD-20261103_120000+0100-${ID}-probe.md`)
function card(column, more = []) {
  fs.writeFileSync(fileOf(), [
    '---', `trdd-id: ${ID}`, 'title: probe', `column: ${column}`, 'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'created-by: main', 'task-type: feature', 'min-approval-requirement: none', ...more, '---', '', '# probe', '', '## Acceptance', '', '- [x] one', '',
  ].join('\n'))
}
const cli = (...args) => {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs'), '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' } })
  return { status: r.status, out: r.stdout + r.stderr }
}
const logOf = (zone) => fs.readFileSync(fileOf(zone), 'utf8').split('## Approval log')[1] ?? ''
function refused(said, ...args) {
  const was = fs.readFileSync(fileOf(), 'utf8')
  const r = cli(...args)
  assert.equal(r.status, 2, r.out)
  assert.match(r.out, said)
  assert.equal(fs.readFileSync(fileOf(), 'utf8'), was, 'a refused move wrote the card')
}
function done(...args) {
  const r = cli(...args)
  assert.equal(r.status, 0, r.out)
}

test('move refuses a skip, writes nothing and says what to do', () => {
  card('todo')
  refused(/cannot move from 'todo' to 'dev': it would skip verify_assumptions, plan, dispatch\. Move it to 'verify_assumptions' first.*--allow-skip/, 'move', ID, 'dev')
  refused(/cannot move from 'todo' to 'dev'/, 'move', ID, 'dev', '--reason', 'a reason alone is not enough')
  refused(/--allow-skip needs --reason/, 'move', ID, 'dev', '--allow-skip')
  refused(/--allow-skip needs --reason/, 'move', ID, 'dev', '--allow-skip', '--reason', ' ')
})

test('move --allow-skip with a reason goes through, and the log names what was skipped', () => {
  card('todo')
  done('move', ID, 'dev', '--allow-skip', '--reason', 'a typo in one word')
  assert.match(logOf(), /^- \S+ — column → dev\. a typo in one word\. Skipped verify_assumptions, plan, dispatch \(--allow-skip\)\.$/m)
})

test('--allow-skip on a move that skips nothing says nothing of a skip', () => {
  card('todo')
  done('move', ID, 'verify_assumptions', '--allow-skip', '--reason', 'next')
  assert.match(logOf(), /column → verify_assumptions\. next\.$/m)
})

test('a move without a reason and without an approver is logged too', () => {
  card('dev')
  done('move', ID, 'testing')
  assert.match(logOf(), /^- \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d{4} — column → testing\.$/m)
})

test('move into the archive is judged in the same way', () => {
  card('dev')
  refused(/it would skip testing, ai_review/, 'move', ID, 'complete', '--approver', 'user')
  done('move', ID, 'complete', '--approver', 'user', '--allow-skip', '--reason', 'done elsewhere')
  assert.match(logOf('archived'), /COMPLETE by user\. done elsewhere\. Skipped testing, ai_review \(--allow-skip\)\.$/m)
})

test('archive --as completed is judged, archive as it is and as cancelled are not', () => {
  card('dev')
  refused(/it would skip testing, ai_review/, 'archive', ID, '--as', 'completed', '--approver', 'user')
  done('archive', ID, '--as', 'completed', '--approver', 'user', '--allow-skip', '--reason', 'done elsewhere')
  assert.match(logOf('archived'), /Skipped testing, ai_review \(--allow-skip\)\./)
  for (const as of [[], ['--as', 'cancelled']]) {
    fs.rmSync(fileOf('archived'))
    card('todo')
    done('archive', ID, ...as, '--approver', 'user')
  }
})

test('--allow-skip does not pass the other gates', () => {
  card('dev')
  fs.writeFileSync(fileOf(), fs.readFileSync(fileOf(), 'utf8').replace('- [x] one', '- [ ] one'))
  refused(/still unchecked/, 'move', ID, 'complete', '--approver', 'user', '--allow-skip', '--reason', 'x')
})
