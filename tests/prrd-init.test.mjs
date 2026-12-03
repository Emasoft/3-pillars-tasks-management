// TRDD-H4MWHRP0: `prrdgrep init [--scope project|local|user]` bootstraps an EMPTY PRRD, so a project with no
// PRRD.md (or no design/ at all) is never a dead end. Before: the rules required a PRRD, forbade hand-creating
// one, and the tool had no create verb — `prrdgrep` with no corpus only said "wrong working directory".
// Also pins the follow-ups to `add` (TRDD-QC1CPVQ5 review): it targets PRRD.md by name, and a heading or `---`
// inside a fenced block is not structure.
// Runs the BUILT CLI (bin/lib/prrdgrep.mjs, or $PRRDGREP_BIN for a mutation run) in mktemp git projects under a
// fake HOME. Each fixture project is its own throwaway `git init` repo, never this checkout.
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
const BIN = { prrdgrep: process.env.PRRDGREP_BIN || path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), trddgrep: path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs') }
const JANITOR_DATA = (home) => path.join(home, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins')
const GOLDEN_H = '## 🥇 GOLDEN — set by the USER (immutable to any agent)'
const SILVER_H = '## 🥈 SILVER — revisable without USER approval'
const SUBDIRS = ['requirements', 'specs', 'proposals', 'tasks', 'archived']
let T, PROJ

function run(tool, args, { cwd = PROJ, env = {} } = {}) {
  const e = { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules'), ...env }
  // WHY delete: a host that sets it would silently move every USER-scope test away from the fake HOME.
  if (!('PILLARS_USER_DESIGN_DIR' in env)) delete e.PILLARS_USER_DESIGN_DIR
  return spawnSync(NODE, [BIN[tool], ...args], { cwd, encoding: 'utf8', env: e })
}
const prrd = (args, o) => run('prrdgrep', args, o)
const out = (r) => `${r.stdout}${r.stderr}`
const prrdPath = (designDir) => path.join(designDir, 'requirements', 'PRRD.md')
function assertTree(designDir) {
  for (const d of SUBDIRS) assert.ok(fs.statSync(path.join(designDir, d)).isDirectory(), `${d}/ missing under ${designDir}`)
  assert.ok(fs.statSync(prrdPath(designDir)).isFile(), 'PRRD.md missing')
}
function assertLintClean(designDir, o) {
  for (const verb of ['lint', 'validate']) {
    const r = prrd(['--design-dir', designDir, verb], o)
    assert.equal(r.status, 0, `${verb}: ${out(r)}`)
    assert.match(r.stdout, /1 document\(s\)/)
  }
}

// TRDD-4JWNJQEE increment D (D5): `add` ends every new rule line with a block {created:T, updated:T}. The helper checks the stamp (exactly
// `expected` stamped lines, both dates in the ISO shape, created equal to updated) and returns the file with the stamps cut, so the tests
// below still assert every byte they asserted before.
const STAMPED = /^(- \*\*[GS]\d+\.\d+\*\*.*) \{created:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}), updated:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4})\}$/gm
function unstamp(text, expected) {
  let stamped = 0
  const plain = text.replace(STAMPED, (_, line, created, updated) => {
    stamped++
    assert.equal(created, updated, 'created and updated of a new rule must be equal')
    return line
  })
  assert.equal(stamped, expected, `expected ${expected} stamped rule line(s), found ${stamped}`)
  return plain
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: this test must not be skipped')
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'prrd-init-')))
  PROJ = path.join(T, 'proj')
  fs.mkdirSync(PROJ)
  const g = spawnSync('git', ['init', '-q', PROJ], { encoding: 'utf8' })
  assert.equal(g.status, 0, g.stderr)
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test('no corpus: list and lint exit 2 with the init hint and "no project rules" (not "wrong working directory")', () => {
  for (const verb of ['list', 'lint']) {
    const r = prrd([verb])
    assert.equal(r.status, 2, out(r))
    // TRDD-L75NW63W: the hint names the launcher that is actually running, not the bare name PATH may resolve.
    assert.ok(r.stderr.includes('`' + BIN.prrdgrep + ' init --scope project` creates an empty one'), r.stderr)
    assert.match(r.stderr, /Until then the project has no project rules/)
    assert.doesNotMatch(r.stderr, /wrong working directory/)
  }
})

test('no corpus inside .claude/local: the hint names --scope local', () => {
  const local = path.join(PROJ, '.claude', 'local')
  fs.mkdirSync(local, { recursive: true })
  const r = prrd(['list'], { cwd: local })
  assert.equal(r.status, 2, out(r))
  assert.ok(r.stderr.includes('`' + BIN.prrdgrep + ' init --scope local`'), r.stderr)
})

test('requirements/ without PRRD.md: lint and add exit 2 with the init hint', () => {
  fs.mkdirSync(path.join(PROJ, 'design', 'requirements'), { recursive: true })
  for (const args of [['lint'], ['add', 'silver', 'x']]) {
    const r = prrd(args)
    assert.equal(r.status, 2, out(r))
    assert.ok(r.stderr.includes(BIN.prrdgrep + ' init --scope project'), `${args[0]}: ${r.stderr}`)
  }
})

test('help lists init and states the tool as the supported way to read and write, citing no other project rule; specgrep help does not list init', () => {
  const r = prrd(['help'])
  assert.equal(r.status, 0, r.stderr)
  assert.ok(r.stdout.includes(BIN.prrdgrep + ' init [--scope project|local|user]'), r.stdout)
  assert.ok(r.stdout.includes('This tool is the supported way to read and write these files.'), r.stdout)
  const s = run('specgrep', ['help'])
  assert.equal(s.status, 0, s.stderr)
  assert.ok(!s.stdout.includes('init [--scope'), 'specgrep advertises a verb it refuses')
  assert.ok(s.stdout.includes('This tool is the supported way to read and write these files.'), 'shared banner differs')
  assert.doesNotMatch(r.stdout + s.stdout, /G12\.1|ai-maestro/, 'the help cites a rule of another project')
})

