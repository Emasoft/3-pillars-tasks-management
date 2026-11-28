// TRDD-YTMZIMXM box 18. `trddgrep fix <id>` reads the corpus and writes the card; it must hold the card's identity lock
// (trddLockKey, the lock the store verbs take) across both steps. The lock key is read from the real trdd-store module,
// bundled as ytmzimxm-b.test.mjs does; the CLI under test is the built bin/lib/trddgrep.mjs.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()
// Well under withJsonLock's LOCK_MAX_WAIT_MS (20 s) and STALE_LOCK_MS (30 s) in src/lib/json-io.ts, so the waiter neither times out nor breaks the lock.
const LOCK_HOLD_MS = 8000

/** Writes one TRDD card in `column` whose body is `body`; `title` null leaves the title field out. Returns the file path. */
function card(designDir, id, column, body, title = 'lock probe') {
  const dir = path.join(designDir, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261023_130000+0200-${id}-probe.md`)
  fs.writeFileSync(file, [
    '---', `trdd-id: ${id}`, ...(title === null ? [] : [`title: ${title}`]), `column: ${column}`,
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature',
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', body,
  ].join('\n'))
  return file
}

/** The lock path trddLockKey gives for `id` in `designDir`. The real module is bundled into a scratch folder under ROOT/reports_dev, so its npm packages resolve from ROOT/node_modules; the folder is removed after the query. */
function lockKey(designDir, id) {
  fs.mkdirSync(path.join(ROOT, 'reports_dev'), { recursive: true })
  const outDir = fs.mkdtempSync(path.join(ROOT, 'reports_dev', 'ytmzimxm-c-'))
  try {
    const mod = path.join(outDir, 'bundle.mjs')
    const b = spawnSync(ESBUILD, [path.join(ROOT, 'src', 'lib', 'trdd-store.ts'), '--bundle', '--platform=node', '--format=esm', '--packages=external', `--outfile=${mod}`], { encoding: 'utf8' })
    assert.equal(b.status, 0, b.stdout + b.stderr)
    const r = spawnSync(NODE, ['--no-warnings', '--input-type=module', '-e',
      `const m = await import(${JSON.stringify(mod)}); console.log(JSON.stringify(m.trddLockKey(${JSON.stringify(designDir)}, ${JSON.stringify(id)})))`],
    { cwd: ROOT, encoding: 'utf8' })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    return JSON.parse(r.stdout)
  } finally {
    fs.rmSync(outDir, { recursive: true, force: true })
  }
}

test('box 18 (fix lock): trddgrep fix does not write a card while another writer holds its lock, and writes it after release', async () => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-c-'))
  let lockDir = null
  let child = null
  try {
    const designDir = path.join(T, 'proj', 'design')
    const id = 'YTMZCFIX'
    // No `title:` field: fixCorpus lifts the title from the H1 and rewrites the card (the same repair ytmzimxm-b.test.mjs box 14 relies on).
    const file = card(designDir, id, 'backburner', '# Title lifted from the H1', null)
    const original = fs.readFileSync(file, 'utf8')
    // withJsonLock holds the key as a directory named `${key}.lock`, created by a non-recursive mkdir (json-io.ts acquireLock).
    lockDir = `${lockKey(designDir, id)}.lock`
    fs.mkdirSync(lockDir)
    const env = { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user'), NO_COLOR: '1' }
    child = spawn(NODE, [CLI, '--design-dir', designDir, 'fix', id], { env })
    let out = ''
    child.stdout.on('data', (d) => { out += d })
    child.stderr.on('data', (d) => { out += d })
    const exited = new Promise((resolve) => child.on('close', (status) => resolve(status)))
    // Ends early when fix exits. A fixed fix verb is still waiting on the lock at this bound; HEAD's fix exits before it.
    await Promise.race([exited, new Promise((resolve) => setTimeout(resolve, LOCK_HOLD_MS))])
    const whileLocked = fs.readFileSync(file, 'utf8')
    const stillRunning = child.exitCode === null
    fs.rmSync(lockDir, { recursive: true, force: true })
    lockDir = null
    assert.equal(whileLocked, original, 'the card was written while its lock was held')
    assert.ok(stillRunning, 'fix exited while the lock was held')
    assert.equal(await exited, 0, out)
    assert.match(fs.readFileSync(file, 'utf8'), /^title: Title lifted from the H1$/m)
  } finally {
    if (child && child.exitCode === null) child.kill()
    if (lockDir) fs.rmSync(lockDir, { recursive: true, force: true })
    fs.rmSync(T, { recursive: true, force: true })
  }
})
