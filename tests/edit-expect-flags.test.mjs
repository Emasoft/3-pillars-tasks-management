// TRDD-39L1CR6B: an `edit` given BOTH --expect and --expect-blank must exit 2 with a usage error naming both flags,
// in either order, through prrdgrep, specgrep and trddgrep, and leave the file byte-identical. Before the fix the
// blank branch of runPillarEdit returned without reading --expect, so a stale --expect plus --expect-blank skipped
// the compare-and-swap and deleted the blank line, exit 0. Positive controls pin that --expect-blank alone still
// deletes a blank line and --expect alone still does its compare-and-swap (stale => STALE, exit 2; fresh => write).
// Runs the BUILT CLIs (bin/lib/*.mjs) under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
let T, DD

// One record per pillar, each followed by a BLANK line (`blank`) and a CONTENT line (`text`) the edits aim at.
const TOOLS = {
  prrdgrep: {
    rel: 'requirements/PRRD.md', id: 'S1.1', blank: 10, textLine: 11, text: '- **S2.1** — second rule',
    // The PRRD grammar gate refuses a text change without a version bump, so the fresh write bumps S2.1 to S2.2.
    // SILVER on purpose (TRDD-QC1CPVQ5): a GOLDEN rule now needs --user to edit, which is not what this file tests.
    fresh: '- **S2.2** — second rule changed',
    // TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the fixture carries both (4 lines on top).
    body: '---\nprrd-version: 0.1\nupdated: 2026-10-23T13:00:00+0200\n---\n# PRRD\n\n## Silver\n\n- **S1.1** — first rule\n\n- **S2.1** — second rule\n',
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
  return spawnSync(NODE, [path.join(ROOT, 'bin', 'lib', `${tool}.mjs`), '--design-dir', DD, ...args], {
    encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1' },
  })
}
const file = (tool) => path.join(DD, TOOLS[tool].rel)
const STALE = 'this text is not on that line'
// TRDD-4ITW1FQL: every prrdgrep write raises prrd-version and stamps updated: in the PRRD frontmatter. The controls below pin the comparand
// bytes, so settled() checks that the PRRD stamp moved and puts the fixture values back; the other pillars are read raw.
function settled(tool) {
  const text = fs.readFileSync(file(tool), 'utf8')
  if (tool !== 'prrdgrep') return text
  assert.match(text, /^prrd-version: 0\.2$/m)
  assert.doesNotMatch(text, /^updated: 2026-10-23T13:00:00\+0200$/m)
  return text.replace(/^prrd-version: .*$/m, 'prrd-version: 0.1').replace(/^updated: .*$/m, 'updated: 2026-10-23T13:00:00+0200')
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'edit-expect-flags-'))
  DD = path.join(T, 'proj', 'design')
  for (const t of Object.values(TOOLS)) {
    fs.mkdirSync(path.dirname(path.join(DD, t.rel)), { recursive: true })
    fs.writeFileSync(path.join(DD, t.rel), t.body)
  }
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// TRDD-P9IH2CVH: the comparison itself is pinned by the CRLF tests below; this pins that the help says it.
test("trddgrep help says how --expect treats a CRLF line", () => {
  const result = cli("trddgrep", ["help"])
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.ok(result.stdout.includes("In a CRLF file the CR belongs to the line ending: leave it out of X and Y and the line keeps it"), result.stdout)
})
test("trddgrep help describes the one-edit-per-line limit", () => {
  const result = cli("trddgrep", ["help"])
  assert.equal(result.status, 0)
  assert.ok(result.stdout.split("\n").some((line) => line.trim() === "A batch accepts at most one edit per line. Re-read before editing the same line again."), result.stdout)
})

// TRDD-6H32O484: the help example must pass an empty string, not a space, to opt in to blank-line deletion.
test('trddgrep help shows the exact blank-line deletion example', () => {
  const result = cli('trddgrep', ['help'])
  assert.equal(result.status, 0)
  // TRDD-JSK5QWMV: the example names the running launcher, so the bare name is pinned as a suffix.
  assert.ok(result.stdout.split('\n').some((line) => line.trim().endsWith(" edit <id> --at-line N --expect-blank --replace '' --allow-empty-replace")))
})