test('specgrep init is refused with exit 2 and creates nothing', () => {
  const r = run('specgrep', ['init'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /has no `init`/)
  assert.ok(!fs.existsSync(path.join(PROJ, 'design')), 'specgrep init created a design/')
})

test('project init creates the five folders and a zero-rule PRRD: frontmatter, GOLDEN then SILVER, each closed by ---', () => {
  const r = prrd(['init'])
  assert.equal(r.status, 0, out(r))
  const dd = path.join(PROJ, 'design')
  assertTree(dd)
  const body = fs.readFileSync(prrdPath(dd), 'utf8')
  assert.match(body, /^---\nprrd-version: 0\.1\nupdated: \d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d{4}\nproject: "proj"\nproject-id: proj\ncanonical-source: "design\/requirements\/PRRD\.md"\nmirrors: \[\]\nhighest-rule-number: 0\n---\n/)
  assert.ok(body.endsWith(`${GOLDEN_H}\n\n---\n\n${SILVER_H}\n\n---\n`), JSON.stringify(body.slice(-200)))
  assert.doesNotMatch(body, /^\s*-\s+\*\*[GS]\d+\.\d+\*\*/m, 'the skeleton declares a rule')
  assert.match(r.stdout, /created\s+\S+PRRD\.md/)
})

// TRDD-7CYLO416: the intro line of the init template is copied into every new PRRD and nothing rewrites it on `add`, so it must stay
// true at any rule count. The old wording ("holds no rules yet ... until a rule is added") became false after the first rule.
test('a fresh init PRRD states the two tier lists as the rules and carries no sentence that is false once a rule is added', () => {
  assert.equal(prrd(['init']).status, 0)
  const body = fs.readFileSync(prrdPath(path.join(PROJ, 'design')), 'utf8')
  assert.ok(body.includes('The rules of this project are the entries of the two tier lists below'), 'the count-independent intro line is missing')
  assert.ok(!body.includes('no rules yet'), 'the template says "no rules yet"')
  assert.ok(!body.includes('until a rule is added'), 'the template says "until a rule is added"')
})

test('project init passes lint and validate, env detects the corpus, and add silver then lands S1.1 inside SILVER', () => {
  assert.equal(prrd(['init']).status, 0)
  const dd = path.join(PROJ, 'design')
  assertLintClean(dd)
  const e = prrd(['env'])
  assert.equal(e.status, 0, out(e))
  assert.ok(e.stdout.includes(`corpus=${path.join(dd, 'requirements')}\n`), e.stdout)
  assert.match(e.stdout, /corpus_rule=cwd/)
  const a = prrd(['add', 'silver', 'x'])
  assert.equal(a.status, 0, out(a))
  assert.match(a.stdout, /added S1\.1 to the SILVER section/)
  assert.ok(unstamp(fs.readFileSync(prrdPath(dd), 'utf8'), 1).endsWith(`${SILVER_H}\n\n- **S1.1** — x\n\n---\n`))
  const g = prrd(['add', 'golden', 'y', '--user'])
  assert.equal(g.status, 0, out(g))
  assert.ok(unstamp(fs.readFileSync(prrdPath(dd), 'utf8'), 2).includes(`${GOLDEN_H}\n\n- **G2.1** — y\n\n---\n`))
  assertLintClean(dd)
})

test('project init from a subdirectory creates design/ at the git toplevel, where later runs find it', () => {
  const sub = path.join(PROJ, 'a', 'b')
  fs.mkdirSync(sub, { recursive: true })
  assert.equal(prrd(['init'], { cwd: sub }).status, 0)
  assertTree(path.join(PROJ, 'design'))
  assert.ok(!fs.existsSync(path.join(sub, 'design')), 'init wrote design/ at cwd')
  const l = prrd(['lint'], { cwd: sub })
  assert.equal(l.status, 0, out(l))
})

test('init is idempotent: a second run exits 0, reports every path kept, and leaves the PRRD byte-identical', () => {
  assert.equal(prrd(['init']).status, 0)
  const p = prrdPath(path.join(PROJ, 'design'))
  const before = fs.readFileSync(p)
  const r = prrd(['init'])
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stdout, /^created/m)
  assert.equal(r.stdout.split('\n').filter((l) => l.startsWith('kept')).length, 7, r.stdout)
  assert.ok(fs.readFileSync(p).equals(before), 'the second init rewrote PRRD.md')
})

