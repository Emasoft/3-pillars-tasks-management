// TRDD-GPKCJ7PG: the SessionStart rule installer (scripts/install-rules.mjs, launched by scripts/install-rules.sh), against
// the contract of migration plan section 4. WHY each test: a wrong write here overwrites a USER edit in ~/.claude/rules
// or overwrites a same-named file that carries no 3-pillars marker, so every decision branch is pinned. Every test runs in temp HOME,
// DATA and plugin-root dirs (never the real home), and every child process has a timeout so a hang cannot stall the suite.
// THREEP_INSTALLER / THREEP_LAUNCHER may point at other copies (used to see each assertion fail on a neutered copy).
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import crypto from "node:crypto"
import { spawn, spawnSync } from "node:child_process"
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
function mkRoot({ version = "0.1.0" } = {}) {
  const root = tmp("root")
  fs.mkdirSync(path.join(root, "rules", "references"), { recursive: true })
  fs.mkdirSync(path.join(root, ".claude-plugin"), { recursive: true })
  for (const f of RULES) fs.copyFileSync(path.join(REPO, "rules", f), path.join(root, "rules", f))
  for (const f of REFS) fs.copyFileSync(path.join(REPO, "rules", "references", f), path.join(root, "rules", "references", f))
  fs.copyFileSync(path.join(REPO, "rules", "known-janitor-bodies.json"), path.join(root, "rules", "known-janitor-bodies.json"))
  fs.writeFileSync(path.join(root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "3-pillars-tasks-management", version }))
  return root
}

// The config dir fixture holds a USER-scope entry of THIS plugin whose installPath is the test plugin root (one per root in `roots`),
// and a settings.json whose enabledPlugins sets that key to true. The installer reads neither file; its config dir is CLAUDE_CONFIG_DIR, else ~/.claude.
// Entries that bring their own key of this plugin replace the default one.
const SELF_KEY = "3-pillars-tasks-management@test-market"
const selfUser = (...roots) => ({ [SELF_KEY]: roots.map((r) => ({ scope: "user", version: "0.1.0", installPath: r })) })
function writeCfg(cfg, entries, roots) {
  fs.mkdirSync(path.join(cfg, "plugins"), { recursive: true })
  const plugins = Object.keys(entries).some((k) => k.startsWith("3-pillars-tasks-management@")) ? entries : { ...selfUser(...roots), ...entries }
  fs.writeFileSync(path.join(cfg, "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins }))
  fs.writeFileSync(path.join(cfg, "settings.json"), JSON.stringify({ enabledPlugins: { [SELF_KEY]: true } }))
}
const setJanitor = (home, entries, root) => writeCfg(path.join(home, ".claude"), entries, [root])

// cwd: round 3 I4 spawns in a temp dir, so a "~" dir made by path.resolve("~/...") is seen there and never in the repo.
function run({ root, home, data, extra = {}, cwd }) {
  const env = { PATH: process.env.PATH, HOME: home, CLAUDE_PLUGIN_ROOT: root, ...extra }
  if (data !== undefined) env.CLAUDE_PLUGIN_DATA = data
  const r = spawnSync(process.execPath, [INSTALLER], { env, cwd, encoding: "utf8", timeout: 20000 })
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
    let es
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
// A HOME whose config dir lists no janitor entry: installed_plugins.json holds only this plugin. The installer does not read that file.
function mkHome(root) { const home = tmp("home"); setJanitor(home, {}, root); return home }
function setup(opts) { const root = mkRoot(opts); const home = mkHome(root); const data = path.join(home, ".claude", "plugins", "data", "3p-test"); return { root, home, data } }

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
    assert.deepEqual(fs.readdirSync(path.join(s.home, ".claude")).sort(), ["plugins", "settings.json"], "something was written without a DATA dir (only the two fixture files are expected)")
    assert.deepEqual(fs.readdirSync(path.join(s.home, ".claude", "plugins")), ["installed_plugins.json"], "something was written without a DATA dir")
    assert.ok(o.systemMessage && o.systemMessage.includes("CLAUDE_PLUGIN_DATA is not set"))
  }
})

