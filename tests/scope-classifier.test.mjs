// C4 (TRDD-YBJCY913): scopeOfDesignDir classifies the real USER root (userDesignRoot()) as 'user'.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs): run `npm run build` first, or the test sees a stale bundle.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'bin', 'lib', 'trddgrep.mjs')
let tmp
let userRoot

function card(scope, id) {
  return [
    '---', `trdd-id: ${id}`, 'title: scope classifier probe', 'column: backburner',
    'created: 2026-10-23T13:00:00+0200', 'updated: 2026-10-23T13:00:00+0200',
    'current-owner: main', 'assignee: main', 'task-type: feature', `scope: ${scope}`,
    'min-approval-requirement: none', 'parent-trdd: null', 'npt: []', 'eht: []',
    'blocked-by: []', 'implementation-commits: []', 'created-by: main', '---', '', `# TRDD-${id} probe`, '',
  ].join('\n')
}

function put(root, id, body) {
  const dir = path.join(root, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261023_130000+0200-${id}-probe.md`)
  fs.writeFileSync(file, body)
  return file
}

function cli(args) {
  // HOME=tmp and --no-index keep every run off the real ~/.aimaestro, ~/.cache and ~/.claude state.
  return spawnSync(process.execPath, [CLI, ...args, '--no-index'], {
    encoding: 'utf8',
    env: { ...process.env, HOME: tmp, PILLARS_USER_DESIGN_DIR: userRoot, NO_COLOR: '1' },
  })
}

const lint = (root) => cli(['--design-dir', root, 'lint', '--rule', 'SCOPE-CONTRADICTS-PATH'])

before(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'scope-classifier-'))
  userRoot = path.join(tmp, 'user-root', 'design')
})
after(() => fs.rmSync(tmp, { recursive: true, force: true }))

test('A: scope: user card in the real USER root is not flagged', () => {
  put(userRoot, 'AAAA1111', card('user', 'AAAA1111'))
  const r = lint(userRoot)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('B: scope: user card in a PROJECT corpus is flagged', () => {
  const proj = path.join(tmp, 'proj', 'design')
  put(proj, 'BBBB2222', card('user', 'BBBB2222'))
  const r = lint(proj)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('C: a card FILE path under the USER root classifies user (doctor repair call shape)', () => {
  const file = put(userRoot, 'DDDD4444', '# no frontmatter\nbody\n')
  const r = cli(['--design-dir', userRoot, 'fix', '--path', file])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(fs.readFileSync(file, 'utf8'), /^scope: user$/m)
})


// TRDD-HTWXJ3HD (USER, 2026-11-28): a card is LOCAL when it lies in a LOCAL root OR its file name ends in _localscope.md.
function putNamed(root, id, slug, body) {
  const dir = path.join(root, 'tasks')
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261023_130000+0200-${id}-${slug}.md`)
  fs.writeFileSync(file, body)
  return file
}

test('E: a suffixed card FILE in a PROJECT corpus classifies local (doctor repair call shape), an unsuffixed one project', () => {
  const proj = path.join(tmp, 'proj-suffix', 'design')
  const suffixed = putNamed(proj, 'EEEE5555', 'probe_localscope', '# no frontmatter\nbody\n')
  const plain = putNamed(proj, 'FFFF6666', 'probe', '# no frontmatter\nbody\n')
  for (const file of [suffixed, plain]) {
    const r = cli(['--design-dir', proj, 'fix', '--path', file])
    assert.equal(r.status, 0, r.stdout + r.stderr)
  }
  const s = fs.readFileSync(suffixed, 'utf8')
  assert.match(s, /^scope: local$/m)
  assert.doesNotMatch(s, /^project-id:/m)
  assert.doesNotMatch(fs.readFileSync(plain, 'utf8'), /^scope: local$/m)
})

