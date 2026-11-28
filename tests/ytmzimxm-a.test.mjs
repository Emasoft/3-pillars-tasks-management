// TRDD-YTMZIMXM (four boxes of the 2026-11-19 scan): the edit-guard date check, an unused import, the wait-for ring
// through eht edges, and the resolution of an all-hex v2 id cited by file stem. Boxes 3 and 4 run the BUILT CLI
// (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus; box 1 bundles the guard with esbuild; box 2 is a source check. No Node 22-26 => FAIL loudly.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()

/** Runs the built CLI against the scratch corpus `dd` under the fake home `home`. */
function cli(home, dd, args) {
  assert.ok(NODE, 'no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped')
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  const r = spawnSync(NODE, [DIST, '--design-dir', dd, ...args], { encoding: 'utf8', env: { ...process.env, HOME: home, NO_COLOR: '1' } })
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}

/** Makes a fresh scratch corpus (tasks/ and archived/) and runs `body(home, dd)`; the temp tree is always removed. */
function withCorpus(body) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-a-'))
  try {
    const dd = path.join(t, 'proj', 'design')
    for (const z of ['tasks', 'archived']) fs.mkdirSync(path.join(dd, z), { recursive: true })
    body(t, dd)
  } finally {
    fs.rmSync(t, { recursive: true, force: true })
  }
}

/** Writes one card. `stem` is the file name after the timestamp, so a test can cite a card by its file stem. */
function writeCard(dd, id, o = {}) {
  const { stem = `${id}-probe`, zone = 'tasks', column = 'dev', parent = null, npt = [], eht = [], blockedBy = [] } = o
  const fm = [
    '---', `trdd-id: ${id}`, `title: ytmzimxm probe ${id}`, `column: ${column}`,
    'created: 2026-11-03T12:00:00+0100', 'updated: 2026-11-03T12:00:00+0100',
    'current-owner: main', 'assignee: main', 'task-type: feature', 'min-approval-requirement: none',
    'release-via: none', `parent-trdd: ${parent ?? 'null'}`, `npt: [${npt.join(', ')}]`, `eht: [${eht.join(', ')}]`,
    `blocked-by: [${blockedBy.join(', ')}]`, 'implementation-commits: []', 'created-by: main',
  ]
  if (parent) fm.push('derived: true')
  fm.push('---', '', `# TRDD-${id} probe`, '')
  fs.writeFileSync(path.join(dd, zone, `TRDD-20261103_120000+0100-${stem}.md`), fm.join('\n'))
}

// Box 1: `isIsoDate` in src/lib/trdd-edit-guard.ts accepted 2026-02-30 (JS Date rolls it to 2026-03-02). A date that does
// not exist on the calendar must be refused; real dates, including an early-morning +0200 stamp whose UTC day differs,
// must stay accepted. The guard is reached only through editTrdd (no CLI verb calls it), so it is bundled with esbuild and
// called directly, the same way positional-args.test.mjs does (TRDD-KHR08EBL).
test('box 1: validateTrddFieldEdits refuses a day that does not exist on the calendar, and accepts real dates', async () => {
  const { buildSync } = await import('esbuild')
  const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ytmzimxm-a-guard-'))
  try {
    const out = path.join(t, 'trdd-edit-guard.mjs')
    buildSync({
      entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-edit-guard.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
      bundle: true, format: 'esm', platform: 'node', target: 'node22', external: ['better-sqlite3'], logLevel: 'silent',
      banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
    })
    const { validateTrddFieldEdits } = await import(pathToFileURL(out).href)
    const current = { column: 'backburner' }
    for (const bad of ['2026-02-30', '2026-02-29', '2026-02-30T10:00:00+0100']) {
      const r = validateTrddFieldEdits({ created: bad }, current, () => true, 'tasks')
      assert.equal(r.ok, false, `${bad} must be refused`)
      assert.ok(r.error.includes('does not parse as an ISO-8601 date'), r.error)
    }
    for (const good of ['2024-02-29', '2026-06-02', '2026-06-02T00:30:00+0200']) {
      assert.deepEqual(validateTrddFieldEdits({ created: good }, current, () => true, 'tasks'), { ok: true }, `${good} must stay accepted`)
    }
  } finally {
    fs.rmSync(t, { recursive: true, force: true })
  }
})

// Box 2: `parseDecisionBlocker` was imported by src/lib/trdd-edit-guard.ts but never used. The check reads the import
// block only, so a WHY comment elsewhere in the file may name the identifier without tripping it.
test('box 2: trdd-edit-guard.ts does not import parseDecisionBlocker, which it never uses', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'trdd-edit-guard.ts'), 'utf8')
  const block = /import \{([^}]*)\} from '\.\/trdd-vocabulary'/.exec(src)
  assert.ok(block, 'the trdd-vocabulary import block must exist')
  assert.ok(!/\bparseDecisionBlocker\b/.test(block[1]), 'parseDecisionBlocker is still imported')
})