// WHY (TRDD-QOTJU5XU): the installer no longer reads installed_plugins.json, so a janitor entry there, at any scope or marketplace,
// or none, changes nothing: the references and the three rules are written.
test("a janitor entry of any version, scope or marketplace in installed_plugins.json, or none: the references and the three rules are written", () => {
  const J = (scope, version) => ({ scope, version, installPath: `/x/${version}` })
  const cases = [
    { "ai-maestro-janitor@ai-maestro-plugins": [J("user", "3.8.13")] },
    { "ai-maestro-janitor@other-market": [J("user", "3.10.0")] },
    { "ai-maestro-janitor@ai-maestro-plugins": [J("user", "3.9.0"), J("local", "3.2.0"), J("project", "3.8.13")] },
    { "ai-maestro-janitor@ai-maestro-plugins": [J("local", "3.8.13")] },
    { "other-plugin@x": [J("user", "1.0.0")] },
    {},
  ]
  for (const entries of cases) {
    const s = setup()
    setJanitor(s.home, entries, s.root)
    run(s)
    for (const f of REFS) assert.ok(fs.existsSync(path.join(s.data, "rules-reference", f)), `${f} not written for ${JSON.stringify(entries)}`)
    for (const f of RULES) assert.ok(fs.readFileSync(path.join(rulesDir(s.home), f), "utf8").startsWith(MARK), `${f} not written for ${JSON.stringify(entries)}`)
  }
})

test("an edited own copy is backed up first, byte-identical, and the backup is named to the USER", () => {
  const s = setup()
  run(s)
  const f = path.join(rulesDir(s.home), "prrd-design-rules.md")
  const orig = Buffer.from(fs.readFileSync(f, "utf8") + "# edited by the USER\r\nline\n")
  fs.writeFileSync(f, orig)
  const o = run(s)
  const b = baks(rulesDir(s.home))
  assert.equal(b.length, 1, "exactly one backup")
  assert.match(b[0], /^prrd-design-rules\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.ok(fs.readFileSync(path.join(rulesDir(s.home), b[0])).equals(orig), "backup bytes differ from the original")
  assert.ok(fs.readFileSync(f, "utf8").startsWith(MARK))
  assert.ok(o.systemMessage.includes(b[0]) && o.hookSpecificOutput.additionalContext.includes(b[0]), "backup not named in both outputs")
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

// WHY: the installer has no never-write guard for governance-trdd-kanban.md, trdd-read-whole-card.md and
// governance-trdd-kanban-full.md any more: it writes every .md under rules/ and rules/references/. Nothing else stops a
// later commit from shipping one of them, so this test does.
test("none of the three user-owned rule files is shipped anywhere under rules/", () => {
  const userOwned = ["governance-trdd-kanban.md", "trdd-read-whole-card.md", "governance-trdd-kanban-full.md"]
  const shipped = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) walk(path.join(d, e.name))
      else shipped.push(e.name)
    }
  }
  walk(path.join(REPO, "rules"))
  assert.deepEqual(shipped.filter((n) => userOwned.includes(n)), [], "a user-owned rule file is shipped under rules/")
})

// Both runs below install the same plugin root into two DATA dirs (a dev and a marketplace stand-in). The test asserts that the two
// installs stop writing after their first sessions, so neither rewrites the other.
test("alternating dev and marketplace installs (two DATA dirs, same version) stop writing after their first sessions", () => {
  const root = mkRoot()
  const home = mkHome(root)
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
  const root = mkRoot()
  const home = mkHome(root)
  const dataAbs = path.join(home, "d1") // absolute, given through a non-realpath tmp path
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
  writeCfg(path.join(home, ".claude"), {}, [root, root2]) // both installs are user-scope entries of the list
  run({ root: root2, home, data: path.join(home, "d2") })
  assert.ok(fs.readFileSync(f, "utf8").includes("version=0.2.0"))
  const before = snapshot(rulesDir(home))
  run({ root, home, data: dataAbs })
  assert.deepEqual(snapshot(rulesDir(home)), before, "an older install rewrote a newer copy")
})

