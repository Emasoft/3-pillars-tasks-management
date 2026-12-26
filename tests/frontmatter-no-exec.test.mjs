// TRDD-COME41V8: card, PRRD and spec frontmatter must never EXECUTE code. gray-matter's default engines eval a
// frontmatter whose opening fence names a language (---js, --- js, ---javascript, BOM + ---js; ---coffee resolves
// to the same engine table), so a hostile card ran code inside board/show/lint/next and prrdgrep/specgrep. Every fixture
// payload writes a marker to stdout AND stderr when evaluated; the marker never appears literally in a file (it is
// built by join at eval time), so seeing it in any output proves execution. The bad file must be NAMED, never dropped.
// Runs the BUILT CLIs (bin/lib/*.mjs) under a fake HOME, with the SQLite index (default) and with --no-index.
import { test, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..')
const BIN = { trddgrep: path.join(ROOT, 'bin', 'lib', 'trddgrep.mjs'), prrdgrep: path.join(ROOT, 'bin', 'lib', 'prrdgrep.mjs'), specgrep: path.join(ROOT, 'bin', 'lib', 'specgrep.mjs'), kanbangrep: path.join(ROOT, 'bin', 'lib', 'kanbangrep.mjs') }
const picked = spawnSync('bash', ['-c', `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: 'utf8' })
const NODE = picked.stdout.trim()
const MARK = ['NOEXEC', 'PROBE', 'FIRED'].join('_')
// The payload as JS source: the marker is assembled by join, so the literal MARK string is never in the file.
const SAY = "process.stdout.write(['NOEXEC','PROBE','FIRED'].join('_')+'\\n'), process.stderr.write(['NOEXEC','PROBE','FIRED'].join('_')+'\\n')"
// [label, opening fence line, the language the refusal must name]
// ctrl-js (TRDD-7UVVT1Q8): a control character after the language is stripped from the language the refusal echoes;
// rlo-js (R4): so is a FORMAT character, here U+202E RIGHT-TO-LEFT OVERRIDE, which would reorder the text a human reads.
const FENCES = [['js', '---js', 'js'], ['space-js', '--- js', 'js'], ['javascript', '---javascript', 'javascript'], ['coffee', '---coffee', 'coffee'], ['bom-js', '\uFEFF---js', 'js'], ['ctrl-js', '---js\x07', 'js'], ['rlo-js', '---js\u202E', 'js']]
const ZONES = [['tasks', 'T'], ['proposals', 'P'], ['archived', 'A']]
let T, DD, BAD

function card(fence, id) {
  const data = `{ "trdd-id": "${id}", "title": "probe", "column": "todo", "task-type": "security" }`
  return [fence, `${SAY}, ${data}`, '---', '', `# TRDD-${id} probe`, '', '- [ ] one', ''].join('\n')
}
function good(id) {
  return ['---', `trdd-id: ${id}`, 'title: good probe', 'column: todo', 'created: 2026-11-04T10:00:00+0100', 'updated: 2026-11-04T10:00:00+0100', 'current-owner: main', 'task-type: feature', '---', '', `# TRDD-${id} good`, ''].join('\n')
}
function run(tool, args) {
  const r = spawnSync(NODE, [BIN[tool], '--design-dir', DD, ...args], { encoding: 'utf8', env: { ...process.env, HOME: T, NO_COLOR: '1', NODE_PATH: path.join(ROOT, 'node_modules') } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => (s ?? '').replace(/\x1b\[[0-9;]*m/g, '')
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
function assertNoExec(r, what) {
  assert.ok(!r.stdout.includes(MARK) && !r.stderr.includes(MARK), `${what}: frontmatter code EXECUTED\n${r.stdout}${r.stderr}`)
  assert.equal(r.error, undefined, `${what}: spawn failed: ${r.error}`)
}

beforeEach(() => {
  assert.ok(NODE, 'no Node 22-26 found: the built CLIs cannot run, this test must not be skipped')
  T = fs.mkdtempSync(path.join(os.tmpdir(), 'frontmatter-no-exec-'))
  DD = path.join(T, 'proj', 'design')
  BAD = []
  for (const [zone, z] of ZONES) {
    fs.mkdirSync(path.join(DD, zone), { recursive: true })
    FENCES.forEach(([, fence, lang], i) => {
      const id = `NOEX${z}00${i + 1}`
      const file = path.join(DD, zone, `TRDD-20261104_100000+0100-${id}-probe.md`)
      fs.writeFileSync(file, card(fence, id))
      BAD.push({ id, file, lang })
    })
  }
  fs.writeFileSync(path.join(DD, 'tasks', 'TRDD-20261104_100000+0100-GOODT001-good.md'), good('GOODT001'))
  fs.mkdirSync(path.join(DD, 'requirements'), { recursive: true })
  fs.writeFileSync(path.join(DD, 'requirements', 'PRRD.md'), `---js\n${SAY}, { "prrd-version": "0.1", "project": "probe" }\n---\n\n# Project Requirements & Rules\n\n## 🥇 GOLDEN — set by the USER (immutable to any agent)\n\n- **G1.1** — golden one\n`)
  fs.mkdirSync(path.join(DD, 'specs'), { recursive: true })
  fs.writeFileSync(path.join(DD, 'specs', 's.md'), `---js\n${SAY}, { "spec": "probe" }\n---\n\n# Spec\n\n\`AB-CD-01\` **one** — first clause\n`)
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

for (const [mode, extra] of [['with the index', []], ['--no-index', ['--no-index']]]) {
  test(`trddgrep board, next, --porcelain, lint never execute frontmatter (${mode})`, () => {
    for (const args of [[`board`], [`next`], [`--porcelain`], [`lint`]]) assertNoExec(run(`trddgrep`, [...args, ...extra]), args.join(` `))
    // Never silently dropped, never printed as a row (TRDD-7UVVT1Q8 S12): the board (design/tasks only, as it always was)
    // and the bare --porcelain (every zone) OMIT each refused card from stdout, name it on stderr with its file, and exit
    // 3 (partial answer). Before S12 both printed the refused card as column "(none)" with an empty title and exited 0.
    for (const [args, inScope] of [[[`board`], BAD.filter((x) => x.file.includes(`${path.sep}tasks${path.sep}`))], [[`--porcelain`], BAD]]) {
      const r = run(`trddgrep`, [...args, ...extra])
      assert.equal(r.status, 3, `${args.join(` `)}: a partial answer must exit 3\n${r.stdout}${r.stderr}`)
      for (const b of BAD) assert.ok(!r.stdout.includes(b.id), `${args.join(` `)} printed ${b.id}\n${r.stdout}`)
      for (const b of inScope) {
        assert.ok(r.stderr.includes(path.basename(b.file)) && r.stderr.includes(`frontmatter fence names a language (${b.lang})`), `${args.join(` `)} does not name ${b.file}\n${r.stderr}`)
      }
    }
  })

  // `lint` groups findings and prints only the first message of a rule (6 paths, then "… and N more"), so the
  // per-file check reads `validate`, which prints every finding as SEV, CODE, id, path, message on one line.
  test(`trddgrep lint reports the refusal; validate names every language-fenced card and its language (${mode})`, () => {
    const l = run(`trddgrep`, [`lint`, ...extra])
    assertNoExec(l, `lint`)
    assert.ok(l.stdout.includes(`frontmatter fence names a language (`), l.stdout + l.stderr)
    const r = run(`trddgrep`, [`validate`, ...extra])
    assertNoExec(r, `validate`)
    const lines = r.stdout.split(`\n`)
    for (const b of BAD) {
      const hit = lines.find((x) => x.includes(path.basename(b.file)))
      assert.ok(hit, `validate does not name ${b.file}\n${r.stdout}${r.stderr}`)
      assert.ok(hit.includes(`frontmatter fence names a language (${b.lang})`), `validate does not name language ${b.lang} for ${b.file}\n${hit}`)
    }
  })

  test(`trddgrep show <id> and show <id> --json never execute and name the bad file (${mode})`, () => {
    for (const b of BAD) {
      for (const args of [['show', b.id], ['show', b.id, '--json']]) {
        const r = run('trddgrep', [...args, ...extra])
        assertNoExec(r, args.join(' '))
        assert.ok((r.stdout + r.stderr).includes(path.basename(b.file)), `${args.join(' ')} does not name ${b.file}\n${r.stdout}${r.stderr}`)
      }
    }
  })
}

test('kanbangrep never executes frontmatter and names every such card with its language', () => {
  for (const format of ['text', 'json']) {
    const r = run('kanbangrep', ['--format', format])
    assertNoExec(r, format)
    assert.equal(r.status, 3, r.stderr)
    for (const b of BAD) assert.ok(r.stdout.includes(b.id) && r.stderr.includes(path.basename(b.file)) && r.stdout.includes(`names a language (${b.lang})`), `${format}: ${b.file}`)
  }
})

test('prrdgrep and prrdgrep lint never execute a ---js PRRD and name it', () => {
  for (const args of [[], ['lint']]) {
    const r = run('prrdgrep', args)
    assertNoExec(r, `prrdgrep ${args.join(' ')}`)
  }
  const r = run('prrdgrep', ['lint'])
  assert.ok((r.stdout + r.stderr).includes('PRRD.md') && (r.stdout + r.stderr).includes('frontmatter fence names a language (js)'), r.stdout + r.stderr)
})

test('specgrep never executes a ---js spec', () => {
  for (const args of [[], ['lint']]) assertNoExec(run('specgrep', args), `specgrep ${args.join(' ')}`)
  const r = run('specgrep', ['lint'])
  assert.ok((r.stdout + r.stderr).includes('s.md') && (r.stdout + r.stderr).includes('frontmatter fence names a language (js)'), r.stdout + r.stderr)
})

// TRDD-7UVVT1Q8: the write path refuses non-YAML frontmatter fences too. `set <id> title x` on such a card must exit
// non-zero, evaluate nothing and leave the file byte-identical.
for (const [mode, extra] of [["with the index", []], ["--no-index", ["--no-index"]]]) {
  test(`trddgrep set <id> title x refuses a non-YAML frontmatter fence and writes nothing (${mode})`, () => {
    for (const b of BAD) {
      const before = fs.readFileSync(b.file)
      const r = run("trddgrep", ["set", b.id, "title", "x", ...extra])
      assertNoExec(r, `set ${b.id}`)
      assert.notEqual(r.status, 0, `set ${b.id} exited 0\n${r.stdout}${r.stderr}`)
      assert.ok(fs.readFileSync(b.file).equals(before), `set ${b.id} changed ${b.file}`)
    }
  })
}

test("prrdgrep show <id> on a PRRD with a non-YAML frontmatter fence runs nothing and names the file", () => {
  const prrd = path.join(DD, "requirements", "PRRD.md")
  const before = fs.readFileSync(prrd)
  for (const id of ["G1.1"]) {
    const r = run("prrdgrep", ["show", id])
    assertNoExec(r, `prrdgrep show ${id}`)
    // prrdgrep show now REFUSES the fenced file (TRDD-7UVVT1Q8 R5, exit 2, pinned in the test below); nothing runs either way.
    assert.ok((r.stdout + r.stderr).includes("PRRD.md"), `prrdgrep show ${id} does not name PRRD.md\n${r.stdout}${r.stderr}`)
  }
  assert.ok(fs.readFileSync(prrd).equals(before), "prrdgrep show changed PRRD.md")
})

// TRDD-7UVVT1Q8 R5 + A4: prrdgrep and specgrep REFUSE a language-fenced file on every verb that reads it — the bare
// listing, a <pattern> search, show, and edit (lint/validate report it above). Refused means: non-zero exit, the refusal
// on stderr naming the file, NOTHING on stdout (no record cut from the raw text is shown), the file byte-identical.
for (const [tool, file, id, pattern, expect] of [
  ['prrdgrep', ['requirements', 'PRRD.md'], 'G1.1', 'golden', '- **G1.1** — golden one'],
  ['specgrep', ['specs', 's.md'], 'AB-CD-01', 'clause', '`AB-CD-01` **one** — first clause'],
]) {
  test(`${tool} refuses a language-fenced file on list, search, show and edit: non-zero, stderr names it, empty stdout, bytes unchanged`, () => {
    const target = path.join(DD, ...file)
    const before = fs.readFileSync(target)
    for (const args of [[], [pattern], ['show', id], ['show', id, '--porcelain'], ['edit', id, '--expect', expect, '--replace', 'x']]) {
      const what = `${tool} ${args.join(' ')}`
      const r = run(tool, args)
      assertNoExec(r, what)
      assert.notEqual(r.status, 0, `${what} exited 0\n${r.stdout}${r.stderr}`)
      assert.ok(r.stderr.includes(file[file.length - 1]) && r.stderr.includes('frontmatter fence names a language (js)'), `${what}: stderr does not name the file\n${r.stderr}`)
      assert.equal(r.stdout, '', `${what} printed to stdout`)
      assert.ok(fs.readFileSync(target).equals(before), `${what} changed ${target}`)
    }
  })
}
