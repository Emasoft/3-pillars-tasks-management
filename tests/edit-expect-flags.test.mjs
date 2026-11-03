// TRDD-39L1CR6B: an `edit` given BOTH --expect and --expect-blank must exit 2 with a usage error naming both flags,
// in either order, through prrdgrep, specgrep and trddgrep, and leave the file byte-identical. Before the fix the
// blank branch of runPillarEdit returned without reading --expect, so a stale --expect plus --expect-blank skipped
// the compare-and-swap and deleted the blank line, exit 0. Positive controls pin that --expect-blank alone still
// deletes a blank line and --expect alone still does its compare-and-swap (stale => STALE, exit 2; fresh => write).
// Runs the BUILT CLIs (dist/*.mjs) under a fake HOME. No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T, DD

// One record per pillar, each followed by a BLANK line (`blank`) and a CONTENT line (`text`) the edits aim at.
const TOOLS = {
  prrdgrep: {
    rel: 'requirements/PRRD.md', id: 'G1.1', blank: 6, textLine: 7, text: '- **G2.1** — second rule',
    // The PRRD grammar gate refuses a text change without a version bump, so the fresh write bumps G2.1 to G2.2.
    fresh: '- **G2.2** — second rule changed',
    body: '# PRRD\n\n## Golden\n\n- **G1.1** — first rule\n\n- **G2.1** — second rule\n',
  },
  specgrep: {
    rel: 'specs/s.md', id: 'AB-CD-01', blank: 4, textLine: 5, text: '`AB-CD-02` **two** — second clause',
    fresh: '`AB-CD-02` **two** — second clause changed',
    body: '# Spec\n\n`AB-CD-01` **one** — first clause\n\n`AB-CD-02` **two** — second clause\n',
  },
  trddgrep: {
    rel: 'tasks/TRDD-20261023_130000+0200-AAAA1111-probe.md', id: 'AAAA1111', blank: 10, textLine: 11, text: '# TRDD-AAAA1111 probe',
    fresh: '# TRDD-AAAA1111 probe changed',
    body: [
      '---', 'trdd-id: AAAA1111', 'title: expect flags probe', 'column: backburner',
      'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
      'current-owner: main', 'task-type: feature', '---', '', '# TRDD-AAAA1111 probe', '', 'body line', '',
    ].join('\n'),
  },
}
function cli(tool, args) {
  return spawnSync(NODE, [path.join(ROOT, 'dist', `${tool}.mjs`), '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' },
  })
}
const file = (tool) => path.join(DD, TOOLS[tool].rel)
const STALE = 'this text is not on that line'

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-expect-flags-'))
  DD = path.join(T, 'proj', 'design')
  for (const t of Object.values(TOOLS)) {
    fs.mkdirSync(path.dirname(path.join(DD, t.rel)), { recursive: true })
    fs.writeFileSync(path.join(DD, t.rel), t.body)
  }
})
// WHY the guard: when beforeEach fails (no Node 22-25) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

for (const tool of Object.keys(TOOLS)) {
  const { id, blank, textLine, text, fresh: freshText, body } = TOOLS[tool]

  for (const [order, flags] of [
    ['--expect then --expect-blank', ['--expect', STALE, '--expect-blank']],
    ['--expect-blank then --expect', ['--expect-blank', '--expect', STALE]],
  ]) {
    test(`${tool} edit: ${order} on one edit exits 2 naming both flags, file byte-identical`, () => {
      const before = fs.readFileSync(file(tool))
      const r = cli(tool, ['edit', id, '--at-line', String(blank), ...flags, '--replace', '', '--allow-empty-replace'])
      assert.equal(r.status, 2, r.stdout + r.stderr)
      assert.match(r.stderr, /edit #1 has both --expect and --expect-blank/)
      assert.equal(r.stdout, '')
      assert.ok(fs.readFileSync(file(tool)).equals(before), 'file changed')
    })
  }

  test(`${tool} edit: both comparands on the SECOND edit of a batch refuse the whole batch, naming edit #2`, () => {
    const before = fs.readFileSync(file(tool))
    const r = cli(tool, [
      'edit', id,
      '--at-line', String(textLine), '--expect', text, '--replace', freshText,
      '--at-line', String(blank), '--expect-blank', '--expect', STALE, '--replace', '', '--allow-empty-replace',
    ])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /edit #2 has both --expect and --expect-blank/)
    assert.ok(fs.readFileSync(file(tool)).equals(before), 'file changed')
  })

  test(`${tool} edit: --expect-blank alone still deletes the blank line (positive control)`, () => {
    const r = cli(tool, ['edit', id, '--at-line', String(blank), '--expect-blank', '--replace', '', '--allow-empty-replace'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    const want = body.split('\n')
    want.splice(blank - 1, 1)
    assert.equal(fs.readFileSync(file(tool), 'utf8'), want.join('\n'))
  })

  test(`${tool} edit: --expect alone still does its compare-and-swap — stale exits 2 unchanged, fresh writes (positive control)`, () => {
    const before = fs.readFileSync(file(tool))
    const stale = cli(tool, ['edit', id, '--at-line', String(textLine), '--expect', STALE, '--replace', 'X'])
    assert.equal(stale.status, 2, stale.stdout + stale.stderr)
    assert.match(stale.stdout + stale.stderr, /STALE/)
    assert.ok(fs.readFileSync(file(tool)).equals(before), 'stale edit changed the file')

    const fresh = cli(tool, ['edit', id, '--at-line', String(textLine), '--expect', text, '--replace', freshText])
    assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr)
    assert.equal(fs.readFileSync(file(tool), 'utf8'), body.replace(text, freshText))
  })
}