// Round 2 R1: the lock is a wx FILE holding {pid, startedAt, token}; these write one by hand to stand for another session.
const lockOf = (s) => path.join(s.data, ".rules-install.lock")
const lockBody = (pid, startedAt) => JSON.stringify({ pid, startedAt, token: crypto.randomBytes(8).toString("hex") })
// Lock, stale-lock and temp leftovers in a dir: the installer must leave none.
const leftovers = (dir) => { try { return fs.readdirSync(dir).filter((f) => f.includes(".rules-install.lock") || f.includes(".tmp-")) } catch { return [] } }

test("a lock held by a running pid younger than 120 s is respected: nothing written, the session is told, no wait", () => {
  const s = setup()
  fs.mkdirSync(s.data, { recursive: true })
  const held = lockBody(process.pid, Date.now())
  fs.writeFileSync(lockOf(s), held)
  const t0 = Date.now()
  const o = run(s)
  assert.ok(Date.now() - t0 < 5000, "the installer waited on the lock")
  assert.ok(!fs.existsSync(rulesDir(s.home)) && !fs.existsSync(path.join(s.data, "rules-reference")), "wrote while the lock was held")
  assert.match(o.hookSpecificOutput.additionalContext, /holds .*rules-install\.lock/)
  assert.equal(fs.readFileSync(lockOf(s), "utf8"), held, "the lock of a live holder was removed or changed")
  const s2 = setup()
  run(s2)
  assert.deepEqual(leftovers(s2.data), [], "own lock not released")
})

test("a lock whose pid is not running is broken, and so is one older than 120 s whose pid looks alive", () => {
  const dead = spawnSync(process.execPath, ["-e", ""], { timeout: 20000 }).pid // exited and reaped: kill(pid, 0) is ESRCH
  for (const [pid, startedAt, label] of [[dead, Date.now(), "dead pid"], [process.pid, Date.now() - 121000, "aged live pid"]]) {
    const s = setup()
    fs.mkdirSync(s.data, { recursive: true })
    fs.writeFileSync(lockOf(s), lockBody(pid, startedAt))
    const o = run(s)
    for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(s.home), f)), `${label}: ${f} not installed`)
    assert.match(o.hookSpecificOutput.additionalContext, /broke a stale/, label)
    assert.deepEqual(leftovers(s.data), [], `${label}: a lock or temp file was left`)
  }
})