test('F: an UNSUFFIXED card in a LOCAL root is still LOCAL; an unsuffixed scope: local card in a project corpus is flagged', () => {
  const localRoot = path.join(tmp, 'proj-local', '.claude', 'local', 'design')
  putNamed(localRoot, 'GGGG7777', 'probe', card('local', 'GGGG7777'))
  const ok = lint(localRoot)
  assert.equal(ok.status, 0, ok.stdout + ok.stderr)
  assert.doesNotMatch(ok.stdout, /SCOPE-CONTRADICTS-PATH/)
  const proj = path.join(tmp, 'proj-nosuffix', 'design')
  putNamed(proj, 'HHHH8888', 'probe', card('local', 'HHHH8888'))
  const bad = lint(proj)
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  assert.match(bad.stdout, /SCOPE-CONTRADICTS-PATH/)
})
test('D: a corpus nested under the USER root (sub/design) is classified on its own and flagged', () => {
  const nested = path.join(userRoot, 'sub', 'design')
  put(nested, 'CCCC3333', card('user', 'CCCC3333'))
  const r = lint(nested)
  assert.equal(r.status, 1, r.stdout + r.stderr)
  assert.match(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

// TRDD-HTWXJ3HD increment 3: per-card scope in lint and fix. Every probe below is a throwaway tmp tree (a git repo where the
// test needs git to track a file), never this checkout.
const SCOPE_RULES = 'SCOPE-CONTRADICTS-PATH,LOCAL-SUFFIX-MISSING,LOCAL-CARD-TRACKED,PROJECT-CITES-LOCAL'
const lintScope = (root) => cli(['--design-dir', root, 'lint', '--rule', SCOPE_RULES])
const put2 = (root, zone, id, slug, body) => {
  const dir = path.join(root, zone)
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `TRDD-20261023_130000+0200-${id}-${slug}.md`)
  fs.writeFileSync(file, body)
  return file
}
const git = (cwd, ...args) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`)
}
const names = (dir) => fs.readdirSync(dir).sort()

test('G: a suffixed scope: local card in a PROJECT corpus lints clean (no SCOPE-CONTRADICTS-PATH, no suffix finding)', () => {
  const proj = path.join(tmp, 'g', 'design')
  put2(proj, 'tasks', 'GGGG0001', 'probe_localscope', card('local', 'GGGG0001'))
  const r = lintScope(proj)
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stdout, /SCOPE-CONTRADICTS-PATH|LOCAL-SUFFIX-MISSING/)
})

test('H: a card in a LOCAL root without the suffix is LOCAL-SUFFIX-MISSING; fix --dry-run lists the rename and writes nothing; fix renames it, id and slug kept, and lint is clean', () => {
  const localRoot = path.join(tmp, 'h', '.claude', 'local', 'design')
  const file = put2(localRoot, 'tasks', 'HHHH0001', 'probe', card('local', 'HHHH0001'))
  const before = fs.readFileSync(file, 'utf8')
  const bad = lintScope(localRoot)
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  assert.match(bad.stdout, /LOCAL-SUFFIX-MISSING/)
  const dir = path.dirname(file)
  const dry = cli(['--design-dir', localRoot, 'fix', 'HHHH0001', '--dry-run'])
  assert.equal(dry.status, 0, dry.stdout + dry.stderr)
  assert.match(dry.stdout, /WOULD REPAIR/)
  // Two findings on this fixture: its fix lists two repairs, the missing status: line and the _localscope rename.
  assert.match(dry.stdout, /lint\(HHHH0001\) now: 2 — the count after the repair is known only after a real run/)
  assert.doesNotMatch(dry.stdout, /→ after:/, 'a dry run must not claim an after-count it never measured (TRDD-GT8N5C6I)')
  assert.match(dry.stdout, /renamed TRDD-20261023_130000\+0200-HHHH0001-probe\.md → TRDD-20261023_130000\+0200-HHHH0001-probe_localscope\.md/)
  assert.deepEqual(names(dir), [path.basename(file)], 'a dry run renamed the card')
  assert.equal(fs.readFileSync(file, 'utf8'), before, 'a dry run wrote the card')
  const fix = cli(['--design-dir', localRoot, 'fix', 'HHHH0001'])
  assert.equal(fix.status, 0, fix.stdout + fix.stderr)
  assert.match(fix.stdout, /lint\(HHHH0001\) before: 2 → after: 0/)
  assert.deepEqual(names(dir), ['TRDD-20261023_130000+0200-HHHH0001-probe_localscope.md'])
  assert.equal(lintScope(localRoot).status, 0)
  // The id still resolves after the rename (the store reads paths from the corpus, never from a remembered one).
  const show = cli(['--design-dir', localRoot, 'show', 'HHHH0001'])
  assert.equal(show.status, 0, show.stdout + show.stderr)
  assert.match(show.stdout, /HHHH0001/)
})

test('I: an UNTRACKED unsuffixed scope: local card in a project corpus is renamed by fix; a git-TRACKED one is flagged and left alone, the message says a rename cannot untrack it', () => {
  const root = path.join(tmp, 'i')
  fs.mkdirSync(root, { recursive: true })
  git(root, 'init', '-q')
  const proj = path.join(root, 'design')
  const free = put2(proj, 'tasks', 'IIII0001', 'free', card('local', 'IIII0001'))
  const tracked = put2(proj, 'tasks', 'IIII0002', 'held', card('local', 'IIII0002'))
  git(root, 'add', '-f', tracked)
  const bad = cli(['--design-dir', proj, 'validate', '--rule', SCOPE_RULES])
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  const rows = bad.stdout.split('\n').filter((l) => l.startsWith('ERROR'))
  const rowFor = (id) => rows.find((l) => l.split('\t')[2] === id) ?? ''
  assert.match(rowFor('IIII0001'), /Auto-fix renames it/)
  assert.match(rowFor('IIII0002'), /git TRACKS it: a rename cannot untrack it/)
  assert.doesNotMatch(rowFor('IIII0002'), /Auto-fix renames it/)
  const fixFree = cli(['--design-dir', proj, 'fix', 'IIII0001'])
  assert.equal(fixFree.status, 0, fixFree.stdout + fixFree.stderr)
  assert.ok(!fs.existsSync(free), 'the untracked card kept its old name')
  assert.ok(fs.existsSync(free.replace(/\.md$/, '_localscope.md')), 'the untracked card was not renamed')
  const fixHeld = cli(['--design-dir', proj, 'fix', 'IIII0002'])
  assert.equal(fixHeld.status, 0, fixHeld.stdout + fixHeld.stderr)
  // fix may still repair OTHER defects of the card (the missing status:), but never renames it and never touches the scope field.
  assert.ok(fs.existsSync(tracked), 'the tracked card was renamed')
  assert.match(fs.readFileSync(tracked, 'utf8'), /^scope: local$/m)
  const still = lintScope(proj)
  assert.match(still.stdout, /IIII0002/)
  assert.doesNotMatch(still.stdout, /IIII0001/)
})

test('J: a suffixed card declaring scope: project is SCOPE-CONTRADICTS-PATH; fix sets scope: local and drops project-id, no rename', () => {
  const proj = path.join(tmp, 'j', 'design')
  const file = put2(proj, 'tasks', 'JJJJ0001', 'probe_localscope', card('project', 'JJJJ0001').replace('scope: project', 'scope: project\nproject-id: demo'))
  const bad = lintScope(proj)
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  assert.match(bad.stdout, /SCOPE-CONTRADICTS-PATH/)
  const fix = cli(['--design-dir', proj, 'fix', 'JJJJ0001'])
  assert.equal(fix.status, 0, fix.stdout + fix.stderr)
  const after = fs.readFileSync(file, 'utf8')
  assert.match(after, /^scope: local$/m)
  assert.doesNotMatch(after, /^project-id:/m)
  assert.equal(lintScope(proj).status, 0)
})

test('K: a suffixed card that git TRACKS is LOCAL-CARD-TRACKED (warn); an untracked one, and one outside any repository, is not', () => {
  const root = path.join(tmp, 'k')
  fs.mkdirSync(root, { recursive: true })
  git(root, 'init', '-q')
  const proj = path.join(root, 'design')
  const tracked = put2(proj, 'tasks', 'KKKK0001', 'held_localscope', card('local', 'KKKK0001'))
  put2(proj, 'tasks', 'KKKK0002', 'free_localscope', card('local', 'KKKK0002'))
  git(root, 'add', '-f', tracked)
  const r = lintScope(proj)
  assert.match(r.stdout, /LOCAL-CARD-TRACKED/)
  assert.match(r.stdout, /KKKK0001/)
  assert.doesNotMatch(r.stdout, /KKKK0002/)
  const nogit = path.join(tmp, 'k-nogit', 'design')
  put2(nogit, 'tasks', 'KKKK0003', 'free_localscope', card('local', 'KKKK0003'))
  const clean = lintScope(nogit)
  assert.equal(clean.status, 0, clean.stdout + clean.stderr)
})

test('L: an ARCHIVED unsuffixed card in a LOCAL root is flagged but fix never renames it (archived is immutable)', () => {
  const localRoot = path.join(tmp, 'l', '.claude', 'local', 'design')
  const file = put2(localRoot, 'archived', 'LLLL0001', 'old', card('local', 'LLLL0001'))
  const bad = lintScope(localRoot)
  assert.equal(bad.status, 1, bad.stdout + bad.stderr)
  assert.match(bad.stdout, /LOCAL-SUFFIX-MISSING/)
  assert.match(bad.stdout, /archived card is immutable/)
  cli(['--design-dir', localRoot, 'fix', 'LLLL0001'])
  assert.ok(fs.existsSync(file), 'fix renamed an archived card')
})

test('M: fix --path renames an unsuffixed card in a LOCAL root exactly like fix <id>', () => {
  const localRoot = path.join(tmp, 'm', '.claude', 'local', 'design')
  const file = put2(localRoot, 'tasks', 'MMMM0001', 'probe', card('local', 'MMMM0001'))
  const r = cli(['--design-dir', localRoot, 'fix', '--path', file])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stdout, /renamed TRDD-20261023_130000\+0200-MMMM0001-probe\.md → TRDD-20261023_130000\+0200-MMMM0001-probe_localscope\.md/)
  assert.deepEqual(names(path.dirname(file)), ['TRDD-20261023_130000+0200-MMMM0001-probe_localscope.md'])
  assert.equal(lintScope(localRoot).status, 0)
})

test('N: fix renaming an untracked scope: local card in a git repo with no ignore line adds the line ONCE before the rename and git check-ignore passes; a second card adds nothing', () => {
  const root = path.join(tmp, 'n')
  fs.mkdirSync(root, { recursive: true })
  git(root, 'init', '-q')
  const proj = path.join(root, 'design')
  const a = put2(proj, 'tasks', 'NNNN0001', 'first', card('local', 'NNNN0001'))
  const b = put2(proj, 'tasks', 'NNNN0002', 'second', card('local', 'NNNN0002'))
  assert.ok(!fs.existsSync(path.join(root, '.gitignore')), 'precondition: no ignore line yet')
  const dry = cli(['--design-dir', proj, 'fix', 'NNNN0001', '--dry-run'])
  assert.equal(dry.status, 0, dry.stdout + dry.stderr)
  assert.match(dry.stdout, /would try to add the \.gitignore line/)
  assert.ok(!fs.existsSync(path.join(root, '.gitignore')), 'a dry run wrote the ignore line')
  assert.ok(fs.existsSync(a), 'a dry run renamed the card')
  for (const id of ['NNNN0001', 'NNNN0002']) {
    const r = cli(['--design-dir', proj, 'fix', id])
    assert.equal(r.status, 0, r.stdout + r.stderr)
  }
  const ignoreLines = fs.readFileSync(path.join(root, '.gitignore'), 'utf8').split('\n').filter((l) => l.includes('_localscope.md'))
  assert.deepEqual(ignoreLines, ['**/design/**/*_localscope.md'], 'the ignore line must be there exactly once')
  for (const f of [a, b]) {
    const renamed = f.replace(/\.md$/, '_localscope.md')
    assert.ok(fs.existsSync(renamed) && !fs.existsSync(f), `${f} was not renamed`)
    assert.equal(spawnSync('git', ['check-ignore', '-q', '--', renamed], { cwd: root }).status, 0, `git does not ignore ${renamed}`)
  }
})

test('O: when git would still not ignore the new name, fix renames NOTHING, leaves no .gitignore behind, says so on stderr, and the finding stays', () => {
  const root = path.join(tmp, 'o')
  fs.mkdirSync(root, { recursive: true })
  git(root, 'init', '-q')
  const proj = path.join(root, 'design')
  const file = put2(proj, 'tasks', 'OOOO0001', 'held', card('local', 'OOOO0001'))
  // A nested rule wins over the root .gitignore, so the appended line cannot make the renamed card ignored.
  fs.writeFileSync(path.join(proj, 'tasks', '.gitignore'), '!*_localscope.md\n')
  const r = cli(['--design-dir', proj, 'fix', 'OOOO0001'])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stderr, /not renamed/)
  assert.ok(fs.existsSync(file), 'the card was renamed although git would commit it')
  assert.ok(!fs.existsSync(path.join(root, '.gitignore')), 'the refused rename left the appended ignore line behind')
  assert.match(lintScope(proj).stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('P: a suffixed scope: project card whose frontmatter has no closing --- is reported WITHOUT the auto-fix promise, and fix leaves it; one with a closing --- keeps the promise', () => {
  const proj = path.join(tmp, 'p', 'design')
  const open = card('project', 'PPPP0001').split('\n').slice(0, -4).join('\n') // cut the closing ---, the blank line, the H1 and the trailing blank: only the YAML remains
  const noClose = put2(proj, 'tasks', 'PPPP0001', 'open_localscope', open)
  put2(proj, 'tasks', 'PPPP0002', 'shut_localscope', card('project', 'PPPP0002'))
  const v = cli(['--design-dir', proj, 'validate', '--rule', 'SCOPE-CONTRADICTS-PATH,UNPARSEABLE'])
  assert.equal(v.status, 1, v.stdout + v.stderr)
  const rows = v.stdout.split('\n').filter((l) => l.startsWith('ERROR'))
  const rowFor = (id) => rows.find((l) => l.split('\t')[2] === id) ?? ''
  assert.match(rowFor('PPPP0002'), /Auto-fix sets/)
  // Since TRDD-BIARK6KN R6 a header without a closing --- is not read at all, so the whole TRDD is reported, not one of its fields.
  assert.match(rowFor('PPPP0001'), /UNPARSEABLE.*no closing/)
  assert.doesNotMatch(rowFor('PPPP0001'), /Auto-fix sets/)
  const before = fs.readFileSync(noClose, 'utf8')
  cli(['--design-dir', proj, 'fix', 'PPPP0001'])
  assert.equal(fs.readFileSync(noClose, 'utf8'), before)
  assert.match(before, /^scope: project$/m)
  assert.equal(fs.readFileSync(noClose, 'utf8').includes('scope: local'), false, `fix touched the open frontmatter: ${before}`)
})
