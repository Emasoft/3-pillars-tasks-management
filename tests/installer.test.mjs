// TRDD-GPKCJ7PG: the SessionStart rule installer (scripts/install-rules.mjs, launched by scripts/install-rules.sh), against
// the contract of migration plan section 4. WHY each test: a wrong write here overwrites a USER edit in ~/.claude/rules
// or starts a rewrite war with the 3.8.x janitor, so every decision branch is pinned. Every test runs in temp HOME,
// DATA and plugin-root dirs (never the real home), and every child process has a timeout so a hang cannot stall the suite.
// THREEP_INSTALLER / THREEP_LAUNCHER may point at other copies (used to see each assertion fail on a neutered copy).
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import crypto from "node:crypto"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const INSTALLER = process.env.THREEP_INSTALLER || path.join(REPO, "scripts", "install-rules.mjs")
const LAUNCHER = process.env.THREEP_LAUNCHER || path.join(REPO, "scripts", "install-rules.sh")
const RULES = ["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"]
const REFS = ["prrd-design-rules-full.md", "trdd-design-tasks-full.md", "universal-kanban-3p300-columns.md"]
const MARK = "<!-- 3-pillars-tasks-management:installed-rule version="
const JANITOR_MARKER = ["ai-maestro-janitor", "installed-rule"].join(":")
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex")
const after1 = (b) => b.subarray(b.indexOf(0x0a) + 1)

function tmp(label) { return fs.mkdtempSync(path.join(os.tmpdir(), `3p-inst-${label}-`)) }

// A plugin root holding the shipped rules, references, known-bodies table and plugin.json (version overridable).
function mkRoot({ version = "0.1.0", known = null, extraRules = {} } = {}) {
  const root = tmp("root")
  fs.mkdirSync(path.join(root, "rules", "references"), { recursive: true })
  fs.mkdirSync(path.join(root, ".claude-plugin"), { recursive: true })
  for (const f of RULES) fs.copyFileSync(path.join(REPO, "rules", f), path.join(root, "rules", f))
  for (const f of REFS) fs.copyFileSync(path.join(REPO, "rules", "references", f), path.join(root, "rules", "references", f))
  const table = known || JSON.parse(fs.readFileSync(path.join(REPO, "rules", "known-janitor-bodies.json"), "utf8"))
  fs.writeFileSync(path.join(root, "rules", "known-janitor-bodies.json"), JSON.stringify(table))
  for (const [f, t] of Object.entries(extraRules)) fs.writeFileSync(path.join(root, "rules", f), t)
  fs.writeFileSync(path.join(root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "3-pillars-tasks-management", version }))
  return root
}