test("6 installers started together on one HOME and DATA dir all exit 0 with one JSON object and leave what one run leaves", async () => {
  const s = setup()
  const runAsync = () => new Promise((resolve) => {
    const c = spawn(process.execPath, [INSTALLER], { env: { PATH: process.env.PATH, HOME: s.home, CLAUDE_PLUGIN_ROOT: s.root, CLAUDE_PLUGIN_DATA: s.data }, timeout: 20000 })
    let out = ""
    let err = ""
    c.stdout.on("data", (d) => { out += d })
    c.stderr.on("data", (d) => { err += d })
    c.on("close", (code, signal) => resolve({ code, signal, out, err }))
  })
  const rs = await Promise.all(Array.from({ length: 6 }, runAsync))
  for (const r of rs) {
    assert.equal(r.code, 0, `exit ${r.code} (${r.signal}): ${r.err}`)
    const lines = r.out.trim().split("\n")
    assert.equal(lines.length, 1, `expected one JSON line, got: ${r.out}`)
    const o = JSON.parse(lines[0])
    assert.equal(o.hookSpecificOutput.hookEventName, "SessionStart")
    // A session that loses the race skips with a note; a throw in the lock path would surface as "failed" or "error".
    assert.doesNotMatch(JSON.stringify(o), /failed|error on|could not/, "the lock race surfaced as an error")
  }
  const one = setup() // same relative DATA path under its own HOME: the ~/ pointers and hashes come out identical
  run(one)
  const files = (x) => [...REFS.map((f) => path.join(x.data, "rules-reference", f)), ...RULES.map((f) => path.join(rulesDir(x.home), f))]
  const [a, b] = [files(s), files(one)]
  // TRDD-N7IYLXR1: the absolute {{3P_BIN_DIR}} path differs between the two HOMEs, and the marker hash covers it, so the marker
  // line is dropped and that path masked; every other byte must be identical.
  const masked = (x, f) => fs.readFileSync(f, "utf8").split("\n").slice(1).join("\n").split(path.join(fs.realpathSync(x.data), "bin")).join("<BIN>")
  for (let i = 0; i < a.length; i++) assert.equal(masked(s, a[i]), masked(one, b[i]), `${a[i]} differs from a single run`)
  // The marker line is dropped above, so check separately that every file of both runs carries the hash of its own body.
  for (const f of [...a, ...b]) {
    const buf = fs.readFileSync(f)
    assert.equal(buf.subarray(0, buf.indexOf(0x0a)).toString("utf8").match(/sha256=([0-9a-f]{64})/)[1], sha(after1(buf)), `${f}: marker hash is not the hash of its body`)
  }
  assert.deepEqual(fs.readdirSync(rulesDir(s.home)).sort(), [...RULES].sort(), "a temp or backup file was left in the rules dir")
  assert.deepEqual(fs.readdirSync(path.join(s.data, "rules-reference")).sort(), [...REFS].sort(), "a temp file was left in rules-reference")
  assert.deepEqual(leftovers(s.data), [], "a lock or temp file was left in the DATA dir")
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

// Round 3 I1: Claude Code keeps rules/ under CLAUDE_CONFIG_DIR when it is set; rules written under <HOME>/.claude/rules
// would never be loaded.
test("CLAUDE_CONFIG_DIR (~ expanded) moves the rules dir; unset or blank means <HOME>/.claude", () => {
  let s = setup()
  const cfg = path.join(s.home, "cfg")
  run({ ...s, extra: { CLAUDE_CONFIG_DIR: "~/cfg" } })
  for (const f of RULES) assert.ok(fs.existsSync(path.join(cfg, "rules", f)), `${f} not in the config dir`)
  assert.ok(!fs.existsSync(rulesDir(s.home)), "rules written to <HOME>/.claude/rules although CLAUDE_CONFIG_DIR is set")
  assert.ok(!fs.existsSync(path.join(s.home, "~")), "a literal ~ dir was made")
  // an absolute config dir
  s = setup()
  const cfg2 = fs.realpathSync(tmp("cfg"))
  run({ ...s, extra: { CLAUDE_CONFIG_DIR: cfg2 } })
  for (const f of RULES) assert.ok(fs.existsSync(path.join(cfg2, "rules", f)), `${f} not in the absolute config dir`)
  assert.ok(!fs.existsSync(rulesDir(s.home)), "rules written to <HOME>/.claude/rules although CLAUDE_CONFIG_DIR is set")
  // unset, empty or blank: <HOME>/.claude
  for (const v of [undefined, "", "   "]) {
    s = setup()
    run({ ...s, extra: v === undefined ? {} : { CLAUDE_CONFIG_DIR: v } })
    for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(s.home), f)), `CLAUDE_CONFIG_DIR=${JSON.stringify(v)}: ${f} not in <HOME>/.claude/rules`)
  }
})

// Round 3 I3, the other caller: an own copy of a prerelease of our version is OLDER and is rewritten even when it names
// another existing DATA dir; one differing only by build metadata is the SAME version and is left to its own install.
test("own-copy version order: a prerelease copy is older, a +build copy is the same version", () => {
  for (const [ver, rewritten] of [["0.1.0-beta", true], ["0.1.0+b1", false]]) {
    const s = setup()
    const other = fs.realpathSync(tmp("other-data"))
    fs.mkdirSync(rulesDir(s.home), { recursive: true })
    const body = Buffer.from(`# copy of another install, see \`${other}/rules-reference/x.md\`\n`)
    const f = path.join(rulesDir(s.home), "universal-kanban.md")
    fs.writeFileSync(f, Buffer.concat([Buffer.from(`<!-- 3-pillars-tasks-management:installed-rule version=${ver} sha256=${sha(body)} -->\n`), body]))
    run(s)
    assert.equal(!fs.readFileSync(f, "utf8").includes("copy of another install"), rewritten, `${ver}: rewritten should be ${rewritten}`)
  }
})

