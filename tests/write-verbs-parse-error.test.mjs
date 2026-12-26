// A write verb never acts on a card whose frontmatter does not parse. `findTrdd` hands such a card back as
// `frontmatter: {}` + `column: ''` + `parseError`, and the write verbs ignored `parseError`. Measured on the old build
// (reports_dev/sonnet-worker/20261104_155804+0100-write-verb-dataloss-repro.md): `move` judged an EMPTY header (no
// blocked-by gate, no completion gate on open npt/eht children, `expectedZone({})` routed the card to the ARCHIVE) and
// exited 0; `set title` renamed the file and left the H1 stale; `fix` printed "nothing for `fix` to repair". Now set,
// append, check-box, move, archive and fix each exit 2 with a `trddgrep: could not run — ` line that names the card and
// the parse error, plus a repair hint (a `trddgrep --design-dir <root> edit` command with placeholders, or a by-hand
// repair for a language fence or a card outside any zone folder), and write NOTHING: the card is byte-identical,
// nothing is renamed, no index file moves. `edit` (guarded line replace) stays the repair path.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs; TRDDGREP_DIST overrides it, to run this file against an older bundle) under a
// fake HOME in a throwaway git repo. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const DIST = process.env.TRDDGREP_DIST ?? path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs')
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const CARD_REL = 'design/tasks/TRDD-20261104_120000+0100-REPRO001-repro-card.md'
const KID_REL = 'design/tasks/TRDD-20261104_120000+0100-OPENKID1-open-child.md'
let T, REPO

const HEAD = ['trdd-id: REPRO001', 'title: repro card']
const TAIL = [
  'created: 2026-11-04T12:00:00+0100', 'updated: 2026-11-04T12:00:00+0100', 'current-owner: user', 'created-by: user',
  'task-type: bugfix',
]
// The line each variant adds to an otherwise valid header, and the line (1-based, in the FILE) a repair edits. The hint of every
// variant is the placeholder form: the line the parser reports can be the NEXT line (nocolon: the healthy `zz-after`) or the
// closing fence (quote), so the line text is never echoed.
const BROKEN = {
  dup: { lines: ['zz-dup: one', 'zz-dup: two'], fixAt: 'zz-dup: two', fixTo: 'repo: two' },
  quote: { lines: ['zz-broken: "unterminated'], fixAt: 'zz-broken: "unterminated', fixTo: 'zz-broken: "terminated"' },
  colon: { lines: ['zz-colon: a: b'], fixAt: 'zz-colon: a: b', fixTo: 'zz-colon: "a: b"' },
  nocolon: { lines: ['this line has no colon'], fixAt: 'this line has no colon', fixTo: 'repo: has a colon' },
  // a duplicate whose EARLIER value spans several lines (block scalar, folded scalar): measured to be reported at the second key all the same
  block: { lines: ['zz-dup: |', '  line a', '  line b', 'zz-dup: two'], fixAt: 'zz-dup: two', fixTo: 'repo: two' },
  folded: { lines: ['zz-dup: >', '  line a', '', '  line c', 'zz-dup: two'], fixAt: 'zz-dup: two', fixTo: 'repo: two' },
  // an INDENTED broken line (the second child of a nested key): the repair keeps its leading spaces
  nested: { lines: ['zz-parent:', '  child: 1', '  child: 2'], fixAt: '  child: 2', fixTo: '  child2: 2' },
}
const body = (box = '- [ ] one') => ['', '# repro card', '', '## Notes', '', 'line one', '', '## Done when', box, '']

/** A card: `column` + extra header lines (+ optional broken-variant lines) + body. */
function card({ column = 'blocked', extra = ['blocked-by: [OPENKID1]'], variant = null, brokenLines = null, box, closed = true, fence = '---' } = {}) {
  const broken = brokenLines ?? (variant ? BROKEN[variant].lines : [])
  return [fence, ...HEAD, `column: ${column}`, ...TAIL, ...extra, 'zz-before: keep', ...broken, 'zz-after: keep', ...(closed ? ['---'] : []), ...body(box)].join('\n')
}
function kid() {
  return ['---', 'trdd-id: OPENKID1', 'title: open child', 'column: todo', ...TAIL, '---', '', '# open child', ''].join('\n')
}
function put(rel, text) { fs.mkdirSync(path.dirname(path.join(REPO, rel)), { recursive: true }); fs.writeFileSync(path.join(REPO, rel), text) }
const read = (rel = CARD_REL) => fs.readFileSync(path.join(REPO, rel), 'utf8')
/** The repair-hint line of a refusal, wherever it sits in stderr: the first line carrying 'to repair it' (by hand or not). */
function hintLine(stderr) { return stderr.split('\n').find((l) => /to repair it( by hand)?:/.test(l)) }

function cli(args) {
  const r = spawnSync(NODE, [DIST, '--design-dir', path.join(REPO, 'design'), ...args], {
    cwd: ROOT, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, '')
  // rawStderr: before the ANSI strip, for the test that checks no escape character reaches the terminal
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr), rawStderr: r.stderr }
}
/** Every file under design/ (the cards AND the index database), by relative path -> content hash. */
function snapshot() {
  const out = {}
  const walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else out[path.relative(REPO, p)] = crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex')
    }
  }
  walk(path.join(REPO, 'design'))
  return out
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'write-verbs-parse-error-'))
  REPO = path.join(T, 'proj')
  fs.mkdirSync(path.join(REPO, 'design', 'tasks'), { recursive: true })
  spawnSync('git', ['init', '-q'], { cwd: REPO })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// WHY (TRDD-42IJUC7M): these cases run the library inside this process, where it reads this process's HOME. Each one gets the
// throwaway HOME of the test, as the spawned CLI does, so nothing it reads or writes is the developer's.
async function withTestHome(run) {
  const realHome = process.env.HOME
  process.env.HOME = T
  try {
    return await run()
  } finally {
    if (realHome === undefined) delete process.env.HOME
    else process.env.HOME = realHome
  }
}