// Box 3: `findOrderCycles` in src/lib/trdd-graph.ts followed blocked-by and npt but not eht, so a wait-for ring that
// passes through an eht edge went unreported. Ring here: PARA0001 -eht-> QQQQ0001 -blocked-by-> RRRR0001 -blocked-by-> PARA0001.
test('box 3: a three-card wait-for ring through an eht edge is reported as an order cycle', () => {
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', eht: ['QQQQ0001'] })
    writeCard(dd, 'QQQQ0001', { column: 'blocked', parent: 'PARA0001', blockedBy: ['RRRR0001'] })
    writeCard(dd, 'RRRR0001', { column: 'blocked', blockedBy: ['PARA0001'] })
    const r = cli(home, dd, ['lint', '--rule', 'GRAPH-ORDER-CYCLE'])
    const out = r.stdout + r.stderr
    assert.ok(out.includes('wait-for ring'), `the eht ring must be reported: ${out}`)
    for (const id of ['PARA0001', 'QQQQ0001', 'RRRR0001']) assert.ok(out.includes(id), `ring names ${id}: ${out}`)
  })
})

// Box 3, two-card case: PARA0001 -eht-> QQQQ0001 -blocked-by-> PARA0001 is ONE ring, so the new eht edge must not
// make it a second finding. The lint summary line counts errors; it must read exactly one.
test('box 3: a two-card wait-for ring through an eht edge is reported exactly once', () => {
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', eht: ['QQQQ0001'] })
    writeCard(dd, 'QQQQ0001', { column: 'blocked', parent: 'PARA0001', blockedBy: ['PARA0001'] })
    const r = cli(home, dd, ['lint', '--rule', 'GRAPH-ORDER-CYCLE'])
    const out = r.stdout + r.stderr
    assert.ok(out.includes('wait-for ring'), `the two-card eht ring must be reported: ${out}`)
    assert.match(out, /\b1 error\b/, `one ring must be one finding: ${out}`)
  })
})

// Box 4: an all-hex v2 id cited by file stem (`TRDD-ABCDEF12-npt-foo`, card file `…-ABCDEF12-npt-foo.md`) was kept whole
// as a v1 slug and resolved to no card. It must resolve to that card. Three corpora, one case each, so each lint finding's
// detail line is unambiguous: (a) the stem citation of an existing card resolves, with a clean exit, and a control without
// the card shows the same citation IS reported; (b) a v1 slug whose prefix names no card stays DANGLING-V1-SLUG; (c) the #166
// shape, a card citing its OWN `<its-id>-npt-…` slug, stays DANGLING-V1-SLUG with no ring.
test('box 4: an all-hex v2 id cited by file stem resolves, while real v1 slugs stay DANGLING-V1-SLUG', () => {
  const rules = 'GRAPH-CHILD-MISSING,GRAPH-DANGLING-V1-SLUG,GRAPH-ORDER-CYCLE,GRAPH-UNCLAIMED,GRAPH-PARENT-MISMATCH,GRAPH-TWO-PARENTS'
  const lint = (home, dd) => {
    const r = cli(home, dd, ['lint', '--rule', rules])
    return { status: r.status, out: r.stdout + r.stderr }
  }
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', npt: ['TRDD-ABCDEF12-npt-foo'] })
    writeCard(dd, 'ABCDEF12', { stem: 'ABCDEF12-npt-foo', parent: 'PARA0001' })
    const { out } = lint(home, dd)
    assert.ok(out.includes('no findings match the filter'), `the stem citation resolves, so lint finds nothing: ${out}`)
    assert.ok(!out.includes('ABCDEF12-NPT-FOO'), `the stem citation must not be reported: ${out}`)
  })
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', npt: ['TRDD-ABCDEF12-npt-foo'] })
    const { out } = lint(home, dd)
    assert.ok(out.includes('npt names ABCDEF12-NPT-FOO — a v1-era derived-task slug'), `control names the citation: ${out}`)
  })
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', npt: ['TRDD-BCDEF123-npt-legacy'] })
    const { out } = lint(home, dd)
    assert.ok(out.includes('npt names BCDEF123-NPT-LEGACY — a v1-era derived-task slug'), `a v1 slug naming no card stays DANGLING-V1-SLUG: ${out}`)
  })
  withCorpus((home, dd) => {
    writeCard(dd, 'DCCB0B8A', { stem: 'DCCB0B8A-pane-other', npt: ['DCCB0B8A-npt-pane-record'] })
    const { out } = lint(home, dd)
    assert.ok(out.includes('npt names DCCB0B8A-NPT-PANE-RECORD — a v1-era derived-task slug'), `the #166 self-slug stays DANGLING-V1-SLUG: ${out}`)
    assert.ok(!out.includes('wait-for ring'), `a v1 slug must not fold into its author and form a self-ring: ${out}`)
  })
})

// Claim keys (regression guard, not one of the four boxes): an npt/eht ref spelled in lower case or with a TRDD- prefix
// normalizes to the same 8-char id, so its child is still claimed. checkTrddInvariants keys claims by the resolved card id;
// this test fails if that keying ever stops matching a non-canonical spelling (a child would be reported unclaimed).
test('claims: lower-case and TRDD--prefixed npt/eht refs still claim their derived children', () => {
  withCorpus((home, dd) => {
    writeCard(dd, 'PARA0001', { column: 'dev', npt: ['trdd-bbbb2222'], eht: ['TRDD-cccc3333'] })
    writeCard(dd, 'BBBB2222', { parent: 'PARA0001' })
    writeCard(dd, 'CCCC3333', { parent: 'PARA0001' })
    const r = cli(home, dd, ['lint', '--rule', 'GRAPH-CHILD-MISSING,GRAPH-UNCLAIMED,GRAPH-PARENT-MISMATCH,GRAPH-TWO-PARENTS,GRAPH-KIND-MISMATCH'])
    const out = r.stdout + r.stderr
    assert.ok(out.includes('no findings match the filter'), `every spelling claims its child: ${out}`)
  })
})