// Round 3 I4: path.resolve("~/d") is <cwd>/~/d; every other use of the DATA dir expands ~ to HOME.
test("CLAUDE_PLUGIN_DATA=~/d is created under HOME, never as a ~ dir in the cwd", () => {
  const s = setup()
  const cwd = tmp("cwd")
  run({ ...s, data: "~/d", cwd })
  assert.ok(!fs.existsSync(path.join(cwd, "~")), "a literal ~ dir was made in the cwd")
  for (const f of REFS) assert.ok(fs.existsSync(path.join(s.home, "d", "rules-reference", f)), `${f} not under <HOME>/d`)
  assert.ok(fs.readFileSync(path.join(rulesDir(s.home), "trdd-design-tasks.md"), "utf8").includes("`~/d/rules-reference/"))
})

// Round 3 I5: a 0.1.0 installer left its lock as an mkdir DIRECTORY at the same path. It has no pid or token, so only
// its age can decide: an old one is broken, a fresh one makes the session skip; neither may throw.
test("a leftover 0.1.0 lock directory is judged by its age and never makes the installer throw", () => {
  const old = setup()
  fs.mkdirSync(lockOf(old), { recursive: true })
  const t = (Date.now() - 200000) / 1000
  fs.utimesSync(lockOf(old), t, t)
  const o1 = run(old)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(old.home), f)), `old lock dir: ${f} not installed`)
  assert.match(o1.hookSpecificOutput.additionalContext, /broke a stale/)
  assert.doesNotMatch(JSON.stringify(o1), /failed|error on|could not/)
  assert.deepEqual(leftovers(old.data), [], "a lock, stale-lock or temp entry was left")
  const fresh = setup()
  fs.mkdirSync(lockOf(fresh), { recursive: true })
  const o2 = run(fresh)
  assert.ok(!fs.existsSync(rulesDir(fresh.home)) && !fs.existsSync(path.join(fresh.data, "rules-reference")), "wrote while a fresh lock dir was held")
  assert.match(o2.hookSpecificOutput.additionalContext, /holds .*rules-install\.lock/)
  assert.ok(fs.statSync(lockOf(fresh)).isDirectory(), "a fresh lock dir was removed")
})

// WHY (TRDD-QOTJU5XU inc 2): the removed presence gate read installed_plugins.json; without that file the rules must still land.
test("no installed_plugins.json in the config dir: the references and the three rules are still written", () => {
  const s = setup()
  fs.rmSync(path.join(s.home, ".claude", "plugins", "installed_plugins.json"))
  const o = run(s)
  for (const f of REFS) assert.ok(fs.existsSync(path.join(s.data, "rules-reference", f)), `${f} not written without installed_plugins.json`)
  for (const f of RULES) assert.ok(fs.readFileSync(path.join(rulesDir(s.home), f), "utf8").startsWith(MARK), `${f} not written without installed_plugins.json`)
  assert.ok(o.systemMessage && o.systemMessage.includes("installed or updated"), "the install is reported to the USER")
})

// WHY: the removed harness detection skipped the install on these four ai-maestro variables; the installer is now unconditional.
test("ai-maestro harness environment variables set: the references and the three rules are still written", () => {
  for (const extra of [{ AIMAESTRO_AGENT: "1" }, { THIS_IS_AIMAESTRO: "true" }, { AMP_AGENT_ID: "x1" }, { AID_AUTH: "tok" }]) {
    const s = setup()
    const o = run({ ...s, extra })
    for (const f of REFS) assert.ok(fs.existsSync(path.join(s.data, "rules-reference", f)), `${f} not written under ${JSON.stringify(extra)}`)
    for (const f of RULES) assert.ok(fs.readFileSync(path.join(rulesDir(s.home), f), "utf8").startsWith(MARK), `${f} not written under ${JSON.stringify(extra)}`)
    assert.doesNotMatch(o.hookSpecificOutput.additionalContext, /skipped|harness/, `a skip was reported under ${JSON.stringify(extra)}`)
  }
})