for (const tool of Object.keys(TOOLS)) {
  const { id, blank, textLine, text, fresh: freshText, body } = TOOLS[tool]
  // TRDD-76GAIRQV: trddgrep edit now bumps `updated:` by default. These controls pin the raw comparand bytes,
  // not the bump, so trddgrep runs them with --no-bump (prrdgrep/specgrep have no such switch and no bump).
  const raw = tool === 'trddgrep' ? ['--no-bump'] : []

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
    const r = cli(tool, ['edit', id, ...raw, '--at-line', String(blank), '--expect-blank', '--replace', '', '--allow-empty-replace'])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    const want = body.split('\n')
    want.splice(blank - 1, 1)
    assert.equal(settled(tool), want.join('\n'))
  })

  test(`${tool} edit: --expect alone still does its compare-and-swap — stale exits 2 unchanged, fresh writes (positive control)`, () => {
    const before = fs.readFileSync(file(tool))
    const stale = cli(tool, ['edit', id, '--at-line', String(textLine), '--expect', STALE, '--replace', 'X'])
    assert.equal(stale.status, 2, stale.stdout + stale.stderr)
    assert.match(stale.stdout + stale.stderr, /STALE/)
    assert.ok(fs.readFileSync(file(tool)).equals(before), 'stale edit changed the file')

    const fresh = cli(tool, ['edit', id, ...raw, '--at-line', String(textLine), '--expect', text, '--replace', freshText])
    assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr)
    assert.equal(settled(tool), body.replace(text, freshText))
  })

  test(`${tool} edit: --expect on edit #1 plus --expect-blank on edit #2 is legal and applies both`, () => {
    const r = cli(tool, [
      'edit', id, ...raw,
      '--at-line', String(textLine), '--expect', text, '--replace', freshText,
      '--at-line', String(blank), '--expect-blank', '--replace', '', '--allow-empty-replace',
    ])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    const want = body.replace(text, freshText).split('\n')
    want.splice(blank - 1, 1)
    assert.equal(settled(tool), want.join('\n'))
  })

  test(`${tool} edit: both comparands on the FIRST edit of a batch refuse the whole batch, naming edit #1`, () => {
    const before = fs.readFileSync(file(tool))
    const r = cli(tool, [
      'edit', id,
      '--at-line', String(blank), '--expect', STALE, '--expect-blank', '--replace', '', '--allow-empty-replace',
      '--at-line', String(textLine), '--expect', text, '--replace', freshText,
    ])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /edit #1 has both --expect and --expect-blank/)
    assert.doesNotMatch(r.stderr, /edit #2/)
    assert.ok(fs.readFileSync(file(tool)).equals(before), 'file changed')
  })

  // GitHub issue #6 (card BBWS28YG): --expect X --replace X would rewrite the line with its own bytes, so the
  // write used to exit 0 reporting an edit that changed nothing. replaceAtLines refuses it now (a no-op is a
  // caller bug, not a success), and a refused batch leaves the file byte-identical.
  test(`${tool} edit: --expect X --replace X is refused as a no-op, file byte-identical`, () => {
    const before = fs.readFileSync(file(tool))
    const r = cli(tool, ['edit', id, '--at-line', String(textLine), '--expect', text, '--replace', text])
    assert.notEqual(r.status, 0, r.stdout + r.stderr)
    // trddgrep refuses an identical triple in its own verb BEFORE the primitive (TRDD-DVHVCY7Z); prrdgrep and
    // specgrep reach replaceAtLines' guard, which is the one GitHub issue #6 is about.
    assert.match(r.stderr, tool === 'trddgrep' ? /refusing a write that changes nothing/ : new RegExp(`the edit at line ${textLine} would change nothing`))
    assert.ok(fs.readFileSync(file(tool)).equals(before), 'file changed')
  })

  // Measured behaviour, pinned (not changed here): an EMPTY --expect is refused by the CAS-defeat guard in
  // replaceAtLines on a blank line and on a content line alike, exit 2, file untouched, because an empty
  // comparand matches every line. A blank line is targeted with --expect-blank instead.
  for (const [what, line, replace] of [['blank', blank, 'X'], ['content', textLine, 'X'], ['blank (delete)', blank, '']]) {
    test(`${tool} edit: --expect "" alone on a ${what} line exits 2 as an empty comparand, file byte-identical`, () => {
      const before = fs.readFileSync(file(tool))
      const extra = replace === '' ? ['--allow-empty-replace'] : []
      const r = cli(tool, ['edit', id, '--at-line', String(line), '--expect', '', '--replace', replace, ...extra])
      assert.equal(r.status, 2, r.stdout + r.stderr)
      // cea3860 (TRDD-BBWS28YG): '' == '' is refused as an identity edit before the empty-comparand guard.
      assert.match(r.stderr, /identical --expect and --replace|the expected text at line \d+ is empty/)
      assert.ok(fs.readFileSync(file(tool)).equals(before), 'file changed')
    })
  }
}