const VERBS = [
  ['set a field', ['set', 'REPRO001', 'severity', 'high']],
  ['set title', ['set', 'REPRO001', 'title', 'renamed card']],
  ['set blocked-by []', ['set', 'REPRO001', 'blocked-by', '[]']],
  ['append', ['append', 'REPRO001', 'Notes', 'a new line']],
  ['check-box', ['check-box', 'REPRO001', '1']],
  ['move todo', ['move', 'REPRO001', 'todo']],
  ['move complete', ['move', 'REPRO001', 'complete', '--approver', 'user']],
  ['archive', ['archive', 'REPRO001', '--approver', 'user']],
  ['fix', ['fix', 'REPRO001']],
  ['fix --dry-run', ['fix', 'REPRO001', '--dry-run']],
]

/** The refusal contract, asserted on one run: exit 2, the stderr line, a repair hint, and NOTHING written. */
function assertRefused(r, before, why) {
  assert.equal(r.status, 2, `${why}: exit ${r.status}\n${r.stdout}${r.stderr}`)
  const lines = r.stderr.split('\n')
  assert.ok(lines[0].startsWith('trddgrep: could not run — '), `${why}: first stderr line:\n${r.stderr}`)
  assert.match(lines[0], /REPRO001 frontmatter does not parse \(/, `${why}: names the card and the parse error`)
  assert.equal(r.stdout, '', `${why}: stdout must stay empty`)
  assert.deepEqual(snapshot(), before, `${why}: a file under design/ (card, rename, index) changed`)
}

for (const variant of Object.keys(BROKEN)) {
  for (const [name, args] of VERBS) {
    test(`${name} on a card with a ${variant} header: exit 2, the could-not-run line, repair hint, nothing written`, () => {
      put(CARD_REL, card({ variant }))
      put(KID_REL, kid())
      cli(['board']) // prime: whatever a read verb writes (the index) exists BEFORE the snapshot
      const before = snapshot()
      // The index database lives in design/ (project_scope_index_3ps.db), so "no index file moves" is what snapshot() checks.
      assert.ok(Object.keys(before).some((k) => k.endsWith('.db')), 'the snapshot covers the index database')
      const r = cli(args)
      assertRefused(r, before, `${name}/${variant}`)
      // The line text is never echoed (the reported line can be a later healthy one): every variant prints the placeholder form.
      // TRDD-L75NW63W: the command names the launcher that is running (a path under bin/), never the bare name.
      const hint = hintLine(r.stderr)
      const head = 'the parser stopped at line '
      const mid = '; the broken line is at or before it; to repair it: '
      const tail = " --design-dir '[^']*' edit REPRO001 --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'"
      assert.match(hint, new RegExp('^' + head + '\\d+' + mid + DIST.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + tail + '$'), 'the placeholder form')
      const N = Number(/the parser stopped at line (\d+)/.exec(hintLine(r.stderr))[1])
      const lower = read().split('\n').indexOf(BROKEN[variant].fixAt) + 1
      const upper = read().split('\n').indexOf('---', 1) + 1
      assert.ok(N >= lower, `${variant}: the parser stopped at line ${N}, below the lower bound ${lower} (the broken line the repair edits)`)
      assert.ok(N <= upper, `${variant}: the parser stopped at line ${N}, above the upper bound ${upper} (the closing ---)`)
    })
  }
}

test('a card with no closing --- is refused by every write verb the same way', () => {
  put(CARD_REL, card({ closed: false }))
  const before = snapshot()
  for (const [name, args] of VERBS) {
    const r = cli(['--no-index', ...args]) // --no-index: no index-fallback line can precede the hint, so this test pins the exact line order
    assertRefused(r, before, `${name}/noclose`)
    // A header that never closes has no known end, so the hint is a repair by hand (edit adds no --- to it, TRDD-BIARK6KN R6), never a line of the file.
    assert.match(r.stderr.split('\n')[1], /^to repair it by hand: add a line `---` right below the last field of the header in TRDD-\S+-REPRO001-repro-card\.md\. Above it no other --- may stand, and no comment with a blank line over it\. Between it and the first heading no line may look like a field, such as `status: \.\.\.`$/, `${name}/noclose: hint`)
    assert.doesNotMatch(r.stderr.split('\n')[1], /zz-before|zz-after|trdd-id|title: repro|# repro card|line one/, `${name}/noclose: no body or header line is echoed`)
  }
})

test('a ---js fenced card is refused before anything runs, and the hint does not send you to edit (edit refuses a language fence too)', () => {
  put(CARD_REL, card({ fence: '---js' }))
  const before = snapshot()
  for (const [name, args] of VERBS) {
    const r = cli(args)
    assertRefused(r, before, `${name}/js`)
    assert.match(r.stderr, /frontmatter fence names a language \(js\)/)
    assert.doesNotMatch(r.stderr, /--at-line/, 'edit cannot repair a fence: no edit hint')
    assert.match(r.stderr, /replace the first line .* with a bare `---` by hand/)
  }
  const e = cli(['edit', 'REPRO001', '--at-line', '1', '--expect', '---js', '--replace', '---'])
  assert.equal(e.status, 2, 'edit keeps refusing a language fence')
  assert.deepEqual(snapshot(), before)
})

test('a title: line with an unquoted colon does not parse (js-yaml reads it as a second mapping pair): write verbs refuse, the quoted twin parses and set title renames it', () => {
  // MEASURED (2026-11-06, report a56jnreb-variants): 'title: repro: the card' is a parse ERROR, not an accepted value —
  // js-yaml throws 'incomplete explicit mapping pair ... at line 3' (the colon is a real mapping separator, the plain
  // scalar carries none). The quoted value 'title: "repro: the card"' parses: show exits 0, set title renames the
  // file, the H1 follows (set title syncs the H1 only where it equals the old title — measured 2026-11-06: with an
  // H1 that does NOT equal the old title the rename still lands and the H1 is left untouched), and a plain write
  // (set severity) lands. The unquoted card is refused by the SAME could-not-run contract as every other parse
  // error, and nothing is renamed or written.
  put(CARD_REL, card().replace('title: repro card', 'title: repro: the card'))
  put(KID_REL, kid())
  assert.equal(cli(['show', 'REPRO001']).status, 3, 'the unquoted title-colon card does not parse')
  const before = snapshot()
  const refused = cli(['set', 'REPRO001', 'severity', 'high'])
  assertRefused(refused, before, 'title-colon')
  const titled = cli(['set', 'REPRO001', 'title', 'renamed card'])
  assertRefused(titled, before, 'title-colon/set title')
  assert.ok(fs.existsSync(path.join(REPO, CARD_REL)), 'the unquoted card is not renamed')
  // The quoted twin: parse, rename with H1 sync, and one plain write. The H1 is replaced WITH the title so the
  // pair (title, H1) stays consistent — the H1 sync keys on the old title.
  put(CARD_REL, card().replace('title: repro card', 'title: "repro: the card"').replace('# repro card', '# repro: the card'))
  assert.equal(cli(['show', 'REPRO001']).status, 0, 'the quoted title-colon card parses')
  const ok = cli(['set', 'REPRO001', 'title', 'renamed card'])
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  assert.ok(!fs.existsSync(path.join(REPO, CARD_REL)), 'the rename moved the file off the old slug')
  const renamedRel = 'design/tasks/' + fs.readdirSync(path.join(REPO, 'design', 'tasks')).find((f) => f.includes('REPRO001'))
  assert.match(renamedRel, /-renamed-card\.md$/, 'the file slug follows the new title')
  assert.match(read(renamedRel), /^# renamed card$/m, 'the body H1 follows the rename')
  const sev = cli(['set', 'REPRO001', 'severity', 'high'])
  assert.equal(sev.status, 0, sev.stdout + sev.stderr)
  assert.match(read(renamedRel), /^severity: high$/m)
})

// ---- the three measured regressions (report s1-s3): an EMPTY header must never open a gate ----
test('s1: a broken-header card cannot leave `blocked` past an open blocker (healthy twin refuses too)', () => {
  put(KID_REL, kid())
  put(CARD_REL, card())
  const ok = cli(['move', 'REPRO001', 'todo'])
  assert.equal(ok.status, 2, ok.stdout + ok.stderr)
  assert.match(ok.stderr, /Cannot leave blocked/, 'the healthy twin is stopped by the blocker gate')
  put(CARD_REL, card({ variant: 'dup' }))
  const before = snapshot()
  const bad = cli(['move', 'REPRO001', 'todo'])
  assertRefused(bad, before, 's1')
  assert.doesNotMatch(read(), /^column: todo$/m)
})

test('s2: a broken-header card with an open eht child is not archived by move complete', () => {
  put(KID_REL, kid())
  const header = { column: 'dev', extra: ['release-via: publish', 'eht: [OPENKID1]'], box: '- [x] one' }
  put(CARD_REL, card(header))
  const ok = cli(['move', 'REPRO001', 'complete', '--approver', 'user'])
  assert.equal(ok.status, 2, ok.stdout + ok.stderr)
  assert.match(ok.stderr, /open npt\/eht children/, 'the healthy twin is stopped by the completion gate')
  put(CARD_REL, card({ ...header, variant: 'dup' }))
  const before = snapshot()
  assertRefused(cli(['move', 'REPRO001', 'complete', '--approver', 'user']), before, 's2')
  assert.ok(fs.existsSync(path.join(REPO, CARD_REL)), 'the card is still in tasks/')
  assert.ok(!fs.existsSync(path.join(REPO, 'design', 'archived')), 'nothing was archived')
})

test('s3: a broken-header card is not archived from an empty header by move complete', () => {
  const header = { column: 'ai_review', extra: ['release-via: publish'], box: '- [x] one' }
  put(CARD_REL, card(header))
  const ok = cli(['move', 'REPRO001', 'complete', '--approver', 'user'])
  assert.equal(ok.status, 0, 'the healthy twin completes in place: ' + ok.stdout + ok.stderr)
  assert.ok(fs.existsSync(path.join(REPO, CARD_REL)), 'release-via publish keeps a complete card in tasks/')
  put(CARD_REL, card({ ...header, variant: 'dup' }))
  const before = snapshot()
  assertRefused(cli(['move', 'REPRO001', 'complete', '--approver', 'user']), before, 's3')
  assert.ok(!fs.existsSync(path.join(REPO, 'design', 'archived')), 'nothing was archived')
})

// ---- a card with NO frontmatter at all (no leading ---): a different refusal path ----
// Measured (2026-11-06): such a card parses WITHOUT parseError (findTrdd -> frontmatter {}, column ''),
// so unparsedCardRefusal never fires and the "frontmatter does not parse (" line never appears. Every
// write verb still refuses BEFORE writing through the NoFrontmatterError fence gate (setFrontmatterField,
// src/lib/trdd-store.ts): exit 2, a `trddgrep: could not run — ... the document does not open with a
// `---` fence` line, nothing written. `edit` without --no-bump refuses with the updated:-bump message and
// advertises --no-bump as the raw route. `fix` is DESIGNED to repair this by ADDING a full frontmatter
// (was: none) — it must NOT be refused.
/** The no-frontmatter refusal: assertRefused without the "frontmatter does not parse (" line, which never appears here. */
function assertRefusedNoFence(r, before, why) {
  assert.equal(r.status, 2, `${why}: exit ${r.status}\n${r.stdout}${r.stderr}`)
  assert.ok(r.stderr.split('\n')[0].startsWith('trddgrep: could not run — '), `${why}: first stderr line:\n${r.stderr}`)
  assert.ok(r.stderr.split('\n')[0].includes('does not open with a `---` fence'), `${why}: names the missing fence:\n${r.stderr}`)
  assert.equal(r.stdout, '', `${why}: stdout must stay empty`)
  assert.deepEqual(snapshot(), before, `${why}: a file under design/ (card, rename, index) changed`)
}

/** A headerless card: body starts immediately, no leading ---. */
const noFm = (box = '- [ ] one') => ['# repro card', '', '## Notes', '', 'line one', '', '## Done when', box, ''].join('\n')

test('a card with no frontmatter at all: write verbs refuse without writing, fix adds the frontmatter', () => {
  // check-box needs an UNCHECKED box (an already-[x] box is refused by its own earlier gate, not the fence
  // one); move complete needs a CHECKED box (the unchecked-box gate would fire before the fence gate).
  const refusals = [
    ['set', ['set', 'REPRO001', 'severity', 'high'], noFm()],
    ['append', ['append', 'REPRO001', 'Notes', 'a new line'], noFm()],
    ['check-box', ['check-box', 'REPRO001', '1'], noFm()],
    ['move todo', ['move', 'REPRO001', 'todo'], noFm()],
    ['move complete', ['move', 'REPRO001', 'complete', '--approver', 'user'], noFm('- [x] one')],
    ['archive', ['archive', 'REPRO001', '--approver', 'user'], noFm()],
    ['edit', ['edit', 'REPRO001', '--at-line', '1', '--expect', '# repro card', '--replace', '# renamed'], noFm()],
  ]
  for (const [name, args, text] of refusals) {
    put(CARD_REL, text)
    cli(['board']) // prime the index before the snapshot
    const before = snapshot()
    assertRefusedNoFence(cli(args), before, name)
  }
  // the edit refusal advertises the raw route: --no-bump edits the body without touching the frontmatter
  put(CARD_REL, noFm())
  const nb = cli(['edit', 'REPRO001', '--at-line', '1', '--expect', '# repro card', '--replace', '# renamed', '--no-bump'])
  assert.equal(nb.status, 0, nb.stdout + nb.stderr)
  assert.match(read(), /^# renamed$/m)
  // fix on a headerless card is a DESIGNED repair, not a refusal: it adds a full frontmatter and assigns
  // column backburner (the uncertainty law), and the card then parses.
  put(CARD_REL, noFm())
  // TRDD-WY9140OP: lint said that the closing line was missing and that `status:` had to be added by hand. fix wrote the header without it.
  assert.match(cli(['lint', '--rule', 'STATUS-MISSING']).stdout, /STATUS-MISSING.*\[--fix\]\n.*Auto-fix adds it/)
  const f = cli(['fix', 'REPRO001'])
  assert.equal(f.status, 0, f.stdout + f.stderr)
  assert.match(f.stdout + f.stderr, /added a full frontmatter \(was: none\)/)
  assert.match(read(), /^column: backburner$/m, 'fix assigns backburner to a headerless card')
  assert.match(read(), /^status: tasked$/m)
  assert.doesNotMatch(cli(['lint', '--rule', 'STATUS-MISSING']).stdout, /STATUS-MISSING/)
  assert.equal(cli(['show', 'REPRO001']).status, 0, 'the repaired card parses')
})
// ---- what a refused verb must not touch, seen from the read side ----
test('board and next list the same after a refused write as before it', () => {
  put(CARD_REL, card({ variant: 'dup' }))
  put(KID_REL, kid())
  const board = cli(['board'])
  const next = cli(['next'])
  for (const [, args] of VERBS) assert.equal(cli(args).status, 2)
  const board2 = cli(['board'])
  const next2 = cli(['next'])
  assert.equal(board2.stdout, board.stdout)
  assert.equal(board2.status, board.status)
  assert.equal(next2.stdout, next.stdout)
  assert.equal(next2.status, next.status)
  assert.match(board.stdout, /OPENKID1/, 'the readable card is still on the board')
})

// ---- the repair paths ----
for (const variant of Object.keys(BROKEN)) {
  test(`edit --expect <broken line> --replace <good line> repairs a ${variant} header; the card then parses and a write verb works`, () => {
    put(CARD_REL, card({ variant }))
    assert.equal(cli(['show', 'REPRO001']).status, 3, 'the broken card does not parse')
    const refused = cli(['set', 'REPRO001', 'severity', 'high'])
    assert.equal(refused.status, 2)
    const lineNo = read().split('\n').indexOf(BROKEN[variant].fixAt) + 1
    assert.ok(lineNo > 0)
    const e = cli(['edit', 'REPRO001', '--at-line', String(lineNo), '--expect', BROKEN[variant].fixAt, '--replace', BROKEN[variant].fixTo])
    assert.equal(e.status, 0, e.stdout + e.stderr)
    assert.equal(cli(['show', 'REPRO001']).status, 0, 'the repaired card parses')
    const ok = cli(['set', 'REPRO001', 'severity', 'high'])
    assert.equal(ok.status, 0, ok.stdout + ok.stderr)
    assert.match(read(), /^severity: high$/m)
  })
}

test('fix --path, and fix of an id that does not exist: the unparsed card is refused, the missing one is a plain not-found', () => {
  put(CARD_REL, card({ variant: 'dup' }))
  const before = snapshot()
  assertRefused(cli(['--path', path.join(REPO, CARD_REL), 'fix']), before, 'fix --path')
  const none = cli(['fix', 'NOSUCH01'])
  assert.equal(none.status, 1, none.stdout + none.stderr)
  assert.doesNotMatch(none.stdout + none.stderr, /could not run/)
})

// WHY: corpusRootOf checks only the card's immediate parent. A card outside any zone directory but under an ancestor that happens to be
// named `tasks` must get a by-hand hint (no trddgrep command, so no --design-dir; an ancestor-walking version would name that unrelated ancestor's parent).
// The CLI cannot produce such a card (every card it lists is <root>/<zone>/<file>, so `fix --path` on a file outside the corpus is
// "no TRDD at path"), so the exported unparsedCardRefusal is called on a bundle of the store, as the s4 test does for fixCorpus.
test('the repair hint of a broken card outside any zone dir, under an ancestor named tasks, is a by-hand repair (no trddgrep command, no --design-dir)', () => withTestHome(async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-store.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-store.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { unparsedCardRefusal } = await import(pathToFileURL(out).href)
  const broken = { id: 'REPRO001', parseError: 'duplicated mapping key at line 7' }
  const outside = unparsedCardRefusal({ ...broken, filePath: path.join(T, 'tasks', 'sub', path.basename(CARD_REL)) }, 'fix')
  const lines = outside.split('\n')
  assert.ok(lines[0].endsWith('repair it by hand (see below)'), outside)
  assert.match(lines[1], /^the parser stopped at line 7; the broken line is at or before it; to repair it by hand: TRDD-20261104_120000\+0100-REPRO001-repro-card\.md is not directly in a proposals\/, tasks\/ or archived\/ folder of a design corpus, so `trddgrep edit` cannot reach it; correct the broken line in that file$/, outside)
  assert.doesNotMatch(outside, /no trddgrep verb/)
  const noLine = unparsedCardRefusal({ id: 'REPRO001', parseError: 'bad frontmatter', filePath: path.join(T, 'tasks', 'sub', path.basename(CARD_REL)) }, 'fix')
  assert.match(noLine.split('\n')[1], /^to repair it by hand: .* so `trddgrep edit` cannot reach it; correct the frontmatter in that file$/, noLine)
  assert.doesNotMatch(outside, /to repair it: trddgrep/)
  assert.doesNotMatch(outside, /--design-dir/)
  assert.doesNotMatch(outside, /only `trddgrep edit`/)
  const inside = unparsedCardRefusal({ ...broken, filePath: path.join(T, 'tasks', path.basename(CARD_REL)) }, 'fix')
  assert.match(inside, new RegExp('trddgrep --design-dir .* edit REPRO001'), 'control: a card directly in a zone dir names its root')
}))
// WHY: status alone proves nothing here: promoteTrdd and refuseTrdd also return 409 for a tasks/ card without the guard ("Only a proposal can be approved"), so the error prefix is asserted too.
test('every library write function refuses an unparsed card with status 409 and writes nothing', () => withTestHome(async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-store.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-store.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const store = await import(pathToFileURL(out).href)
  put(CARD_REL, card({ variant: 'dup' }))
  const before = snapshot()
  const designDir = path.join(REPO, 'design')
  const iso = '2026-11-04T13:00:00+0100'
  const writes = [
    ['field edit', () => store.editTrdd(designDir, 'REPRO001', { severity: 'high' }, iso)],
    ['move', () => store.promoteTrdd(designDir, 'REPRO001', { approver: 'user', iso })],
    ['move', () => store.refuseTrdd(designDir, 'REPRO001', { approver: 'user', iso })],
    ['move', () => store.advanceColumn(designDir, 'REPRO001', 'todo', { iso })],
    ['set', () => store.setTrddField(designDir, 'REPRO001', 'severity', 'high', { iso })],
    ['append', () => store.appendTrddSection(designDir, 'REPRO001', 'Notes', 'a new line', { iso })],
    ['check-box', () => store.checkTrddBox(designDir, 'REPRO001', 1, { iso })],
    ['archive', () => store.archiveTrdd(designDir, 'REPRO001', { approver: 'user', iso })],
  ]
  for (const [verb, write] of writes) {
    const r = await write()
    assert.equal(r.ok, false, `${verb}: ok`)
    assert.equal(r.status, 409, `${verb}: status`)
    assert.ok(r.error.startsWith(`could not run — ${verb} refused, nothing written: REPRO001 frontmatter does not parse (`), `${verb}: error prefix, got: ${r.error}`)
    assert.deepEqual(snapshot(), before, `${verb}: a file under design/ changed`)
  }
}))
// #39: creating the STATE alias must mint the CANONICAL heading (the one findHeadingLine matches), never a bare `## STATE`.
test('append STATE --create mints the canonical heading right after the title; other markers stay at EOF, before a trailing Approval log', () => withTestHome(async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-store.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-store.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const store = await import(pathToFileURL(out).href)
  const designDir = path.join(REPO, 'design')
  const iso = '2026-11-04T13:00:00+0100'
  const lines = () => read().split('\n')
  // #39/#33/#27: the STATE alias must mint the CANONICAL heading, right after the H1 title.
  put(CARD_REL, card())
  const created = await store.appendTrddSection(designDir, 'REPRO001', 'STATE', 'a state line', { iso, create: true })
  assert.equal(created.ok, true, created.error)
  const ls = lines()
  const titleAt = ls.indexOf('# repro card')
  const stateAt = ls.findIndex((l) => /^## .*STATE/.test(l))
  assert.ok(titleAt > 0 && stateAt > titleAt, `STATE must follow the title (title ${titleAt}, STATE ${stateAt})`)
  assert.equal(ls.slice(titleAt + 1, stateAt).filter((l) => l.trim() !== '').length, 0, 'STATE must be the first section')
  assert.match(ls[stateAt], new RegExp(store.STATE_HEADING_SOURCE, 'i'))
  assert.ok(ls[stateAt].includes('⏵'), ls[stateAt])
  assert.ok(!ls.includes('## STATE'), 'a bare ## STATE was minted')
  assert.ok(ls.indexOf('## Notes') > stateAt, 'the existing sections keep their order below STATE')
  // Control 1: every other marker keeps the old behaviour byte-identical (EOF, card has no Approval log).
  put(CARD_REL, card())
  const plain = await store.appendTrddSection(designDir, 'REPRO001', 'Fresh', 'a line', { iso, create: true })
  assert.equal(plain.ok, true, plain.error)
  assert.ok(lines().includes('## Fresh'), 'an ordinary marker must still create `## <marker>`')
  assert.ok(lines().indexOf('## Fresh') > lines().lastIndexOf('line one'), 'an ordinary marker is created at EOF')
  // Control 2: a card whose LAST section is the Approval log gets the new section just before it.
  put(CARD_REL, card().replace('## Notes', '## Notes').replace(/\n## Done when\n- \[ \] one\n$/, '\n## Approval log\n\n- one entry\n'))
  const before = await store.appendTrddSection(designDir, 'REPRO001', 'Fresh', 'a line', { iso, create: true })
  assert.equal(before.ok, true, before.error)
  const l2 = lines()
  assert.ok(l2.indexOf('## Fresh') > 0 && l2.indexOf('## Fresh') < l2.indexOf('## Approval log'), 'the new section goes before the trailing Approval log')
  assert.ok(l2.lastIndexOf('- one entry') > l2.indexOf('## Fresh'), 'the Approval log stays last, with its entries')
}))
const childEnv = () => ({ ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') })
const UPDATED_1 = 'updated: 2026-11-04T12:00:00+0100'
const UPDATED_2 = 'updated: 2026-11-04T13:00:00+0100'

// WHY: this pins that the CLI `edit` path is NOT behind the parse guard: the hint of a refused write verb tells the reader to run
// `trddgrep --design-dir <root> edit <ID> ...` from any cwd, and that command is the only repair route for a card whose header
// does not parse. Routing `edit` through the guarded editTrdd would refuse it too and close the only repair route.
test('a card with a duplicated column: key is refused by set, repaired through the hinted --design-dir from another cwd, then set works', () => {
  put(CARD_REL, card({ column: 'todo', extra: [], brokenLines: ['column: dev'] }))
  const bytes = read()
  const refused = cli(['set', 'REPRO001', 'title', 'x'])
  assert.equal(refused.status, 2, refused.stdout + refused.stderr)
  assert.equal(read(), bytes, 'the refused set wrote nothing')
  const root = /--design-dir '([^']*)'/.exec(hintLine(refused.stderr))?.[1]
  assert.equal(root, path.join(REPO, 'design'), 'the hint names the corpus root')
  const lineNo = read().split('\n').indexOf('column: dev') + 1
  assert.ok(lineNo > 0)
  const elsewhere = spawnSync(NODE, [DIST, '--design-dir', root, 'edit', 'REPRO001', '--at-line', String(lineNo), '--expect', 'column: dev', '--replace', 'repo: dev'], {
    cwd: os.tmpdir(), encoding: 'utf8', env: childEnv(),
  })
  assert.equal(elsewhere.status, 0, elsewhere.stdout + elsewhere.stderr)
  // BEFORE any rename: the card is still at its original path and parses with exactly one column: line.
  assert.equal(cli(['show', 'REPRO001']).status, 0, 'the repaired card parses')
  assert.equal(read().split('\n').filter((l) => l.startsWith('column:')).length, 1, 'exactly one column: line')
  const ok = cli(['set', 'REPRO001', 'title', 'x'])
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  // set title renames the file: nothing is left on the old path, and the card exists exactly once.
  assert.ok(!fs.existsSync(path.join(REPO, CARD_REL)), 'the old path is gone after the rename')
  assert.equal(fs.readdirSync(path.join(REPO, 'design', 'tasks')).filter((f) => f.includes('REPRO001')).length, 1, 'one REPRO001 file')
})

// A duplicated `updated:` (two adjacent lines) repaired by editing the FIRST one. Measured outcomes (2026-11-04): renaming the
// first line's key => exit 0, the card parses, exactly one `updated:` line remains (outcome A); an empty --replace => refused
// (exit 2, "empty --replace", bytes unchanged: outcome B). Neither corrupts the file; on this unparsed header edit did not bump `updated:` (on a healthy card it bumps the first `updated:` line).
test('a duplicated updated: key: editing the first updated: line either repairs it to exactly one updated: line or is refused with the bytes unchanged', () => {
  put(CARD_REL, card({ column: 'todo', extra: [] }).replace(`${UPDATED_1}\n`, `${UPDATED_1}\n${UPDATED_2}\n`))
  const bytes = read()
  assert.equal(cli(['show', 'REPRO001']).status, 3, 'the broken card does not parse')
  const lineNo = bytes.split('\n').indexOf(UPDATED_1) + 1
  assert.ok(lineNo > 0)
  const countUpdated = () => read().split('\n').filter((l) => l.startsWith('updated:')).length
  const emptied = cli(['edit', 'REPRO001', '--at-line', String(lineNo), '--expect', UPDATED_1, '--replace', ''])
  assert.equal(emptied.status, 2, emptied.stdout + emptied.stderr)
  assert.match(emptied.stderr, /empty --replace/)
  assert.equal(read(), bytes, 'outcome B: refused, bytes unchanged')
  const renamed = cli(['edit', 'REPRO001', '--at-line', String(lineNo), '--expect', UPDATED_1, '--replace', 'repo: 2026-11-04T12:00:00+0100'])
  assert.equal(renamed.status, 0, renamed.stdout + renamed.stderr)
  assert.equal(cli(['show', 'REPRO001']).status, 0, 'outcome A: the card parses')
  assert.equal(countUpdated(), 1, 'outcome A: exactly one updated: line remains')
  assert.ok(read().split('\n').includes(UPDATED_2), 'the second updated: line is the one that remains')
})

// The loader reads only cards placed directly in proposals/, tasks/ or archived/ (the reason a card in a zone subfolder has no edit route).
test('the loader finds a card directly in tasks/ and does not find one in a zone subfolder', () => {
  const plain = (id) => ['---', `trdd-id: ${id}`, `title: ${id} card`, 'column: todo', ...TAIL, '---', '', `# ${id} card`, ''].join('\n')
  put('design/tasks/TRDD-20261104_120000+0100-CONTROL1-control.md', plain('CONTROL1'))
  put('design/tasks/sub/TRDD-20261104_120000+0100-SUBCARD1-sub.md', plain('SUBCARD1'))
  const control = cli(['show', 'CONTROL1'])
  assert.equal(control.status, 0, control.stdout + control.stderr)
  const sub = cli(['show', 'SUBCARD1'])
  assert.equal(sub.status, 1, sub.stdout + sub.stderr)
})
test('archive of an id that does not exist is a clean not-found (exit 1, no TypeError), not a parse refusal', () => {
  put(CARD_REL, card({ variant: 'dup' }))
  const r = cli(['archive', 'NOSUCH01', '--approver', 'user'])
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stderr, /no TRDD "NOSUCH01"/)
  assert.doesNotMatch(r.stderr, /TypeError|could not run/)
})

// A line holding ESC or U+202E must never be echoed, and nothing that a terminal would act on may reach stderr. cli() strips
// ANSI sequences from the text the other tests read, so this one reads the RAW stderr (NO_COLOR=1 is set: it carries no ESC at all).
// The hint is the placeholder form whatever the line holds (the line text is never echoed), and it is line [1] of stderr.
const PLACEHOLDER_FORM = /^the parser stopped at line \d+; the broken line is at or before it; to repair it: /
test('a broken line holding ESC or U+202E is never echoed: no control or format character reaches the raw stderr', () => {
  const RLO = String.fromCharCode(0x202e) // written as a code, not as a literal: no bidi character may sit in this file
  for (const second of ['zz-dup: two\x1b[31m', 'zz-dup: two' + RLO, 'zz-dup: two\x1b[31m' + RLO, 'zz-dup:\ttwo', 'zz-dup: two   ']) {
    put(CARD_REL, card({ brokenLines: ['zz-dup: one', second] }))
    cli(['board'])
    const before = snapshot()
    const r = cli(['set', 'REPRO001', 'severity', 'high'])
    assertRefused(r, before, JSON.stringify(second))
    // '\n' is removed first: it is a control character too, and the only one stderr legitimately carries.
    assert.doesNotMatch(r.rawStderr.replace(/\n/g, ''), /[\p{Cc}\p{Cf}]/u, `${JSON.stringify(second)}: a control or format character reached stderr`)
    assert.match(hintLine(r.stderr), PLACEHOLDER_FORM, `${JSON.stringify(second)}: the hint line is the placeholder form`)
    assert.doesNotMatch(hintLine(r.stderr), /zz-dup/, 'the hint does not echo the line text')
  }
})

// The hint prints placeholders, never a line of the file: pasted as printed it must be refused, and it must not overwrite a
// healthy line even with the number filled in. Every variant, since the position js-yaml reports can be a later healthy line.
for (const variant of Object.keys(BROKEN)) {
  test(`the hint of a ${variant} header, pasted as printed, changes nothing (also with the printed line number filled in)`, () => {
    put(CARD_REL, card({ variant }))
    cli(['board'])
    const before = snapshot()
    const r = cli(['set', 'REPRO001', 'severity', 'high'])
    // TRDD-L75NW63W: the command names the running launcher, so the prefix is any path, not the bare name.
    const m = /the parser stopped at line (\d+); the broken line is at or before it; to repair it: \S*trddgrep\S* --design-dir '[^']*' edit REPRO001 --at-line '([^']*)' --expect '([^']*)' --replace '([^']*)'/.exec(r.stderr)
    assert.ok(m, r.stderr)
    const pasted = cli(['edit', 'REPRO001', '--at-line', m[2], '--expect', m[3], '--replace', m[4]])
    assert.notEqual(pasted.status, 0, 'the placeholders pasted as printed must be refused')
    assert.deepEqual(snapshot(), before, 'pasted as printed: a file changed')
    const numbered = cli(['edit', 'REPRO001', '--at-line', m[1], '--expect', m[3], '--replace', m[4]])
    assert.notEqual(numbered.status, 0, 'the placeholder text never matches a line')
    assert.deepEqual(snapshot(), before, 'with the line number filled in: a file changed')
  })
}

// S6: the completion gate used to tell a parent that its unparsed child "resolves to no card" (the card is there, its header is broken).
test('s6: move complete on a parent whose child does not parse says so, names the child, gives its edit hint, and exits 2', () => {
  put(KID_REL, ['---', 'trdd-id: OPENKID1', 'title: open child', 'column: todo', ...TAIL, 'zz-dup: one', 'zz-dup: two', '---', '', '# open child', ''].join('\n'))
  put(CARD_REL, card({ column: 'dev', extra: ['release-via: publish', 'eht: [OPENKID1]'], box: '- [x] one' }))
  cli(['board'])
  const before = snapshot()
  const r = cli(['move', 'REPRO001', 'complete', '--approver', 'user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /REPRO001 names npt\/eht child OPENKID1 whose frontmatter does not parse — moving it to 'complete'/)
  assert.match(r.stderr, /^OPENKID1 \(duplicated mapping key[^\n]*\): the parser stopped at line \d+; the broken line is at or before it; to repair it: \S*trddgrep\S* --design-dir '[^']*' edit OPENKID1 --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'$/m)
  assert.doesNotMatch(r.stderr, /resolve to no card/)
  assert.deepEqual(snapshot(), before, 'nothing written')
})

// Both groups in ONE refusal: two children that do not parse (each with its own hint, one per line) and one that does not exist.
test('s6b: move complete on a parent with two unparsed children and one missing child names both groups once and gives each unparsed child its own hint line', () => {
  const kid2Rel = 'design/tasks/TRDD-20261104_120000+0100-OPENKID2-open-child-two.md'
  const broken = (id, ...lines) => ['---', `trdd-id: ${id}`, `title: child ${id}`, 'column: todo', ...TAIL, ...lines, '---', '', `# child ${id}`, ''].join('\n')
  put(KID_REL, broken('OPENKID1', 'zz-dup: one', 'zz-dup: two'))
  put(kid2Rel, broken('OPENKID2', 'zz-other: one', 'zz-other: two'))
  put(CARD_REL, card({ column: 'dev', extra: ['release-via: publish', 'eht: [OPENKID1, OPENKID2, NOSUCH01]'], box: '- [x] one' }))
  cli(['board'])
  const before = snapshot()
  const r = cli(['move', 'REPRO001', 'complete', '--approver', 'user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  const lines = r.stderr.split('\n')
  assert.match(lines[0], /REPRO001 names npt\/eht children OPENKID1, OPENKID2 whose frontmatter does not parse, and children that resolve to no card: NOSUCH01 — moving it to 'complete'/)
  const kid1Line = lines.find((l) => l.startsWith('OPENKID1 ('))
  const kid2Line = lines.find((l) => l.startsWith('OPENKID2 ('))
  assert.match(kid1Line, /^OPENKID1 \(duplicated mapping key[^\n]*\): the parser stopped at line \d+; the broken line is at or before it; to repair it: \S*trddgrep\S* --design-dir '[^']*' edit OPENKID1 --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'$/)
  assert.match(kid2Line, /^OPENKID2 \(duplicated mapping key[^\n]*\): the parser stopped at line \d+; the broken line is at or before it; to repair it: \S*trddgrep\S* --design-dir '[^']*' edit OPENKID2 --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'$/)
  assert.deepEqual(snapshot(), before, 'nothing written')
})

// The printed command carries the card's own corpus root, so it works from any cwd. The root here holds an apostrophe: the
// `'\''` escape must survive a real shell. The test fills in the three placeholders (the real line number, the real line text, the correction) and pastes the rest exactly as printed.
test('the printed edit command, with its placeholders filled in and run in a shell whose cwd is NOT the repo, repairs the card', () => {
  REPO = path.join(T, "it's a proj")
  fs.mkdirSync(path.join(REPO, 'design', 'tasks'), { recursive: true })
  spawnSync('git', ['init', '-q'], { cwd: REPO })
  put(CARD_REL, card({ variant: 'dup' }))
  const r = cli(['set', 'REPRO001', 'severity', 'high'])
  const hint = hintLine(r.stderr)
  // TRDD-L75NW63W: the tool name is the running launcher's path; only its arguments are pasted below.
  const printed = /to repair it: \S*trddgrep\S* (.*) --at-line '<line number>' --expect '<the broken line>' --replace '<the corrected line>'$/.exec(hint)
  assert.ok(printed, hint)
  assert.ok(hint.includes(`--design-dir '${path.join(REPO, 'design').replace(/'/g, "'\\''")}' edit REPRO001`), `the root is the card's own corpus root, quoted: ${hint}`)
  const elsewhere = path.join(T, 'elsewhere')
  fs.mkdirSync(elsewhere)
  const shq = (s) => `'${s.replace(/'/g, "'\\''")}'`
  const lineNo = read().split('\n').indexOf('zz-dup: two') + 1
  assert.ok(lineNo > 0)
  const run = spawnSync('bash', ['-c', `${shq(NODE)} ${shq(DIST)} ${printed[1]} --at-line ${lineNo} --expect 'zz-dup: two' --replace 'repo: two'`], {
    cwd: elsewhere, encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') },
  })
  assert.equal(run.status, 0, run.stdout + run.stderr)
  assert.equal(cli(['show', 'REPRO001']).status, 0, 'the repaired card parses')
  assert.match(read(), /^repo: two$/m)
})

test('s6 control: a parent whose child does not exist at all still gets the "resolve to no card" refusal', () => {
  put(CARD_REL, card({ column: 'dev', extra: ['release-via: publish', 'eht: [NOSUCH01]'], box: '- [x] one' }))
  const r = cli(['move', 'REPRO001', 'complete', '--approver', 'user'])
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /children that resolve to no card: NOSUCH01/)
  assert.doesNotMatch(r.stderr, /does not parse/)
})

// S4: the batch caller of fixCorpus (no selector; the CLI `fix` always passes one) over a corpus holding an unparsed card.
// The unparsed card reads as `{}`, so a repair rule that did not skip it would "repair" it from nothing.
test('s4: a batch fixCorpus leaves an unparsed card byte-identical and still repairs the healthy card beside it', () => withTestHome(async () => {
  const { buildSync } = await import('esbuild')
  const out = path.join(T, 'trdd-doctor.mjs')
  buildSync({
    entryPoints: [path.join(ROOT, 'src', 'lib', 'trdd-doctor.ts')], outfile: out, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { fixCorpus } = await import(pathToFileURL(out).href)
  put(CARD_REL, card({ variant: 'dup' }))
  put(KID_REL, kid().replace('column: todo', 'column: wibble'))
  const bytes = read()
  const results = fixCorpus(path.join(REPO, 'design'))
  assert.ok(results.some((x) => x.id === 'OPENKID1'), 'the healthy card with an unknown column was repaired (else this test proves nothing)')
  assert.match(read(KID_REL), /^status: tasked$/m, 'the repair landed on the healthy card')
  assert.ok(!results.some((x) => x.id === 'REPRO001'), 'the unparsed card is not in the results')
  assert.equal(read(), bytes, 'the unparsed card is byte-identical')
}))

test('control: every write verb still works on a healthy card', () => {
  put(CARD_REL, card({ column: 'backburner', extra: [] }))
  // An over-refusing guard must fail here: fix and archive on a healthy card run, they are not refused.
  const fix = cli(['fix', 'REPRO001'])
  assert.equal(fix.status, 0, `fix: ${fix.stdout}${fix.stderr}`)
  for (const args of [
    ['set', 'REPRO001', 'severity', 'high'], ['append', 'REPRO001', 'Notes', 'a new line'], ['check-box', 'REPRO001', '1'],
    ['move', 'REPRO001', 'approval'],
  ]) {
    const r = cli(args)
    assert.equal(r.status, 0, `${args.join(' ')}: ${r.stdout}${r.stderr}`)
  }
  put(CARD_REL, card({ column: 'complete', extra: ['release-via: none'], box: '- [x] one' }))
  const archive = cli(['archive', 'REPRO001', '--approver', 'user'])
  assert.equal(archive.status, 0, `archive: ${archive.stdout}${archive.stderr}`)
  assert.ok(!fs.existsSync(path.join(REPO, CARD_REL)), 'the archived card left tasks/')
  assert.ok(fs.existsSync(path.join(REPO, 'design', 'archived')), 'and is in archived/')
})
