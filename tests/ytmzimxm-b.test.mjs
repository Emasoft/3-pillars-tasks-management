// TRDD-YTMZIMXM boxes 5, 14, 15 and 16. Boxes 5 and 16 bundle the real TS source with the repo's esbuild into a scratch ESM file and run it
// in a child Node: index-open.ts uses extensionless imports and json-io.ts a parameter property, which
// --experimental-strip-types cannot load. Box 14 runs the built CLI (`fix --path`) on a card whose missing title makes fixCorpus
// rewrite it; box 15 runs the built CLI (bin/lib/trddgrep.mjs) on a fixture corpus, the way the other CLI tests do.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild')
const CLI = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const NODE = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' }).stdout.trim()

/** Bundles one TS source file into `outDir/bundle.mjs`. `external` keeps npm packages as imports resolved from `outDir`. */
function bundle(entry, outDir, external) {
  fs.mkdirSync(outDir, { recursive: true })
  const outfile = path.join(outDir, 'bundle.mjs')
  const args = [path.join(ROOT, entry), '--bundle', '--platform=node', '--format=esm', `--outfile=${outfile}`]
  if (external) args.push('--packages=external')
  const r = spawnSync(ESBUILD, args, { encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return outfile
}

/** Runs `body` as an ES module in a child Node from the repo root and returns the JSON it prints on stdout. */
function runChild(body) {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  const r = spawnSync(NODE, ['--no-warnings', '--input-type=module', '-e', body], { cwd: ROOT, encoding: 'utf8' })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return JSON.parse(r.stdout)
}

/** Writes one TRDD card in `column` whose body is `body`; `title` null leaves the title field out. Returns the file path. */
function card(designDir, id, column, body, title = 'state window probe') {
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

function lint(designDir) {
  const env = { ...process.env, HOME: os.tmpdir(), PILLARS_USER_DESIGN_DIR: path.join(designDir, '..', 'user'), NO_COLOR: '1' }
  const r = spawnSync(NODE, [CLI, '--design-dir', designDir, 'lint'], { encoding: 'utf8', env })
  assert.ok([0, 1].includes(r.status), r.stdout + r.stderr)
  return r.stdout + r.stderr
}

test('box 5 (index-open): when the body throws, a failing close() does not replace the body error; when the body succeeds, the close error propagates', () => {
  fs.mkdirSync(path.join(ROOT, 'reports_dev'), { recursive: true })
  const dir = fs.mkdtempSync(path.join(ROOT, 'reports_dev', 'ytmzimxm-b-'))
  try {
    const mod = bundle('src/lib/pillar/index-open.ts', dir, true)
    const out = runChild(`const m = await import(${JSON.stringify(mod)}); const out = { closeAttempts: 0 }
const closing = () => ({ close() { out.closeAttempts++; throw new Error('close failed') } })
try { m.runThenClose(closing(), () => { throw new Error('body failed') }) } catch (e) { out.bodyError = e.message }
try { m.runThenClose(closing(), () => 7) } catch (e) { out.okError = e.message }
console.log(JSON.stringify(out))`)
    assert.equal(out.bodyError, 'body failed', 'the close error replaced the body error')
    assert.equal(out.okError, 'close failed', 'a close error after a successful body must propagate')
    assert.equal(out.closeAttempts, 2, 'close() must be attempted on both paths')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('box 14 (fixCorpus): a repaired card is rewritten through a temp file and rename (new inode, no temp left), not an in-place truncating write', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b2-'))
  try {
    const designDir = path.join(T, 'proj', 'design')
    // No `title:` field: fixCorpus lifts the title from the H1 and rewrites the card through its write site.
    const file = card(designDir, 'YTMZB2FX', 'backburner', '# Title lifted from the H1', null)
    fs.chmodSync(file, 0o640)
    const inoBefore = fs.statSync(file).ino
    const r = spawnSync(NODE, [CLI, '--design-dir', designDir, 'fix', '--path', file], {
      encoding: 'utf8',
      env: { ...process.env, HOME: T, PILLARS_USER_DESIGN_DIR: path.join(T, 'user'), NO_COLOR: '1' },
    })
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(fs.readFileSync(file, 'utf8'), /^title: Title lifted from the H1$/m)
    assert.notEqual(fs.statSync(file).ino, inoBefore, 'the card kept its inode: it was written in place, not through a temp file and rename')
    assert.equal(fs.statSync(file).mode & 0o777, 0o640, 'the temp-plus-rename write changed the card file mode')
    assert.deepEqual(fs.readdirSync(path.dirname(file)).filter((f) => f.includes('.tmp')), [], 'a temp file was left behind')
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})

test('box 15 (STATE window): a STALE-COLUMN finding does not read text under a later heading as part of the STATE block', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b3-'))
  try {
    const designDir = path.join(T, 'proj', 'design')
    card(designDir, 'YTMZB3ST', 'dev', [
      '# TRDD-YTMZB3ST state window probe', '',
      '## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19',
      'Status: waiting on a human review.', '',
      '## Notes', 'This section says RESOLVED, but it is outside the STATE block.',
    ].join('\n'))
    assert.doesNotMatch(lint(designDir), /STALE-COLUMN/)
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})

test('box 15 (STATE window): a STATE block that itself reads RESOLVED still raises STALE-COLUMN (control for the test above)', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b3c-'))
  try {
    const designDir = path.join(T, 'proj', 'design')
    card(designDir, 'YTMZB3CT', 'dev', [
      '# TRDD-YTMZB3CT state window probe', '',
      '## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19',
      'Status: RESOLVED.', '',
      '## Notes', 'Nothing else.',
    ].join('\n'))
    assert.match(lint(designDir), /STALE-COLUMN/)
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})
test('box 15 (STATE window): a RESOLVED under a "### " sub-heading inside the STATE block still raises STALE-COLUMN', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b3s-'))
  try {
    const designDir = path.join(T, 'proj', 'design')
    card(designDir, 'YTMZB3SH', 'dev', [
      '# TRDD-YTMZB3SH state window probe', '',
      '## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19',
      '### Next', 'Status: RESOLVED.', '',
      '## Notes', 'Nothing else.',
    ].join('\n'))
    assert.match(lint(designDir), /STALE-COLUMN/)
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})
test('box 15 (STATE window): KNOWN LIMIT, a "# comment" line inside a fenced block of the STATE block ends the window early, so a RESOLVED after it is not read', () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b3f-'))
  try {
    const designDir = path.join(T, 'proj', 'design')
    card(designDir, 'YTMZB3FN', 'dev', [
      '# TRDD-YTMZB3FN state window probe', '',
      '## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-19',
      '```sh', '# comment inside a fence', '```', 'Status: RESOLVED.',
    ].join('\n'))
    assert.doesNotMatch(lint(designDir), /STALE-COLUMN/)
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})
test('box 16 (keepBackup): the backup stamp carries seconds (HHMMSS) and holds no colon', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b4-'))
  try {
    const file = path.join(dir, 'settings.json')
    fs.writeFileSync(file, '{"a":0}')
    const mod = bundle('src/lib/json-io.ts', path.join(dir, 'mod'), false)
    const out = runChild(`const m = await import(${JSON.stringify(mod)}); const r = await m.updateJson(${JSON.stringify(file)}, (d) => { d.a = 1 }); console.log(JSON.stringify({ backupPath: r.backupPath }))`)
    assert.ok(out.backupPath, 'no backup was taken')
    assert.match(path.basename(out.backupPath), /^settings\.json\.aim-bak-\d{4}-\d{2}-\d{2}_\d{6}-\d+-\d{6}$/)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('box 16 (keepBackup): pruning orders by stamp, then mtime within one second, then name; a backup from an older second goes first whatever its mtime', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-b4p-'))
  try {
    const file = path.join(dir, 'settings.json')
    fs.writeFileSync(file, '{"a":0}')
    const seed = (stamp, pid, sec) => {
      const p = `${file}.aim-bak-${stamp}-${pid}-000001`
      fs.writeFileSync(p, 'old')
      const t = Date.UTC(2001, 0, 1, 0, 0, sec) / 1000
      fs.utimesSync(p, t, t)
    }
    // Ten backups in ONE second from ten pids. Name order puts pid 10 first (unpadded "10" < "9"), but pid 10 holds the NEWEST mtime.
    for (const [pid, sec] of [[9, 1], [11, 2], [12, 3], [13, 4], [14, 5], [15, 6], [16, 7], [17, 8], [18, 9], [10, 10]]) seed('2001-01-01_000000', pid, sec)
    // One backup from an OLDER second with the newest mtime of all: the stamp, not the mtime, makes it the oldest.
    seed('2000-12-31_235959', 5, 99)
    // A pre-fix backup, stamped to the minute (YYYY-MM-DD_HHMM), in the same minute as the seconds set, with a newer mtime. Its shorter stamp sorts before the second-precision ones.
    seed('2001-01-01_0000', 6, 98)
    const mod = bundle('src/lib/json-io.ts', path.join(dir, 'mod'), false)
    runChild(`const m = await import(${JSON.stringify(mod)}); await m.updateJson(${JSON.stringify(file)}, (d) => { d.a = 1 }); console.log('{}')`)
    const left = fs.readdirSync(dir).filter((f) => f.startsWith('settings.json.aim-bak-'))
    assert.equal(left.length, 10, `expected BACKUP_KEEP=10 survivors, got ${left.length}`)
    assert.ok(!left.some((f) => f.includes('2000-12-31_235959')), 'a backup from an older second survived')
    assert.ok(!left.some((f) => f.includes('2001-01-01_0000-6-000001')), 'a pre-fix minute-stamped backup survived a same-minute second-stamped set it sorts before')
    assert.ok(left.some((f) => f.includes('2001-01-01_000000-10-000001')), 'the newest backup of the second (pid 10, latest mtime) was pruned')
    assert.ok(!left.some((f) => f.includes('2001-01-01_000000-9-000001')), 'the oldest backup of the second by mtime (pid 9) survived')
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})

test('TRDD-SN2U1GIM: updateJson and its backup never write into a file already at a predictable temp name', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sn2u1gim-'))
  try {
    const file = path.join(dir, 'settings.json')
    fs.writeFileSync(file, '{"a":0}')
    const mod = bundle('src/lib/json-io.ts', path.join(dir, 'mod'), false)
    // The child plants foreign files at the legacy names, which hold its own pid; a fixed clock makes the backup name knowable.
    const out = runChild(`const fs = await import('node:fs')
const Real = Date
globalThis.Date = class extends Real { constructor(...a) { super(...(a.length ? a : [Real.UTC(2026, 0, 1)])) } }
const m = await import(${JSON.stringify(mod)})
const file = ${JSON.stringify(file)}
const planted = [file + '.tmp.' + process.pid + '.1', file + '.tmp.' + process.pid + '.2', file + '.aim-bak-2026-01-01_000000-' + process.pid + '-000001.tmp']
for (const p of planted) fs.writeFileSync(p, 'foreign')
const r = await m.updateJson(file, (d) => { d.a = 1 })
console.log(JSON.stringify({ backup: fs.readFileSync(r.backupPath, 'utf8'), planted: planted.map((p) => fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null), temps: fs.readdirSync(${JSON.stringify(dir)}).filter((f) => f.includes('.tmp')).length }))`)
    assert.deepEqual(out.planted, ['foreign', 'foreign', 'foreign'], 'a foreign file at a predictable temp name was written into or renamed away')
    assert.equal(out.temps, 3, 'the write left a temp of its own behind')
    assert.equal(out.backup, '{"a":0}')
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).a, 1)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