// TRDD-39L1CR6B F1: runPillarEdit refuses an edit object carrying BOTH expect and expectBlank on its own, so a caller
// that builds ParsedEdit objects without parseEditFlags cannot skip the compare-and-swap. In-process, because the CLI
// always goes through parseEditFlags and so cannot reach this guard. cli.ts is bundled with scripts/build.mjs's
// settings. process.exit is replaced by a throw for the call only, so that WITHOUT the guard (mutation) the
// blank-branch write's exit(0) surfaces as a test failure instead of ending the test process.
test('runPillarEdit called directly with expect AND expectBlank on one edit throws UsageError naming that edit, file byte-identical', async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'pillar-cli.mjs')
  buildSync({
    stdin: { contents: "export { runPillarEdit, UsageError, palette } from './cli'\nexport { SPEC_KIND, corpusRootFor } from './kinds'\n", resolveDir: path.join(ROOT, 'src', 'lib', 'pillar'), loader: 'ts' },
    outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { runPillarEdit, UsageError, palette, SPEC_KIND, corpusRootFor } = await import(pathToFileURL(out).href)
  const { id, blank, textLine, text, fresh } = TOOLS.specgrep
  const before = fs.readFileSync(file('specgrep'))
  const realExit = process.exit
  process.exit = (code) => { throw new Error(`process.exit(${code}) reached: the edit was not refused`) }
  try {
    for (const [n, edits] of [
      [1, [{ line: blank, expect: STALE, expectBlank: true, replace: '', allowEmptyReplace: true }]],
      [2, [{ line: textLine, expect: text, replace: fresh }, { line: blank, expect: STALE, expectBlank: true, replace: '', allowEmptyReplace: true }]],
    ]) {
      await assert.rejects(
        runPillarEdit(SPEC_KIND, corpusRootFor(DD, SPEC_KIND), id, edits, palette(false), 'specgrep'),
        (e) => e instanceof UsageError && new RegExp(`edit #${n} has both --expect and --expect-blank`).test(e.message),
      )
    }
  } finally {
    process.exit = realExit
  }
  assert.ok(fs.readFileSync(file('specgrep')).equals(before), 'file changed')
})

// TRDD-76GAIRQV — `trddgrep edit` bumps `updated:` by default (TRDD rule 7), like set/append/check-box.
const TR = TOOLS.trddgrep
const OLD_UPDATED = 'updated: 2026-10-23T13:00:00+0200'
const ISO_UPDATED = /^updated: \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d{4}$/
const updatedOf = (text) => text.split('\n')[5]

// TRDD-A9097GP5: a partial match would splice unreviewed text and bump updated:.
for (const [kind, expect] of [['prefix', '# TRDD-AAAA1111'], ['interior', 'AAAA1111']]) {
  test(`trddgrep edit: a ${kind} --expect is STALE and leaves the card byte-identical`, () => {
    const before = fs.readFileSync(file('trddgrep'))
    const r = cli('trddgrep', ['edit', TR.id, '--at-line', String(TR.textLine), '--expect', expect, '--replace', 'X'])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /^STALE/)
    assert.ok(r.stderr.includes(`line ${TR.textLine} expected whole line: ${JSON.stringify(expect)}`), r.stderr)
    assert.deepEqual(fs.readFileSync(file('trddgrep')), before)
  })
}