test('init never overwrites: an existing PRRD with rules and an existing folder are kept byte-identical, exit 0', () => {
  const dd = path.join(PROJ, 'design')
  fs.mkdirSync(path.join(dd, 'requirements'), { recursive: true })
  fs.mkdirSync(path.join(dd, 'specs'))
  fs.writeFileSync(path.join(dd, 'specs', 'keep.md'), 'mine\n')
  const mine = `# mine\n\n${SILVER_H}\n\n- **S4.2** — an existing rule\n`
  fs.writeFileSync(prrdPath(dd), mine)
  const r = prrd(['init'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /kept\s+\S+PRRD\.md/)
  assert.match(r.stdout, /kept\s+\S+specs\n/)
  assert.equal(fs.readFileSync(prrdPath(dd), 'utf8'), mine)
  assert.equal(fs.readFileSync(path.join(dd, 'specs', 'keep.md'), 'utf8'), 'mine\n')
  assertTree(dd)
})

test('init refuses (exit 2) when a FILE sits where a folder goes, and leaves it unchanged', () => {
  fs.mkdirSync(path.join(PROJ, 'design'))
  fs.writeFileSync(path.join(PROJ, 'design', 'tasks'), 'not a dir\n')
  const r = prrd(['init'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /exists and is not a directory/)
  assert.equal(fs.readFileSync(path.join(PROJ, 'design', 'tasks'), 'utf8'), 'not a dir\n')
})

test('local init: .claude/local/design tree, .claude/local/ gitignored once (git agrees), add works on it', () => {
  fs.writeFileSync(path.join(PROJ, '.gitignore'), 'node_modules/') // no trailing newline
  const r = prrd(['init', '--scope', 'local'])
  assert.equal(r.status, 0, out(r))
  const dd = path.join(PROJ, '.claude', 'local', 'design')
  assertTree(dd)
  assert.ok(!fs.existsSync(path.join(PROJ, 'design')), 'local init created the PROJECT design/')
  assert.deepEqual(fs.readdirSync(path.join(PROJ, '.claude')), ['local'], 'init created an extra dot folder')
  assert.equal(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8'), 'node_modules/\n.claude/local/\n')
  const ci = spawnSync('git', ['-C', PROJ, 'check-ignore', '-q', '.claude/local/design/requirements/PRRD.md'])
  assert.equal(ci.status, 0, 'git does not ignore the LOCAL PRRD')
  assert.match(fs.readFileSync(prrdPath(dd), 'utf8'), /canonical-source: "\.claude\/local\/design\/requirements\/PRRD\.md"/)
  assert.equal(prrd(['init', '--scope', 'local']).status, 0)
  assert.equal(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8'), 'node_modules/\n.claude/local/\n', 'appended twice')
  assertLintClean(dd)
  const e = prrd(['env'], { cwd: path.join(PROJ, '.claude', 'local') })
  assert.ok(e.stdout.includes(`corpus=${path.join(dd, 'requirements')}\n`), out(e))
  const a = prrd(['--design-dir', dd, 'add', 'silver', 'x'])
  assert.equal(a.status, 0, out(a))
  assertLintClean(dd)
})

test('local init respects an existing ignore rule that already covers it and appends nothing', () => {
  fs.writeFileSync(path.join(PROJ, '.gitignore'), '.claude/\n')
  const r = prrd(['init', '--scope', 'local'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /gitignore-already-ignored/)
  assert.equal(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8'), '.claude/\n')
})

test('user init creates only design/ under the resolved USER root (default rung), and the corpus works', () => {
  const userRoot = path.join(T, '.claude', '3-pillars')
  fs.mkdirSync(userRoot, { recursive: true })
  const r = prrd(['init', '--scope', 'user'])
  assert.equal(r.status, 0, out(r))
  const dd = path.join(userRoot, 'design')
  assertTree(dd)
  assert.deepEqual(fs.readdirSync(userRoot), ['design'])
  assert.ok(!fs.existsSync(path.join(PROJ, 'design')), 'user init touched the project')
  assertLintClean(dd)
  assert.equal(prrd(['--design-dir', dd, 'add', 'silver', 'x']).status, 0)
})

test('user init honours PILLARS_USER_DESIGN_DIR (the resolver override)', () => {
  const root = path.join(T, 'elsewhere')
  fs.mkdirSync(root)
  const r = prrd(['init', '--scope', 'user'], { env: { PILLARS_USER_DESIGN_DIR: path.join(root, 'design') } })
  assert.equal(r.status, 0, out(r))
  assertTree(path.join(root, 'design'))
})

test('user init on a fresh HOME (only ~/.claude): creates 3-pillars/ and design/ under it (plan DD3), the corpus works', () => {
  fs.mkdirSync(path.join(T, '.claude'))
  const r = prrd(['init', '--scope', 'user'])
  assert.equal(r.status, 0, out(r))
  const userRoot = path.join(T, '.claude', '3-pillars')
  assert.match(r.stdout, new RegExp(`^created\\s+${userRoot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'))
  assertTree(path.join(userRoot, 'design'))
  assert.deepEqual(fs.readdirSync(userRoot), ['design'])
  assert.doesNotMatch(r.stderr, /by hand|create it/)
  assertLintClean(path.join(userRoot, 'design'))
})

test('user init refuses (exit 2) and creates nothing when ~/.claude itself is absent (DD3 creates only two levels)', () => {
  const r = prrd(['init', '--scope', 'user'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /init refused/)
  assert.ok(!fs.existsSync(path.join(T, '.claude')), 'user init created ~/.claude')
})

test('user init refuses (exit 2) when PILLARS_USER_DESIGN_DIR names a folder whose parent is absent, and creates nothing', () => {
  const r = prrd(['init', '--scope', 'user'], { env: { PILLARS_USER_DESIGN_DIR: path.join(T, 'nope', 'design') } })
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /PILLARS_USER_DESIGN_DIR/)
  assert.doesNotMatch(r.stderr, /by hand|create it/)
  assert.ok(!fs.existsSync(path.join(T, 'nope')), 'user init created the override parent')
})

test('--scope is refused on other verbs and with a bad value; --design-dir is refused with --scope user', () => {
  assert.equal(prrd(['init']).status, 0)
  for (const args of [['list', '--scope', 'local'], ['init', '--scope', 'team'], ['--design-dir', path.join(PROJ, 'design'), 'init', '--scope', 'user']]) {
    const r = prrd(args)
    assert.equal(r.status, 2, `${args.join(' ')}: ${out(r)}`)
  }
})

test('add skips a fenced heading and a fenced ---, but numbers past a fenced declaration (the gate counts it)', () => {
  assert.equal(prrd(['init']).status, 0)
  const p = prrdPath(path.join(PROJ, 'design'))
  // A quoted anatomy BEFORE the real sections: a fenced SILVER heading, a fenced `---`, a fenced S9.1.
  const doc = fs.readFileSync(p, 'utf8').replace(
    '# Project Requirements & Rules\n',
    `# Project Requirements & Rules\n\n\`\`\`markdown\n${SILVER_H}\n\n- **S9.1** — example\n\n---\n\`\`\`\n`,
  )
  fs.writeFileSync(p, doc)
  const a = prrd(['add', 'silver', 'real'])
  assert.equal(a.status, 0, out(a))
  assert.match(a.stdout, /added S10\.1/)
  const after = fs.readFileSync(p, 'utf8')
  assert.ok(unstamp(after, 1).endsWith(`${SILVER_H}\n\n- **S10.1** — real\n\n---\n`), JSON.stringify(after.slice(-160)))
  assert.ok(after.includes(`\`\`\`markdown\n${SILVER_H}\n\n- **S9.1** — example\n\n---\n\`\`\``), 'the fence was edited')
})

test('add ends the section at the real ---, not at a --- or ## inside a fence within the section', () => {
  assert.equal(prrd(['init']).status, 0)
  const p = prrdPath(path.join(PROJ, 'design'))
  const doc = fs.readFileSync(p, 'utf8').replace(
    `${SILVER_H}\n\n---\n`,
    // Fence at column 0, so its `---` and `## Notes` match the section-end tests unless fences are skipped.
    `${SILVER_H}\n\n- **S1.1** — one\n\n~~~\n---\n## Notes\n~~~\n\n---\n`,
  )
  fs.writeFileSync(p, doc)
  const a = prrd(['add', 'silver', 'two'])
  assert.equal(a.status, 0, out(a))
  assert.ok(unstamp(fs.readFileSync(p, 'utf8'), 1).endsWith('~~~\n---\n## Notes\n~~~\n\n- **S2.1** — two\n\n---\n'), fs.readFileSync(p, 'utf8'))
})

test('init from inside .claude/local is refused (exit 2) and nests nothing', () => {
  const local = path.join(PROJ, '.claude', 'local')
  fs.mkdirSync(local, { recursive: true })
  for (const scope of ['project', 'local']) {
    const r = prrd(['init', '--scope', scope], { cwd: local })
    assert.equal(r.status, 2, `${scope}: ${out(r)}`)
    assert.match(r.stderr, /is inside \.claude\/local — run init from the project/)
  }
  assert.deepEqual(fs.readdirSync(local), [], 'init created something under .claude/local')
})


// ---- init follow-ups (TRDD-H4MWHRP0 review): project-id, USER root on a janitor host, wx, no-git ----
const trdd = (args, o) => run('trddgrep', [...args, '--no-index'], o)
const cardIn = (designDir) => {
  const files = fs.readdirSync(path.join(designDir, 'tasks')).filter((f) => f.startsWith('TRDD-'))
  assert.equal(files.length, 1, JSON.stringify(files))
  return fs.readFileSync(path.join(designDir, 'tasks', files[0]), 'utf8')
}
function gitProject(name) {
  const dir = path.join(T, name)
  fs.mkdirSync(dir)
  assert.equal(spawnSync('git', ['init', '-q', dir]).status, 0)
  return dir
}

test('project init writes a project-id trddgrep accepts: new without --author binds the card to it', () => {
  assert.equal(prrd(['init']).status, 0)
  const n = trdd(['new', '--title', 'x', '--task-type', 'docs'])
  assert.equal(n.status, 0, out(n))
  const c = cardIn(path.join(PROJ, 'design'))
  assert.match(c, /^scope: project$/m)
  assert.match(c, /^project-id: proj$/m)
  assert.match(c, /^created-by: main-agent@proj$/m)
})

test('project-id is the folder name normalized to the accepted shape ("my proj" -> my-proj)', () => {
  const dir = gitProject('my proj')
  const r = prrd(['init'], { cwd: dir })
  assert.equal(r.status, 0, out(r))
  assert.match(fs.readFileSync(prrdPath(path.join(dir, 'design')), 'utf8'), /^project: "my proj"\nproject-id: my-proj$/m)
  assert.doesNotMatch(r.stderr, /warning/)
})

test('a folder name that normalizes to nothing: no project-id line, a stderr warning, exit 0, lint clean', () => {
  const dir = gitProject('---')
  const r = prrd(['init'], { cwd: dir })
  assert.equal(r.status, 0, out(r))
  const dd = path.join(dir, 'design')
  assert.doesNotMatch(fs.readFileSync(prrdPath(dd), 'utf8'), /^project-id:/m)
  assert.match(r.stderr, /warning: no project-id written/)
  assertLintClean(dd, { cwd: dir })
})

test('local init carries the project-id for the author, but the local card carries none (overlay: local cards have no project-id)', () => {
  assert.equal(prrd(['init', '--scope', 'local']).status, 0)
  const dd = path.join(PROJ, '.claude', 'local', 'design')
  assert.match(fs.readFileSync(prrdPath(dd), 'utf8'), /^project-id: proj$/m)
  const n = trdd(['--design-dir', dd, 'new', '--title', 'x', '--task-type', 'docs'])
  assert.equal(n.status, 0, out(n))
  const c = cardIn(dd)
  assert.match(c, /^scope: local$/m)
  assert.doesNotMatch(c, /^project-id:/m)
  assert.match(c, /^created-by: main-agent@proj$/m)
})

// ---- TRDD-HTWXJ3HD: LOCAL cards end in _localscope.md and are gitignored by name ----
const taskFiles = (designDir) => fs.readdirSync(path.join(designDir, 'tasks')).filter((f) => f.startsWith('TRDD-'))
const rootIgnore = () => fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8')
// The line the USER's rule asks for: "files in design/ ending with _localscope.md" (TRDD-HTWXJ3HD).
const IGNORE_LINE = '**/design/**/*_localscope.md'
const gitIgnores = (rel) => spawnSync('git', ['-C', PROJ, 'check-ignore', '-q', '--', rel]).status === 0

test('project init also ignores **/design/**/*_localscope.md (tasks, proposals; not outside design/): one appended line, git agrees, a second init appends nothing', () => {
  const r = prrd(['init'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /^gitignore-appended\s/m)
  assert.equal(rootIgnore(), `${IGNORE_LINE}\n`)
  assert.ok(gitIgnores('design/tasks/TRDD-20261128_000000+0100-ABCD1234-x_localscope.md'), 'git does not ignore a suffixed card')
assert.ok(!gitIgnores('design/tasks/TRDD-20261128_000000+0100-ABCD1234-x.md'), 'git ignores an unsuffixed card')
  assert.ok(gitIgnores('design/proposals/TRDD-20261128_000000+0100-ABCD1234-x_localscope.md'), 'git does not ignore a suffixed proposal')
  // The USER's rule is scoped to design/: a *_localscope.md anywhere else is not ours to ignore.
  assert.ok(!gitIgnores('foo_localscope.md'), 'git ignores foo_localscope.md at the repo root')
  assert.ok(!gitIgnores('docs/foo_localscope.md'), 'git ignores docs/foo_localscope.md')
  const r2 = prrd(['init'])
  assert.equal(r2.status, 0, out(r2))
  assert.match(r2.stdout, /^gitignore-already-ignored\s/m)
  assert.equal(rootIgnore(), `${IGNORE_LINE}\n`, 'appended twice')
})

test('init on a corpus folder not named design/ still exits 0 with a stderr warning and leaves .gitignore alone; new --local there refuses', () => {
  const docs = path.join(PROJ, 'docs')
  fs.mkdirSync(docs)
  const r = prrd(['init', '--design-dir', docs])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stderr, /warning: .*git still does not ignore docs\/tasks\/probe_localscope\.md.*new --local will refuse/)
  assert.ok(!fs.existsSync(path.join(PROJ, '.gitignore')), 'the failed ignore left a .gitignore behind')
  const n = trdd(['--design-dir', docs, 'new', '--title', 'x', '--task-type', 'docs', '--author', 'user', '--local'])
  assert.equal(n.status, 2, out(n))
  assert.match(n.stderr, /git still does not ignore/)
  assert.deepEqual(fs.readdirSync(path.join(docs, 'tasks')).filter((f) => f.startsWith('TRDD-')), [])
})

test('new into a LOCAL root writes a name ending in _localscope.md exactly once, scope local, no project-id', () => {
  assert.equal(prrd(['init', '--scope', 'local']).status, 0)
  const dd = path.join(PROJ, '.claude', 'local', 'design')
  for (const extra of [[], ['--local']]) {
    const n = trdd(['--design-dir', dd, 'new', '--title', `probe ${extra.length}`, '--task-type', 'docs', ...extra])
    assert.equal(n.status, 0, out(n))
  }
  const names = taskFiles(dd)
  assert.equal(names.length, 2, JSON.stringify(names))
  for (const f of names) {
    assert.match(f, /^TRDD-\d{8}_\d{6}[+-]\d{4}-[A-Z0-9]{8}-probe-[01]_localscope\.md$/, f)
    const c = fs.readFileSync(path.join(dd, 'tasks', f), 'utf8')
    assert.match(c, /^scope: local$/m)
    assert.doesNotMatch(c, /^project-id:/m)
  }
  assert.equal(rootIgnore(), '.claude/local/\n', 'the folder rule already covers the card; nothing may be appended')
})

test('new --local in a git project: suffixed name, scope local, no project-id, ignore line added once, git agrees', () => {
  const dd = path.join(PROJ, 'design')
  fs.mkdirSync(dd)
  assert.ok(!fs.existsSync(path.join(PROJ, '.gitignore')))
  const mint = (title) => trdd(['new', '--title', title, '--task-type', 'docs', '--author', 'user', '--local'])
  const a = mint('first local')
  assert.equal(a.status, 0, out(a))
  assert.equal(rootIgnore(), `${IGNORE_LINE}\n`)
  const b = mint('second local')
  assert.equal(b.status, 0, out(b))
  assert.equal(rootIgnore(), `${IGNORE_LINE}\n`, 'a second mint appended the line again')
  const names = taskFiles(dd)
  assert.equal(names.length, 2, JSON.stringify(names))
  for (const f of names) {
    assert.match(f, /-(first|second)-local_localscope\.md$/, f)
    assert.ok(gitIgnores(`design/tasks/${f}`), `git does not ignore ${f}`)
    const c = fs.readFileSync(path.join(dd, 'tasks', f), 'utf8')
    assert.match(c, /^scope: local$/m)
    assert.doesNotMatch(c, /^project-id:/m)
  }
  assert.equal(spawnSync('git', ['-C', PROJ, 'status', '--porcelain', '--', 'design'], { encoding: 'utf8' }).stdout.includes('TRDD-'), false, 'git status lists a LOCAL card')
})

test('new --local is refused (exit 2) and writes no card when git would still track the file', () => {
  const dd = path.join(PROJ, 'design')
  fs.mkdirSync(path.join(dd, 'tasks'), { recursive: true })
  // A nested rule wins over the root .gitignore, so the appended root line cannot make the card ignored.
  fs.writeFileSync(path.join(dd, 'tasks', '.gitignore'), '!*_localscope.md\n')
  const r = trdd(['new', '--title', 'refused', '--task-type', 'docs', '--author', 'user', '--local'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /git still does not ignore/)
  assert.deepEqual(taskFiles(dd), [], 'a card was written')
  assert.ok(!fs.existsSync(path.join(PROJ, '.gitignore')), 'the refused mint left the appended root .gitignore behind')
})

test('a refused new --local creates no folder at all: the zone dir stays absent when the nested rule sits above it', () => {
  const dd = path.join(PROJ, 'design')
  fs.mkdirSync(dd)
  fs.writeFileSync(path.join(dd, '.gitignore'), '!*_localscope.md\n')
  const r = trdd(['new', '--title', 'refused', '--task-type', 'docs', '--author', 'user', '--local'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /git still does not ignore/)
  assert.ok(!fs.existsSync(path.join(dd, 'tasks')), 'the refused mint created design/tasks')
  assert.deepEqual(fs.readdirSync(dd), ['.gitignore'], 'the refused mint wrote something into design/')
  assert.ok(!fs.existsSync(path.join(PROJ, '.gitignore')), 'the refused mint left the appended root .gitignore behind')
})

test('a refused new --local restores a PRE-EXISTING root .gitignore byte for byte (no trailing newline kept)', () => {
  const dd = path.join(PROJ, 'design')
  fs.mkdirSync(path.join(dd, 'tasks'), { recursive: true })
  fs.writeFileSync(path.join(dd, 'tasks', '.gitignore'), '!*_localscope.md\n')
  fs.writeFileSync(path.join(PROJ, '.gitignore'), 'node_modules/') // no trailing newline: the append adds one, the restore must remove it
  const r = trdd(['new', '--title', 'refused', '--task-type', 'docs', '--author', 'user', '--local'])
  assert.equal(r.status, 2, out(r))
  assert.equal(fs.readFileSync(path.join(PROJ, '.gitignore'), 'utf8'), 'node_modules/')
})

test('new --local prints no git add hint for the ignored card', () => {
  fs.mkdirSync(path.join(PROJ, 'design'))
  const r = trdd(['new', '--title', 'hint', '--task-type', 'docs', '--author', 'user', '--local'])
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stdout, /git add \S+ && git commit/)
  assert.match(r.stdout, /gitignored by name/)
})

test('new --local outside a git repository mints the suffixed card and writes no .gitignore', () => {
  const dir = path.join(T, 'nogit')
  fs.mkdirSync(path.join(dir, 'design'), { recursive: true })
  const r = trdd(['new', '--title', 'nogit', '--task-type', 'docs', '--author', 'user', '--local'], { cwd: dir })
  assert.equal(r.status, 0, out(r))
  assert.match(taskFiles(path.join(dir, 'design'))[0], /-nogit_localscope\.md$/)
  assert.ok(!fs.existsSync(path.join(dir, '.gitignore')))
})

test('lint is clean for a freshly minted new --local card in a project corpus: no SCOPE-CONTRADICTS-PATH (per-card scope, TRDD-HTWXJ3HD)', () => {
  assert.equal(prrd(['init']).status, 0)
  const n = trdd(['new', '--title', 'gap', '--task-type', 'docs', '--local'])
  assert.equal(n.status, 0, out(n))
  const r = trdd(['lint'])
  // WHY: a card's own scope is LOCAL when its name ends in _localscope.md, so scope: local no longer contradicts a project corpus.
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stdout, /SCOPE-CONTRADICTS-PATH/)
})

test('user init on a janitor host with no DATA/design: the tree lands at ~/.claude/3-pillars/design (DD6), nothing in the janitor', () => {
  const data = JANITOR_DATA(T)
  fs.mkdirSync(data, { recursive: true })
  const r = prrd(['init', '--scope', 'user'])
  assert.equal(r.status, 0, out(r))
  const dd = path.join(T, '.claude', '3-pillars', 'design')
  assertTree(dd)
  assert.deepEqual(fs.readdirSync(data), [], 'user init wrote into the janitor DATA dir')
  assert.doesNotMatch(fs.readFileSync(prrdPath(dd), 'utf8'), /^project-id:/m)
  assertLintClean(dd)
})

test('user init on a janitor host whose DATA/design already exists: the janitor folder is an ordinary folder, the tree lands at ~/.claude/3-pillars/design (DD6) and the janitor folder stays empty', () => {
  const legacy = path.join(JANITOR_DATA(T), 'design')
  fs.mkdirSync(legacy, { recursive: true })
  const r = prrd(['init', '--scope', 'user'])
  assert.equal(r.status, 0, out(r))
  assertTree(path.join(T, '.claude', '3-pillars', 'design'))
  assert.deepEqual(fs.readdirSync(legacy), [], 'user init wrote into the janitor DATA design dir')
})

test('project-id: folder names a YAML parser reads as a non-string get no project-id line, a warning, exit 0', () => {
  // No two names differ only in case: macOS volumes are case-insensitive, so gitProject would collide.
  for (const name of ['123', '1e3', '0x1F', '1.5', 'true', 'No', 'ON', 'NULL', 'y', '1_000', '2026-11-04']) {
    const dir = gitProject(name)
    const r = prrd(['init'], { cwd: dir })
    assert.equal(r.status, 0, `${name}: ${out(r)}`)
    assert.doesNotMatch(fs.readFileSync(prrdPath(path.join(dir, 'design')), 'utf8'), /^project-id:/m, name)
    assert.match(r.stderr, /warning: no project-id written/, name)
    assert.doesNotMatch(r.stdout, /^project-id\s/m, name)
  }
})

test('project-id: the chosen id is printed as a stdout step line', () => {
  const r = prrd(['init'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /^project-id\s+proj$/m)
})

test('project-id: `proj.` and `a..b` pass the main-agent@<project-id> grammar, so init writes them and trddgrep new binds to them', () => {
  for (const name of ['proj.', 'a..b']) {
    const dir = gitProject(name)
    assert.equal(prrd(['init'], { cwd: dir }).status, 0, name)
    const dd = path.join(dir, 'design')
    assert.match(fs.readFileSync(prrdPath(dd), 'utf8'), new RegExp(`^project-id: ${name.replace(/\./g, '\\.')}$`, 'm'))
    const n = trdd(['new', '--title', 'x', '--task-type', 'docs'], { cwd: dir })
    assert.equal(n.status, 0, `${name}: ${out(n)}`)
    assert.match(cardIn(dd), new RegExp(`^created-by: main-agent@${name.replace(/\./g, '\\.')}$`, 'm'))
  }
})

test('concurrent inits: exactly one creates PRRD.md (exclusive open), every other reports it kept, all exit 0', async () => {
  const { spawn } = await import('node:child_process')
  const e = { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') }
  delete e.PILLARS_USER_DESIGN_DIR
  const one = () => new Promise((resolve) => {
    const c = spawn(NODE, [BIN.prrdgrep, 'init'], { cwd: PROJ, env: e })
    let so = ''
    c.stdout.on('data', (d) => { so += d })
    c.on('close', (status) => resolve({ status, stdout: so }))
  })
  const rs = await Promise.all(Array.from({ length: 4 }, one))
  for (const r of rs) assert.equal(r.status, 0, r.stdout)
  const created = rs.filter((r) => /^created\s+\S+PRRD\.md$/m.test(r.stdout)).length
  assert.equal(created, 1, rs.map((r) => r.stdout).join('\n----\n'))
  assertLintClean(path.join(PROJ, 'design'))
})

test('not a git repo: project init lands at <cwd>/design; local init exits 0, writes no .gitignore, and warns on stderr', () => {
  const dir = path.join(T, 'plain')
  fs.mkdirSync(dir)
  const p = prrd(['init'], { cwd: dir })
  assert.equal(p.status, 0, out(p))
  assertTree(path.join(dir, 'design'))
  const r = prrd(['init', '--scope', 'local'], { cwd: dir })
  assert.equal(r.status, 0, out(r))
  assertTree(path.join(dir, '.claude', 'local', 'design'))
  assert.ok(!fs.existsSync(path.join(dir, '.gitignore')), 'a .gitignore was written outside git')
  assert.match(r.stdout, /^gitignore-no-git\s/m)
  assert.match(r.stderr, /is not a git repository, so \.claude\/local\/ was NOT added to a \.gitignore/)
})

// D1 is invisible through the CLI (it reads one HOME for both), so initPrrdScope is bundled with the same esbuild
// settings as scripts/build.mjs and called with a home that is NOT the process HOME (index-location-gaps precedent).
test('initPrrdScope with an explicit home that userDesignRoot resolved to its DD6 root creates the tree, not the override refusal', async () => {
  const { buildSync } = await import('esbuild')
  const bundle = path.join(T, 'prrd-init.mjs')
  const entry = path.join(T, 'prrd-init-entry.ts')
  const lib = (f) => JSON.stringify(path.join(ROOT, 'src', 'lib', 'pillar', f))
  fs.writeFileSync(entry, `export { initPrrdScope } from ${lib('prrd-init.ts')}\nexport { userDesignRoot } from ${lib('user-design-root.ts')}\n`)
  buildSync({
    entryPoints: [entry], outfile: bundle, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', external: ['better-sqlite3'], logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { initPrrdScope, userDesignRoot } = await import(pathToFileURL(bundle).href)
  const fakeHome = path.join(T, 'fake-home')
  fs.mkdirSync(path.join(fakeHome, '.claude'), { recursive: true })
  assert.notEqual(os.homedir(), fakeHome, 'precondition: the test process HOME is not the fake one')
  const dd = userDesignRoot({}, fakeHome)
  assert.equal(dd, path.join(fakeHome, '.claude', '3-pillars', 'design'), 'precondition: the fake home has .claude/ but no 3-pillars/ yet, and no override is passed, so userDesignRoot() gives the default root')
  const res = initPrrdScope('user', dd, fakeHome)
  assert.equal(res.prrdPath, prrdPath(dd))
  assertTree(dd)
  assert.deepEqual(fs.readdirSync(path.join(fakeHome, '.claude', '3-pillars')), ['design'])
})

test('linked git worktree: init records the MAIN checkout name as project-id, not the worktree folder', () => {
  const main = gitProject('mainproj')
  assert.equal(spawnSync('git', ['-C', main, '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init']).status, 0)
  const wt = path.join(T, 'wt folder') // a space on purpose: the derivation must not parse a path out of a list
  const w = spawnSync('git', ['-C', main, 'worktree', 'add', '-q', wt, '-b', 'wtb'], { encoding: 'utf8' })
  assert.equal(w.status, 0, w.stderr)
  const r = prrd(['init'], { cwd: wt })
  assert.equal(r.status, 0, out(r))
  assert.match(fs.readFileSync(prrdPath(path.join(wt, 'design')), 'utf8'), /^project-id: mainproj$/m)
  assert.match(r.stdout, /^project-id\s+mainproj$/m)
})

// TRDD-RY9I7EKB inc 1: `init --upgrade` adds the `highest-rule-number` record to an existing PRRD that lacks it.
// The fixture is an older PRRD: frontmatter without the line, three rules (S1.1, G4.1, S7.1) in two tiers.
const OLD_FRONT = '---\nprrd-version: 0.1\nupdated: 2026-11-01T10:00:00+0100\nproject: "proj"\nproject-id: proj\ncanonical-source: "design/requirements/PRRD.md"\nmirrors: []\n'
const OLD_BODY = `---\n\n# Project Requirements & Rules\n\n${GOLDEN_H}\n\n- **G4.1** — golden rule\n\n---\n\n${SILVER_H}\n\n- **S1.1** — first silver\n\n- **S7.1** — seventh silver\n\n---\n`
function oldPrrd(front = OLD_FRONT, body = OLD_BODY) {
  assert.equal(prrd(['init']).status, 0)
  const file = prrdPath(path.join(PROJ, 'design'))
  fs.writeFileSync(file, front + body)
  return file
}

// TRDD-4ITW1FQL: the upgrade write stamps the file-level lines like every PRRD write. OLD_BODY declares G4.1, so prrd-version 0.1 becomes 1.0,
// and updated: takes the time of the write; unbumpOld checks that it moved and puts the fixture value back, so every other byte is compared.
const OLD_FRONT_V1 = OLD_FRONT.replace('prrd-version: 0.1', 'prrd-version: 1.0')
function unbumpOld(text) {
  const u = /^updated: ([^\r\n]*)/m.exec(text)
  assert.ok(u && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}$/.test(u[1]) && u[1] !== '2026-11-01T10:00:00+0100', `updated: was not stamped: ${u && u[1]}`)
  return text.replace(/^updated: [^\r\n]*/m, 'updated: 2026-11-01T10:00:00+0100')
}
test('init --upgrade inserts highest-rule-number: 7 as the last frontmatter line of a PRRD declaring S1.1, G4.1 and S7.1', () => {
  const file = oldPrrd()
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  assert.equal(unbumpOld(fs.readFileSync(file, 'utf8')), `${OLD_FRONT_V1}highest-rule-number: 7\n${OLD_BODY}`)
  const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
  assert.equal(l.status, 0, out(l))
})

test('a second init --upgrade exits 0, reports kept and leaves the PRRD byte-identical', () => {
  const file = oldPrrd()
  assert.equal(prrd(['init', '--upgrade']).status, 0)
  const once = fs.readFileSync(file, 'utf8')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /kept\s+\S+PRRD\.md/)
  // WHY: init's own step line also says `kept`, so the regex above proves nothing about the upgrade outcome; the upgrade prints `upgraded` only when it wrote.
  assert.doesNotMatch(r.stdout, /upgraded/, out(r))
  assert.equal(fs.readFileSync(file, 'utf8'), once)
})

test('init --upgrade on a PRRD with NO frontmatter inserts `---`, prrd-version, updated:, the record and `---` at the top, keeps the rest byte-exact, lint clean', () => {
  // WHY (coordinator ruling after increment 1): `edit` refuses a rule removal without the record and points at init --upgrade, so upgrade
  // must work on a PRRD that has no frontmatter, or that PRRD could never delete a rule.
  const body = `# Project Requirements & Rules\n\n${SILVER_H}\n\n- **S1.1** — first silver\n`
  const file = oldPrrd('', body)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  // TRDD-4ITW1FQL: a silver-only body, so the seeded 0.1 becomes 0.2.
  const text = fs.readFileSync(file, 'utf8')
  assert.match(text, /^---\nprrd-version: 0\.2\nupdated: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}\nhighest-rule-number: 1\n---\n/)
  assert.ok(text.endsWith(`\nhighest-rule-number: 1\n---\n${body}`), text)
  const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
  assert.equal(l.status, 0, out(l))
})

test('--upgrade on a verb other than init is refused with exit 2 naming --upgrade', () => {
  const r = prrd(['list', '--upgrade'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /--upgrade applies only to `init`/)
})

test('init --upgrade on a CRLF PRRD inserts highest-rule-number with a CRLF ending and keeps every other byte', () => {
  const crlf = (s) => s.replace(/\n/g, '\r\n')
  const file = oldPrrd(crlf(OLD_FRONT), crlf(OLD_BODY))
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  assert.equal(unbumpOld(fs.readFileSync(file, 'utf8')), `${crlf(OLD_FRONT_V1)}highest-rule-number: 7\r\n${crlf(OLD_BODY)}`)
  const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
  assert.equal(l.status, 0, out(l))
})

// TRDD-M2PKDYCN: the ending of an inserted line is ONE rule in insertLines (the majority ending of the document's terminated lines).
// upgradePrrd used to copy the closing fence's ending; under the majority rule a mixed file keeps that outcome when its body is CRLF: an
// LF line 1 over a CRLF body still gets a CRLF record line. Existing mixed lines are not repaired.
test('init --upgrade on a mixed-ending PRRD (LF frontmatter, CRLF body and closing fence) inserts the record CRLF, the majority ending, and keeps every other byte', () => {
  const crlfBody = OLD_BODY.replace(/\n/g, '\r\n')
  assert.ok(!OLD_FRONT.includes('\r') && crlfBody.split('\r\n').length > OLD_FRONT.split('\n').length, 'the fixture must really be mixed: LF frontmatter lines, a CRLF majority body')
  const file = oldPrrd(OLD_FRONT, crlfBody)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.equal(unbumpOld(fs.readFileSync(file, 'utf8')), `${OLD_FRONT_V1}highest-rule-number: 7\r\n${crlfBody}`)
})

test('a second init --upgrade on a CRLF PRRD reports kept, not upgraded, and leaves it byte-identical', () => {
  const crlf = (s) => s.replace(/\n/g, '\r\n')
  const file = oldPrrd(crlf(OLD_FRONT), crlf(OLD_BODY))
  assert.equal(prrd(['init', '--upgrade']).status, 0)
  const once = fs.readFileSync(file, 'utf8')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.doesNotMatch(r.stdout, /upgraded/, out(r))
  assert.equal(fs.readFileSync(file, 'utf8'), once)
})

test('init --upgrade on a one-line `---` file exits 2 (no closing fence) and leaves it byte-identical', () => {
  const file = oldPrrd('---\n', '')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 2, out(r))
  assert.match(r.stderr, /no YAML frontmatter/)
  assert.equal(fs.readFileSync(file, 'utf8'), '---\n')
})

test('init --upgrade on a PRRD whose highest-rule-number reads abc exits 2, names the line and leaves it byte-identical', () => {
  // WHY: the broken line used to be reported as `kept` (success). A value upgrade cannot read is a broken file; the project rule is fail fast.
  const file = oldPrrd(`${OLD_FRONT}highest-rule-number: abc\n`)
  const before = fs.readFileSync(file, 'utf8')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 2, out(r))
  // The record is the line right after OLD_FRONT, so its number is the count of OLD_FRONT lines plus one.
  assert.match(r.stderr, new RegExp(`line ${OLD_FRONT.split("\n").length} of the PRRD reads "highest-rule-number: abc"`), out(r))
  assert.doesNotMatch(r.stdout, /upgraded/, out(r))
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

// TRDD-8ATC3ZGW: a record below the highest declared number is raised by init --upgrade; a record at or above it is kept.
test('init --upgrade raises a record of 3 to 7, the highest declared number, and changes no rule line', () => {
  const file = oldPrrd(`${OLD_FRONT}highest-rule-number: 3\n`)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  assert.equal(unbumpOld(fs.readFileSync(file, 'utf8')), `${OLD_FRONT_V1}highest-rule-number: 7\n${OLD_BODY}`)
  const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
  assert.equal(l.status, 0, out(l))
})

test('init --upgrade on a record equal to the highest declared number (7) reports kept and leaves the PRRD byte-identical', () => {
  const file = oldPrrd(`${OLD_FRONT}highest-rule-number: 7\n`)
  const before = fs.readFileSync(file, 'utf8')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /kept\s+\S+PRRD\.md/)
  assert.doesNotMatch(r.stdout, /upgraded/, out(r))
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('init --upgrade on a record of 9, above the highest declared number (7), reports kept and leaves the PRRD byte-identical', () => {
  const file = oldPrrd(`${OLD_FRONT}highest-rule-number: 9\n`)
  const before = fs.readFileSync(file, 'utf8')
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /kept\s+\S+PRRD\.md/)
  assert.doesNotMatch(r.stdout, /upgraded/, out(r))
  assert.equal(fs.readFileSync(file, 'utf8'), before)
})

test('init --upgrade counts a fenced declaration in the body: a record of 3 is raised to 9, the fenced S9.1', () => {
  const file = oldPrrd(`${OLD_FRONT}highest-rule-number: 3\n`, `${OLD_BODY}\`\`\`\n- **S9.1** — fenced example\n\`\`\`\n`)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  assert.equal(unbumpOld(fs.readFileSync(file, 'utf8')), `${OLD_FRONT_V1}highest-rule-number: 9\n${OLD_BODY}\`\`\`\n- **S9.1** — fenced example\n\`\`\`\n`)
})

test('init --upgrade on a CRLF PRRD raises a record of 3 to 7 and every line of the file still ends with CRLF', () => {
  const crlf = (s) => s.replace(/\n/g, '\r\n')
  const file = oldPrrd(crlf(`${OLD_FRONT}highest-rule-number: 3\n`), crlf(OLD_BODY))
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  const text = fs.readFileSync(file, 'utf8')
  assert.doesNotMatch(text, /[^\r]\n/, 'a line ends without CR')
  assert.equal(unbumpOld(text), `${crlf(OLD_FRONT_V1)}highest-rule-number: 7\r\n${crlf(OLD_BODY)}`)
})

test('init --upgrade with prrd-version missing and a record of 3 adds prrd-version and updated and raises the record to 7 in one write', () => {
  const file = oldPrrd('---\nproject: "proj"\nhighest-rule-number: 3\n', OLD_BODY)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
  assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`^---\\nprrd-version: 1\\.0\\nupdated: ${ISO_RE_SRC}\\nproject: "proj"\\nhighest-rule-number: 7\\n${esc(OLD_BODY)}$`))
  const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
  assert.equal(l.status, 0, out(l))
})

// TRDD-4ITW1FQL: `init --upgrade` adds each missing file-level line, prrd-version right after the opening fence and updated right after
// prrd-version, the version taking the value the scheme gives a 0.1 PRRD for that write (1.0 when a golden rule is declared, else 0.2).
// Every other write refuses a PRRD without them and names this verb.
const ISO_RE_SRC = '\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}[+-]\\d{4}'
const SILVER_BODY = `---\n\n# Project Requirements & Rules\n\n${SILVER_H}\n\n- **S1.1** — first silver\n`
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
test('init --upgrade adds a missing prrd-version after the opening fence and updated after it: 1.0 with a golden rule, 0.2 without', () => {
  for (const [body, version] of [[OLD_BODY, '1.0'], [SILVER_BODY, '0.2']]) {
    const file = oldPrrd('---\nproject: "proj"\nhighest-rule-number: 7\n', body)
    const r = prrd(['init', '--upgrade'])
    assert.equal(r.status, 0, out(r))
    assert.match(r.stdout, /upgraded\s+\S+PRRD\.md/)
    assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`^---\\nprrd-version: ${esc(version)}\\nupdated: ${ISO_RE_SRC}\\nproject: "proj"\\nhighest-rule-number: 7\\n${esc(body)}$`))
    const l = prrd(['--design-dir', path.join(PROJ, 'design'), 'lint'])
    assert.equal(l.status, 0, out(l))
  }
})

test('init --upgrade adds a missing updated right after an existing prrd-version and raises that version in the same write', () => {
  const file = oldPrrd('---\nprrd-version: 0.3\nproject: "proj"\nhighest-rule-number: 7\n', SILVER_BODY)
  const r = prrd(['init', '--upgrade'])
  assert.equal(r.status, 0, out(r))
  assert.match(fs.readFileSync(file, 'utf8'), new RegExp(`^---\\nprrd-version: 0\\.4\\nupdated: ${ISO_RE_SRC}\\nproject: "proj"\\nhighest-rule-number: 7\\n${esc(SILVER_BODY)}$`))
})

// WHY a direct test: insertLines accepts ONE trailing \r (CRLF documents, TRDD-RY9I7EKB) and must still refuse an interior \r or any \n.
// The CLI cannot reach this guard with such text (add refuses a multi-line rule first), so the function is bundled and called directly.
test('insertLines accepts one trailing \\r on an inserted line and still refuses an interior \\r or a \\n, leaving the file unchanged', async () => {
  const { buildSync } = await import('esbuild')
  const bundle = path.join(T, 'edit-entry.mjs')
  const entry = path.join(T, 'edit-entry.ts')
  fs.writeFileSync(entry, `export { insertLines } from ${JSON.stringify(path.join(ROOT, 'src', 'lib', 'pillar', 'edit.ts'))}\n`)
  buildSync({
    entryPoints: [entry], outfile: bundle, tsconfig: path.join(ROOT, 'tsconfig.json'),
    bundle: true, format: 'esm', platform: 'node', target: 'node22', external: ['better-sqlite3'], logLevel: 'silent',
    banner: { js: "import{createRequire as __cr}from'module';const require=__cr(import.meta.url);" },
  })
  const { insertLines } = await import(pathToFileURL(bundle).href)
  const file = path.join(T, 'doc.md')
  fs.writeFileSync(file, 'a\r\nb\r\n')
  await insertLines(file, () => ({ index: 1, lines: ['x\r'] }))
  assert.equal(fs.readFileSync(file, 'utf8'), 'a\r\nx\r\nb\r\n')
  const before = fs.readFileSync(file, 'utf8')
  for (const bad of ['x\ry', 'x\ny', 'x\r\n', 'x\r\r']) {
    await assert.rejects(insertLines(file, () => ({ index: 1, lines: [bad] })), /may not contain a line break/, JSON.stringify(bad))
    assert.equal(fs.readFileSync(file, 'utf8'), before)
  }
})
