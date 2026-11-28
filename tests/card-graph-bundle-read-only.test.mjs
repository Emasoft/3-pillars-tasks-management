// TRDD-P983VJ59 (TRDD-N5LFRS19 step 2b): bin/lib/card-graph.mjs is the importable card reader of the K94 oracle and must
// stay READ-ONLY. It is built from src/lib/pillar/card-graph.ts, whose import graph still reaches the write code of
// trdd-store.ts and pillar/edit.ts; only esbuild's tree shaking keeps that code out of the bundle. Tree shaking is not a
// contract, so these two tests pin the result: no write or process name in the text, and an import plus the three calls
// that change nothing in a sandboxed run.
//
// CARD_GRAPH_BUNDLE: when set, both tests read THAT file instead of bin/lib/card-graph.mjs. It exists only so the mutation
// check can show the tests fail on a bundle that writes; leave it unset in a normal run.
//
// The two tests are a PAIR, neither is sufficient alone: the text test is a substring match, so a built-up name such as
// 'write'+'FileSync' passes it; the sandbox test sees only writes under HOME, TMPDIR and the XDG_* folders (all inside one temp
// folder), so a write to any other absolute path passes it. Each covers what the other cannot (shown by mutation runs);
// a write that combines both evasions (built-up name AND a path outside the sandbox) passes both, a known gap.
//
// Runs the BUILT bundle (bin/lib/ must be current: the npm test script runs scripts/check-bundles.mjs first, which fails on a
// stale or missing bin/lib/, then ensure-dev-binding, build.mjs and tests/*.test.mjs, which includes this file). No Node 22-26 => FAIL loudly, never skip.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const BUNDLE = process.env.CARD_GRAPH_BUNDLE ?? path.join(ROOT, 'bin', 'lib', 'card-graph.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

/** Write and process names the swept bundle holds none of, and the write verbs of the CLI. */
const FORBIDDEN_NAMES = [
  'writeFile', 'appendFile', 'rename', 'unlink', 'rmSync', 'rmdir', 'mkdir', 'mkdtemp', 'copyFile', 'cpSync', 'symlink',
  'chmod', 'truncate', 'utimes', 'createWriteStream', 'child_process', 'spawn', 'execSync',
  'editTrdd', 'moveZone', 'editAt', 'archiveTrdd', 'withTrddLock', 'fsyncWrite',
]
const EXPORTS = ['walkCards', 'cardGraph', 'readyQueueInput']

/** The text of bin/lib/card-graph.mjs holds none of the write or process names, and it exports the three readers. */
test('card-graph bundle: no write or process name in its text, exports present', () => {
  assert.ok(fs.existsSync(BUNDLE), `${BUNDLE} does not exist: run npm run build`)
  const text = fs.readFileSync(BUNDLE, 'utf8')
  assert.ok(text.length > 0, `${BUNDLE} is empty`)
  for (const name of EXPORTS) {
    assert.ok(new RegExp(`export\\s*\\{[^}]*\\b${name}\\b`).test(text), `${BUNDLE} does not export ${name}`)
  }
  const found = FORBIDDEN_NAMES.filter((n) => text.includes(n))
  assert.deepEqual(found, [], `the card-graph bundle holds write or process names: ${found.join(', ')}`)
})

const card = (id, column, blockedBy) => [
  '---', `trdd-id: ${id}`, 'title: read-only probe', `column: ${column}`,
  'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100',
  'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
  'parent-trdd: null', 'npt: []', 'eht: []', `blocked-by: [${blockedBy.join(', ')}]`, 'implementation-commits: []', 'created-by: main',
  '---', '', `# TRDD-${id} probe`, '', '## Done when', '- [ ] one', '',
].join('\n')

/** Every entry of a folder tree as 'relative path, kind, size, mtimeMs', sorted. */
function snapshot(dir) {
  const rows = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      const s = fs.statSync(p)
      rows.push(`${path.relative(dir, p)} ${e.isDirectory() ? 'dir' : 'file'} ${s.size} ${s.mtimeMs}`)
      if (e.isDirectory()) walk(p)
    }
  }
  walk(dir)
  return rows.sort()
}

/** Importing the bundle and calling walkCards, cardGraph and readyQueueInput changes nothing in a sandboxed folder. */
test('card-graph bundle: import plus the three calls leave the sandbox folder unchanged (HOME, TMPDIR, XDG_*)', () => {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  assert.ok(fs.existsSync(BUNDLE), `${BUNDLE} does not exist: run npm run build`)
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'card-graph-ro-'))
  try {
    const sandbox = {}
    for (const name of ['home', 'tmp', 'xdg-config', 'xdg-cache', 'xdg-data', 'xdg-state']) {
      sandbox[name] = path.join(T, name)
      fs.mkdirSync(sandbox[name])
    }
    // Four cards in tasks/ and one in archived/; TASKA is blocked by TASKB, which is open (dev). Written by this test.
    const dd = path.join(T, 'proj', 'design')
    fs.mkdirSync(path.join(dd, 'tasks'), { recursive: true })
    fs.mkdirSync(path.join(dd, 'archived'), { recursive: true })
    const cards = [
      ['tasks', 'ROAAAA01', 'todo', ['ROAAAA02']],
      ['tasks', 'ROAAAA02', 'dev', []],
      ['tasks', 'ROAAAA03', 'todo', []],
      ['tasks', 'ROAAAA04', 'complete', []],
      ['archived', 'ROAAAA05', 'complete', []],
    ]
    for (const [zone, id, column, blockedBy] of cards) {
      fs.writeFileSync(path.join(dd, zone, `TRDD-20261104_100000+0100-${id}-probe.md`), card(id, column, blockedBy))
    }

    const child = `
      import { pathToFileURL } from 'node:url'
      const [bundle, designDir] = process.argv.slice(1)
      const lib = await import(pathToFileURL(bundle).href)
      const vanished = []
      const list = []
      for (const [c] of lib.walkCards(designDir, vanished)) list.push(c)
      const byId = new Map(list.map((c) => [c.id, c]))
      const graph = lib.cardGraph(designDir, byId)
      const blocked = list.filter((c) => graph.openBlockers(c).length > 0)
      const ready = lib.readyQueueInput(list)
      console.log(JSON.stringify({ cards: list.length, vanished: vanished.length, blocked: blocked.length, ready: ready.length }))
    `
    const env = {
      PATH: process.env.PATH, NO_COLOR: '1',
      HOME: sandbox.home, TMPDIR: sandbox.tmp,
      XDG_CONFIG_HOME: sandbox['xdg-config'], XDG_CACHE_HOME: sandbox['xdg-cache'],
      XDG_DATA_HOME: sandbox['xdg-data'], XDG_STATE_HOME: sandbox['xdg-state'],
    }
    const before = snapshot(T)
    const r = spawnSync(NODE, ['--input-type=module', '-e', child, BUNDLE, dd], { encoding: 'utf8', env })
    const after = snapshot(T)
    assert.equal(r.status, 0, `the child failed: ${r.stdout}${r.stderr}`)
    assert.deepEqual(JSON.parse(r.stdout.trim().split('\n').pop()), { cards: 5, vanished: 0, blocked: 1, ready: 5 }, r.stdout)
    assert.deepEqual(after, before, 'the sandbox folder changed while the bundle ran')
  } finally {
    // The temp folder is this test's own scratch in the system temp folder.
    fs.rmSync(T, { recursive: true, force: true })
  }
})