// TRDD-DVHVCY7Z: a no-op triple must not report success or change even the timestamp.
test('TRDD-DVHVCY7Z: refuses identical edit triples without writing', () => {
  const target = file('trddgrep')
  const before = fs.readFileSync(target)
  const args = ['edit', TR.id, '--at-line', String(TR.textLine), '--expect', TR.text, '--replace']
  for (const flags of [[], ['--no-bump']]) {
    const r = cli('trddgrep', [...args, TR.text, ...flags])
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, '')
    assert.match(r.stderr, /refusing a write that changes nothing.*edit #1/)
    assert.deepEqual(fs.readFileSync(target), before)
  }
  const batch = cli('trddgrep', [...args, TR.fresh, '--at-line', '13', '--expect', 'body line', '--replace', 'body line'])
  assert.equal(batch.status, 2, batch.stdout + batch.stderr)
  assert.equal(batch.stdout, '')
  assert.match(batch.stderr, /refusing a write that changes nothing.*edit #2/)
  assert.deepEqual(fs.readFileSync(target), before)
  const changed = cli('trddgrep', [...args, TR.fresh, '--no-bump'])
  assert.equal(changed.status, 0, changed.stdout + changed.stderr)
  assert.deepEqual(fs.readFileSync(target), Buffer.from(before.toString('utf8').replace(TR.text, TR.fresh)))
})

for (const [kind, cr] of [['text', ''], ['raw CR', '\r']]) {
  test(`trddgrep edit: exact CRLF comparison with ${kind} and literal replacement`, () => {
    const body = TR.body.replaceAll('\n', '\r\n')
    fs.writeFileSync(file('trddgrep'), body)
    const replacement = 'use $& literally'
    // A raw comparand owns the CR; only an omitted CR is kept by the splice.
    const r = cli('trddgrep', ['edit', TR.id, '--no-bump', '--at-line', String(TR.textLine),
      '--expect', TR.text + cr, '--replace', replacement])
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.equal(fs.readFileSync(file('trddgrep'), 'utf8'), body.replace(TR.text + cr, () => replacement))
  })
}

test('trddgrep edit: a bare final CR is content, not a CRLF delimiter', () => {
  const body = TR.body.slice(0, -1) + '\r'
  fs.writeFileSync(file('trddgrep'), body)
  const r = cli('trddgrep', ['edit', TR.id, '--at-line', String(TR.textLine + 2), '--expect', 'body line', '--replace', 'X'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /^STALE/)
  assert.equal(fs.readFileSync(file('trddgrep'), 'utf8'), body)
})

test('trddgrep edit (a): the bump lands in the SAME locked write — shown in the diff, and absent when the batch is refused', () => {
  // A STALE second edit refuses the whole batch: updated: must not move either (a bump written outside the
  // edit's own read-validate-write would already have landed).
  const before = fs.readFileSync(file('trddgrep'))
  const stale = cli('trddgrep', ['edit', TR.id, '--at-line', String(TR.textLine), '--expect', TR.text, '--replace', TR.fresh,
    '--at-line', String(TR.blank + 2), '--expect', STALE, '--replace', 'X'])
  assert.equal(stale.status, 2, stale.stdout + stale.stderr)
  assert.match(stale.stderr, /STALE/)
  assert.ok(fs.readFileSync(file('trddgrep')).equals(before), 'a refused batch changed the file')

  const r = cli('trddgrep', ['edit', TR.id, '--at-line', String(TR.textLine), '--expect', TR.text, '--replace', TR.fresh])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = fs.readFileSync(file('trddgrep'), 'utf8')
  assert.match(updatedOf(after), ISO_UPDATED)
  assert.notEqual(updatedOf(after), OLD_UPDATED)
  // The one write printed both hunks; every other line is the caller's edit exactly.
  assert.ok(r.stdout.includes(`@@ line 6 @@\n-${OLD_UPDATED}\n+updated: `), r.stdout)
  assert.equal(after.replace(updatedOf(after), OLD_UPDATED), TR.body.replace(TR.text, TR.fresh))
})

test('trddgrep edit (b): an edit targeting updated: itself writes the caller value exactly, with no extra bump', () => {
  const mine = 'updated: 2020-01-01T00:00:00+0000'
  const r = cli('trddgrep', ['edit', TR.id, '--at-line', '6', '--expect', OLD_UPDATED, '--replace', mine])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fs.readFileSync(file('trddgrep'), 'utf8'), TR.body.replace(OLD_UPDATED, mine))
})

test('trddgrep edit --no-bump: the edit lands and updated: is byte-identical', () => {
  const r = cli('trddgrep', ['edit', TR.id, '--no-bump', '--at-line', String(TR.textLine), '--expect', TR.text, '--replace', TR.fresh])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fs.readFileSync(file('trddgrep'), 'utf8'), TR.body.replace(TR.text, TR.fresh))
})