// WHY: the marker check is the only guard left between a USER file and the installer, so an unmarked same-named file must survive.
test("an unmarked file named like a shipped rule is refused: its bytes stay, no backup, the refusal is reported, the other rules land", () => {
  const s = setup()
  fs.mkdirSync(rulesDir(s.home), { recursive: true })
  const f = path.join(rulesDir(s.home), "universal-kanban.md")
  const mine = Buffer.from("# my own kanban rule, no marker\r\nkeep me\n")
  fs.writeFileSync(f, mine)
  const o = run(s)
  assert.ok(fs.readFileSync(f).equals(mine), "the unmarked file was overwritten")
  assert.deepEqual(baks(rulesDir(s.home)), [], "an unmarked file was backed up, so it was treated as ours")
  assert.match(o.systemMessage, /refused .*universal-kanban\.md: same-named file without a 3-pillars marker, left untouched/)
  assert.match(o.hookSpecificOutput.additionalContext, /refused .*universal-kanban\.md: same-named file without a 3-pillars marker, left untouched/)
  for (const r of RULES.filter((x) => x !== "universal-kanban.md")) assert.ok(fs.readFileSync(path.join(rulesDir(s.home), r), "utf8").startsWith(MARK), `${r} not written next to a refused file`)
})

// WHY (TRDD-N7IYLXR1): a bare tool name in a rule resolves through PATH, where another product launcher can sit first, so the
// installer turns {{3P_BIN_DIR}} into the absolute <DATA>/bin dir that holds this plugin shims. It is the absolute form even
// for a DATA dir under HOME (the {{3P_DATA_DIR}} pointers use ~/), so the shell runs the command as written.
test("{{3P_BIN_DIR}} becomes the absolute <DATA>/bin path in the installed rules and references; no token is left in any installed file", () => {
  for (const outside of [false, true]) {
    const s = setup()
    const data = outside ? fs.realpathSync(tmp("bin-outside")) : s.data
    run({ ...s, data })
    const bin = path.join(fs.realpathSync(data), "bin")
    assert.ok(path.isAbsolute(bin), "the expected shim dir is not absolute")
    const rule = fs.readFileSync(path.join(rulesDir(s.home), "prrd-design-rules.md"), "utf8")
    assert.ok(rule.includes(`${bin}/prrdgrep init --scope project`), `the PRRD rule does not run ${bin}/prrdgrep`)
    const ref = fs.readFileSync(path.join(data, "rules-reference", "prrd-design-rules-full.md"), "utf8")
    assert.ok(ref.includes(`${bin}/prrdgrep add <tier>`), `the PRRD reference does not run ${bin}/prrdgrep`)
    assert.ok(!/`(?:prrdgrep|trddgrep|specgrep) |^(?:prrdgrep|trddgrep|specgrep) /m.test(rule + ref), "an installed text still runs a bare tool name")
    const files = [...REFS.map((f) => path.join(data, "rules-reference", f)), ...RULES.map((f) => path.join(rulesDir(s.home), f))]
    for (const f of files) {
      const t = fs.readFileSync(f, "utf8")
      assert.ok(!t.includes("{{3P_BIN_DIR}}") && !t.includes("{{3P_DATA_DIR}}"), `${f} still holds an unsubstituted token`)
    }
  }
})

// WHY (TRDD-N7IYLXR1): a DATA dir with a space would split the command at the space, so the installer single-quotes the dir
// part: `'/a b/bin'/prrdgrep init` runs as one word. A plain path stays unquoted (the test above).
test("a DATA dir with a space is single-quoted in the installed commands, and the rule still carries a valid marker hash", () => {
  const s = setup()
  const data = path.join(fs.realpathSync(tmp("dir with space")), "d")
  run({ ...s, data })
  const bin = path.join(fs.realpathSync(data), "bin")
  assert.ok(bin.includes(" "), "the test DATA dir has no space")
  const rule = fs.readFileSync(path.join(rulesDir(s.home), "prrd-design-rules.md"), "utf8")
  assert.ok(rule.includes(`\x27${bin}\x27/prrdgrep init --scope project`), `the PRRD rule does not run \x27${bin}\x27/prrdgrep`)
  assert.ok(!rule.includes(` ${bin}/prrdgrep`) && !rule.includes(`\`${bin}/prrdgrep`), "an unquoted spaced path was written")
  const b = Buffer.from(rule)
  assert.equal(b.subarray(0, b.indexOf(0x0a)).toString("utf8").match(/sha256=([0-9a-f]{64})/)[1], sha(after1(b)), "marker hash is not the hash of the body")
})