function setJanitor(home, entries) {
  fs.mkdirSync(path.join(home, ".claude", "plugins"), { recursive: true })
  fs.writeFileSync(path.join(home, ".claude", "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins: entries }))
}

function run({ root, home, data, extra = {} }) {
  const env = { PATH: process.env.PATH, HOME: home, CLAUDE_PLUGIN_ROOT: root, ...extra }
  if (data !== undefined) env.CLAUDE_PLUGIN_DATA = data
  const r = spawnSync(process.execPath, [INSTALLER], { env, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, `installer exit ${r.status}: ${r.stderr}`)
  const lines = r.stdout.trim().split("\n")
  assert.equal(lines.length, 1, `expected one JSON line, got: ${r.stdout}`)
  const o = JSON.parse(lines[0])
  assert.equal(o.hookSpecificOutput.hookEventName, "SessionStart")
  return o
}

// Every file under the dirs, with bytes and inode+mtime: a rename or a rewrite changes them.
function snapshot(...dirs) {
  const out = {}
  const walk = (d) => {
    let es = []
    try { es = fs.readdirSync(d, { withFileTypes: true }) } catch { return }
    for (const e of es) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else { const s = fs.statSync(p, { bigint: true }); out[p] = `${sha(fs.readFileSync(p))}:${s.ino}:${s.mtimeNs}` }
    }
  }
  dirs.forEach(walk)
  return out
}

const rulesDir = (home) => path.join(home, ".claude", "rules")
const baks = (dir) => fs.readdirSync(dir).filter((f) => f.includes(".bak"))
function setup(opts) { const root = mkRoot(opts); const home = tmp("home"); const data = path.join(home, ".claude", "plugins", "data", "3p-test"); return { root, home, data } }

test("fresh install: references and rules land with the marker at byte 0, no BOM, a matching body hash, no {{ and no janitor marker", () => {
  const s = setup()
  const o = run(s)
  assert.ok(o.systemMessage && o.systemMessage.includes("installed or updated"), "a first install is reported to the USER")
  const files = [...REFS.map((f) => path.join(s.data, "rules-reference", f)), ...RULES.map((f) => path.join(rulesDir(s.home), f))]
  for (const f of files) {
    const b = fs.readFileSync(f)
    assert.ok(!(b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf), `${f} starts with a BOM`)
    assert.equal(b.subarray(0, MARK.length).toString("utf8"), MARK, `${f} does not start with the marker at byte 0`)
    const first = b.subarray(0, b.indexOf(0x0a)).toString("utf8")
    assert.match(first, /^<!-- 3-pillars-tasks-management:installed-rule version=0\.1\.0 sha256=([0-9a-f]{64}) -->$/)
    assert.equal(first.match(/sha256=([0-9a-f]{64})/)[1], sha(after1(b)), `${f}: marker hash is not the hash of the bytes after line 1`)
    const t = b.toString("utf8")
    assert.ok(!t.includes("{{"), `${f} holds an unsubstituted {{`)
    assert.ok(!t.includes(JANITOR_MARKER), `${f} holds the janitor marker`)
  }
  // DATA under HOME is written in the ~/ form.
  const rule = fs.readFileSync(path.join(rulesDir(s.home), "trdd-design-tasks.md"), "utf8")
  assert.ok(rule.includes("`~/.claude/plugins/data/3p-test/rules-reference/trdd-design-tasks-full.md`"), "pointer not in the ~/ form")
})

test("DATA outside HOME is written as an absolute path", () => {
  const s = setup()
  const data = fs.realpathSync(tmp("outside"))
  run({ ...s, data })
  const rule = fs.readFileSync(path.join(rulesDir(s.home), "universal-kanban.md"), "utf8")
  assert.ok(rule.includes(`${data}/rules-reference/universal-kanban-3p300-columns.md`), "absolute DATA path not written")
  assert.ok(!/~\/[^\s`]*\/rules-reference\//.test(rule), "a ~/ form written for a DATA dir outside HOME")
})

test("second run with nothing changed writes nothing and shows the USER nothing", () => {
  const s = setup()
  run(s)
  const before = snapshot(s.home)
  const o = run(s)
  assert.deepEqual(snapshot(s.home), before)
  assert.equal(o.systemMessage, undefined)
})

test("CLAUDE_PLUGIN_DATA unset or empty: nothing is written and the USER is told", () => {
  for (const data of [undefined, "", "   "]) {
    const s = setup()
    const o = run({ ...s, data })
    assert.ok(!fs.existsSync(path.join(s.home, ".claude")), "something was written without a DATA dir")
    assert.ok(o.systemMessage && o.systemMessage.includes("CLAUDE_PLUGIN_DATA is not set"))
  }
})

test("ai-maestro harness agent sessions are skipped with the janitor signal; a false flag is not a harness", () => {
  for (const extra of [{ AIMAESTRO_AGENT: "1" }, { THIS_IS_AIMAESTRO: "true" }, { AMP_AGENT_ID: "x1" }, { AID_AUTH: "tok" }]) {
    const s = setup()
    const o = run({ ...s, extra })
    assert.ok(!fs.existsSync(s.data) && !fs.existsSync(rulesDir(s.home)), `wrote under ${JSON.stringify(extra)}`)
    assert.equal(o.systemMessage, undefined)
    assert.match(o.hookSpecificOutput.additionalContext, /harness/)
  }
  const s = setup()
  run({ ...s, extra: { AIMAESTRO_AGENT: "0" } })
  assert.ok(fs.existsSync(path.join(rulesDir(s.home), "universal-kanban.md")), "AIMAESTRO_AGENT=0 must install")
})

test("janitor gate: user-scope janitor < 3.9.0 (numeric) defers the three rules, >= 3.9.0 or absent writes them", () => {
  const J = (scope, version) => ({ scope, version, installPath: `/x/${version}` })
  const cases = [
    [{ "ai-maestro-janitor@ai-maestro-plugins": [J("user", "3.8.13")] }, false],
    [{ "ai-maestro-janitor@other-market": [J("user", "3.10.0")] }, true],
    [{ "ai-maestro-janitor@ai-maestro-plugins": [J("user", "3.10.0"), J("user", "3.8.13")] }, false],
    [{ "ai-maestro-janitor@ai-maestro-plugins": [J("user", "3.9.0"), J("local", "3.2.0"), J("project", "3.8.13")] }, true],
    [{ "ai-maestro-janitor@ai-maestro-plugins": [J("local", "3.8.13")] }, true],
    [{ "other-plugin@x": [J("user", "1.0.0")] }, true],
    [null, true],
  ]
  for (const [entries, open] of cases) {
    const s = setup()
    if (entries) setJanitor(s.home, entries)
    const o = run(s)
    for (const f of REFS) assert.ok(fs.existsSync(path.join(s.data, "rules-reference", f)), "references are installed regardless of the gate")
    for (const f of RULES) assert.equal(fs.existsSync(path.join(rulesDir(s.home), f)), open, `${f} gate ${open} for ${JSON.stringify(entries)}`)
    if (!open) {
      assert.match(o.hookSpecificOutput.additionalContext, /not installed: .*< 3\.9\.0/)
      assert.ok(!(o.systemMessage || "").includes("3.9.0"), "the deferral note must not reach the USER every session")
    }
  }
  const s = setup()
  fs.mkdirSync(path.join(s.home, ".claude", "plugins"), { recursive: true })
  fs.writeFileSync(path.join(s.home, ".claude", "plugins", "installed_plugins.json"), "{ not json")
  run(s)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(rulesDir(s.home), f)), "an unreadable installed_plugins.json must close the gate")
})

test("a janitor-stamped copy with a known BODY is retaken without a backup; an unstamped known body too", () => {
  const body = Buffer.from("# shipped janitor text\n\nsome rule\n")
  const root = mkRoot({ known: { "trdd-design-tasks.md": [sha(body)], "universal-kanban.md": [sha(body)] } })
  const home = tmp("home")
  const data = path.join(home, "data")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  fs.writeFileSync(path.join(rulesDir(home), "trdd-design-tasks.md"), Buffer.concat([Buffer.from("<!-- ai-maestro-janitor:rule-stamp version=3.5.0 -->\n"), body]))
  fs.writeFileSync(path.join(rulesDir(home), "universal-kanban.md"), body)
  const o = run({ root, home, data })
  for (const f of ["trdd-design-tasks.md", "universal-kanban.md"]) assert.ok(fs.readFileSync(path.join(rulesDir(home), f), "utf8").startsWith(MARK), `${f} not retaken`)
  assert.deepEqual(baks(rulesDir(home)), [], "a known janitor body must not be backed up")
  assert.ok(!(o.systemMessage || "").includes("backed up"))
})

test("a janitor copy with an unknown body is backed up first, byte-identical, and the backup is named to the USER", () => {
  const s = setup()
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  const orig = Buffer.from("<!-- ai-maestro-janitor:rule-stamp version=3.8.13 -->\n# edited by the USER\r\nline\n")
  const f = path.join(rulesDir(s.home), "prrd-design-rules.md")
  fs.writeFileSync(f, orig)
  const o = run(s)
  const b = baks(rulesDir(s.home))
  assert.equal(b.length, 1, "exactly one backup")
  assert.match(b[0], /^prrd-design-rules\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.ok(fs.readFileSync(path.join(rulesDir(s.home), b[0])).equals(orig), "backup bytes differ from the original")
  assert.ok(fs.readFileSync(f, "utf8").startsWith(MARK))
  assert.ok(o.systemMessage.includes(b[0]) && o.hookSpecificOutput.additionalContext.includes(b[0]), "backup not named in both outputs")
})

test("a file carrying the janitor marker anywhere counts as a janitor copy and is backed up", () => {
  const s = setup()
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  const orig = Buffer.from(`# x\n<!-- ${JANITOR_MARKER} -->\n`)
  fs.writeFileSync(path.join(rulesDir(s.home), "universal-kanban.md"), orig)
  run(s)
  const b = baks(rulesDir(s.home))
  assert.equal(b.length, 1)
  assert.ok(fs.readFileSync(path.join(rulesDir(s.home), b[0])).equals(orig))
})

test("a same-named file without any marker is refused and left untouched; the USER is told once, the session every time", () => {
  const s = setup()
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  const f = path.join(rulesDir(s.home), "trdd-design-tasks.md")
  fs.writeFileSync(f, "# my own rule\n")
  const o1 = run(s)
  assert.equal(fs.readFileSync(f, "utf8"), "# my own rule\n")
  assert.deepEqual(baks(rulesDir(s.home)), [])
  assert.match(o1.systemMessage, /refused .*trdd-design-tasks\.md/)
  const o2 = run(s)
  assert.equal(o2.systemMessage, undefined, "the same refusal must not reach the USER again")
  assert.match(o2.hookSpecificOutput.additionalContext, /refused .*trdd-design-tasks\.md/)
  fs.writeFileSync(f, "# my own rule, changed\n")
  const o3 = run(s)
  assert.match(o3.systemMessage || "", /refused .*trdd-design-tasks\.md/, "a refusal for new bytes is a new reason")
})

test("own copies: edited one is backed up then rewritten, untouched older one rewritten without backup, identical backup not duplicated", () => {
  const s = setup()
  run(s)
  const f = path.join(rulesDir(s.home), "universal-kanban.md")
  const edited = Buffer.from(fs.readFileSync(f, "utf8") + "\nmy edit\n")
  fs.writeFileSync(f, edited)
  run(s)
  let b = baks(rulesDir(s.home))
  assert.equal(b.length, 1, "edited own copy not backed up")
  assert.ok(fs.readFileSync(path.join(rulesDir(s.home), b[0])).equals(edited))
  assert.ok(!fs.readFileSync(f, "utf8").includes("my edit"), "edited own copy not rewritten")
  fs.writeFileSync(f, edited) // the same edit again: its bytes are already in a backup
  run(s)
  assert.equal(baks(rulesDir(s.home)).length, 1, "an identical backup was written twice")
  // untouched copy written by an older version (hash matches its body): rewritten, no backup
  const body = Buffer.from("# old text\n")
  const g = path.join(rulesDir(s.home), "prrd-design-rules.md")
  fs.writeFileSync(g, Buffer.concat([Buffer.from(`<!-- 3-pillars-tasks-management:installed-rule version=0.0.9 sha256=${sha(body)} -->\n`), body]))
  run(s)
  assert.ok(fs.readFileSync(g, "utf8").includes("PRRD"), "older copy not rewritten")
  b = baks(rulesDir(s.home))
  assert.equal(b.length, 1, "an untouched copy must not be backed up")
  // a marker with no hash counts as edited
  fs.writeFileSync(g, "<!-- 3-pillars-tasks-management:installed-rule version=0.0.9 -->\n# x\n")
  run(s)
  assert.equal(baks(rulesDir(s.home)).filter((x) => x.startsWith("prrd-design-rules.md")).length, 1, "a hashless copy must be backed up")
})

test("the D7 user files are never written, even when shipped", () => {
  const extra = { "governance-trdd-kanban.md": "# shipped\n", "trdd-read-whole-card.md": "# shipped\n" }
  const s = setup({ extraRules: extra })
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  fs.mkdirSync(path.join(s.home, ".claude", "rules-reference"), { recursive: true })
  const mine = [path.join(rulesDir(s.home), "governance-trdd-kanban.md"), path.join(s.home, ".claude", "rules-reference", "governance-trdd-kanban-full.md")]
  for (const f of mine) fs.writeFileSync(f, "<!-- ai-maestro-janitor:rule-stamp version=3.8.13 -->\n# USER text\n")
  run(s)
  for (const f of mine) assert.equal(fs.readFileSync(f, "utf8"), "<!-- ai-maestro-janitor:rule-stamp version=3.8.13 -->\n# USER text\n")
  assert.ok(!fs.existsSync(path.join(rulesDir(s.home), "trdd-read-whole-card.md")), "trdd-read-whole-card.md written")
  assert.deepEqual(baks(rulesDir(s.home)), [])
})

test("alternating dev and marketplace installs (two DATA dirs, same version) stop writing after their first sessions", () => {
  const root = mkRoot()
  const home = tmp("home")
  const A = path.join(home, ".claude", "plugins", "data", "market")
  const B = fs.realpathSync(tmp("dev")) // outside HOME: absolute form
  run({ root, home, data: A })
  run({ root, home, data: B })
  const before = snapshot(home, B)
  for (let i = 0; i < 2; i++) { run({ root, home, data: A }); run({ root, home, data: B }) }
  assert.deepEqual(snapshot(home, B), before, "the two installs rewrote each other")
  assert.ok(fs.readFileSync(path.join(rulesDir(home), "universal-kanban.md"), "utf8").includes("~/.claude/plugins/data/market/rules-reference/"))
  for (const f of REFS) assert.ok(fs.existsSync(path.join(B, "rules-reference", f)), "B references missing")
  // the DATA dir the rules name is gone: B takes them over
  fs.rmSync(A, { recursive: true, force: true })
  run({ root, home, data: B })
  assert.ok(fs.readFileSync(path.join(rulesDir(home), "universal-kanban.md"), "utf8").includes(`${B}/rules-reference/`), "a copy naming a vanished DATA dir was not rewritten")
})

test("a ~/ copy is recognised as naming an absolute CLAUDE_PLUGIN_DATA; a newer version is left to its own install", () => {
  const home = tmp("home")
  const dataAbs = path.join(home, "d1") // absolute, given through a non-realpath tmp path
  const root = mkRoot()
  run({ root, home, data: dataAbs })
  const f = path.join(rulesDir(home), "trdd-design-tasks.md")
  assert.ok(fs.readFileSync(f, "utf8").includes("`~/d1/rules-reference/"), "not written in the ~/ form")
  // an untouched copy of the same version naming ~/d1 but with different bytes: names OUR dir, so it is rewritten
  const body = Buffer.from("# stale text pointing at `~/d1/rules-reference/x.md`\n")
  fs.writeFileSync(f, Buffer.concat([Buffer.from(`<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=${sha(body)} -->\n`), body]))
  run({ root, home, data: dataAbs })
  assert.ok(!fs.readFileSync(f, "utf8").includes("stale text"), "a ~/ copy naming our absolute DATA dir was left alone")
  // a newer install (0.2.0, other DATA dir) takes the rules; the older one then leaves them alone
  const root2 = mkRoot({ version: "0.2.0" })
  run({ root: root2, home, data: path.join(home, "d2") })
  assert.ok(fs.readFileSync(f, "utf8").includes("version=0.2.0"))
  const before = snapshot(rulesDir(home))
  run({ root, home, data: dataAbs })
  assert.deepEqual(snapshot(rulesDir(home)), before, "an older install rewrote a newer copy")
})

test("a held lock is tried once: nothing written, the session is told, no wait", () => {
  const s = setup()
  fs.mkdirSync(path.join(s.data, ".rules-install.lock"), { recursive: true })
  const t0 = Date.now()
  const o = run(s)
  assert.ok(Date.now() - t0 < 5000, "the installer waited on the lock")
  assert.ok(!fs.existsSync(rulesDir(s.home)) && !fs.existsSync(path.join(s.data, "rules-reference")), "wrote while the lock was held")
  assert.match(o.hookSpecificOutput.additionalContext, /holds .*rules-install\.lock/)
  assert.ok(fs.existsSync(path.join(s.data, ".rules-install.lock")), "another holder lock was removed")
  const s2 = setup()
  run(s2)
  assert.ok(!fs.existsSync(path.join(s2.data, ".rules-install.lock")), "own lock not released")
})

test("a reference that fails to install stops every rule from landing, and the error reaches the USER", () => {
  const s = setup()
  fs.mkdirSync(path.join(s.data, "rules-reference", "trdd-design-tasks-full.md"), { recursive: true }) // a dir: unwritable
  const o = run(s)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(rulesDir(s.home), f)), `${f} landed while a reference failed`)
  assert.match(o.systemMessage, /error on .*trdd-design-tasks-full\.md/)
})

test("this host real installed janitor copy of trdd-design-tasks.md hits the known-bodies table (read-only copy)", (t) => {
  const real = path.join(os.homedir(), ".claude", "rules", "trdd-design-tasks.md")
  if (!fs.existsSync(real)) return t.skip("no installed copy on this host")
  const buf = fs.readFileSync(real)
  if (buf.subarray(0, MARK.length).toString("utf8") === MARK) return t.skip("the installed copy is already ours")
  const s = setup()
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  fs.writeFileSync(path.join(rulesDir(s.home), "trdd-design-tasks.md"), buf)
  run(s)
  assert.deepEqual(baks(rulesDir(s.home)), [], "the real janitor copy missed the table and was backed up")
})

test("the shipped known-bodies table carries the 3.8.x bodies, full hashes only", () => {
  const t = JSON.parse(fs.readFileSync(path.join(REPO, "rules", "known-janitor-bodies.json"), "utf8"))
  for (const [f, prefix] of [["trdd-design-tasks.md", "53e8bc8e8c1b"], ["universal-kanban.md", "c21789b248cc"], ["prrd-design-rules.md", "9d8d812c9d87"]]) {
    assert.ok(t[f].some((h) => h.startsWith(prefix)), `${f}: ${prefix} missing`)
    for (const h of t[f]) assert.match(h, /^[0-9a-f]{64}$/)
  }
})

test("launcher: an installer that prints nothing still yields the hook JSON and exit 0", () => {
  const root = tmp("empty-root") // no scripts/install-rules.mjs in it
  const r = spawnSync("bash", [LAUNCHER], { env: { PATH: process.env.PATH, HOME: tmp("home"), CLAUDE_PLUGIN_ROOT: root, CLAUDE_PLUGIN_DATA: tmp("data") }, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0)
  const o = JSON.parse(r.stdout.trim())
  assert.match(o.systemMessage, /not installed or updated/)
  assert.equal(o.hookSpecificOutput.hookEventName, "SessionStart")
})

test("hooks.json runs the launcher on SessionStart after ensure-deps, with a timeout", () => {
  const h = JSON.parse(fs.readFileSync(path.join(REPO, "hooks", "hooks.json"), "utf8")).hooks.SessionStart.flatMap((g) => g.hooks)
  const i = h.findIndex((x) => x.command.includes("install-rules.sh"))
  assert.ok(i > h.findIndex((x) => x.command.includes("ensure-deps.sh")) && i > 0)
  assert.ok(h[i].timeout >= 15 && h[i].timeout <= 30)
})