test('trddgrep edit: a card with no updated: field is refused unless --no-bump, file byte-identical', () => {
  fs.writeFileSync(file('trddgrep'), TR.body.replace(`${OLD_UPDATED}\n`, ''))
  const before = fs.readFileSync(file('trddgrep'))
  const r = cli('trddgrep', ['edit', TR.id, '--at-line', String(TR.textLine - 1), '--expect', TR.text, '--replace', TR.fresh])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /no `updated:` field/)
  assert.ok(fs.readFileSync(file('trddgrep')).equals(before), 'file changed')
  const ok = cli('trddgrep', ['edit', TR.id, '--no-bump', '--at-line', String(TR.textLine - 1), '--expect', TR.text, '--replace', TR.fresh])
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
})

test("trddgrep edit: a stale partial match wins over a missing timestamp", () => {
  const card = file("trddgrep")
  fs.writeFileSync(card, TR.body.replace(OLD_UPDATED + "\n", ""))
  const before = fs.readFileSync(card)
  const r = cli("trddgrep", ["edit", TR.id, "--at-line", String(TR.textLine - 1), "--expect", "# TRDD-AAAA1111", "--replace", "X"])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.deepEqual(fs.readFileSync(card), before)
  assert.match(r.stderr, /^STALE\b.*$/m)
  assert.ok(r.stderr.includes("expected whole line:"), r.stderr)
})

// (c): specgrep edit stays raw. Its document gets an `updated:` frontmatter line here on purpose, so a bump leaking into the shared
// runPillarEdit/replaceAtLines path would have something to hit. TRDD-4ITW1FQL reversed (c) for prrdgrep: every PRRD write now raises
// prrd-version and stamps the file-level updated: in the same write, and the PRRD case pins that instead.
test('specgrep edit (c): a document with an updated: line is edited raw, updated: untouched', () => {
  const body = `---\n${OLD_UPDATED}\n---\n# Spec\n\n\`AB-CD-01\` **one** — first clause\n`
  fs.writeFileSync(path.join(DD, 'specs/s.md'), body)
  const r = cli('specgrep', ['edit', 'AB-CD-01', '--expect', 'first clause', '--replace', 'first clause changed'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(fs.readFileSync(path.join(DD, 'specs/s.md'), 'utf8'), body.replace('first clause', 'first clause changed'))
})

test('prrdgrep edit (c): a PRRD edit raises prrd-version and stamps the file-level updated:, every other byte as the caller wrote it', () => {
  const body = `---\nprrd-version: 0.1\n${OLD_UPDATED}\n---\n# PRRD\n\n## Silver\n\n- **S1.1** — first rule\n`
  fs.writeFileSync(path.join(DD, 'requirements/PRRD.md'), body)
  const r = cli('prrdgrep', ['edit', 'S1.1', '--expect', '**S1.1** — first rule', '--replace', '**S1.2** — first rule changed'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const after = fs.readFileSync(path.join(DD, 'requirements/PRRD.md'), 'utf8')
  assert.match(after, /^prrd-version: 0\.2$/m)
  assert.doesNotMatch(after, new RegExp(`^${OLD_UPDATED.replace('+', '\\+')}$`, 'm'))
  assert.equal(after.replace(/^prrd-version: .*$/m, 'prrd-version: 0.1').replace(/^updated: .*$/m, OLD_UPDATED), body.replace('**S1.1** — first rule', '**S1.2** — first rule changed'))
})
