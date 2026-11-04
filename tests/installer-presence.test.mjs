// The presence gate and the self check of the SessionStart installer (scripts/install-rules.mjs presenceGate, isUserScopeInstall).
// WHY: the hook also runs for a project-scope, local-scope or --plugin-dir session, and the ai-maestro-janitor (from 3.9.0)
// takes the user rule files back whenever this plugin is not present at user scope; the rules are therefore written only when
// PRESENT and only by the copy that IS the user-scope install, or the two would flip the files on every session.
// Real files in temp HOME, CLAUDE_CONFIG_DIR, DATA and plugin-root dirs; no mocks.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const INSTALLER = path.join(REPO, "scripts", "install-rules.mjs")
const RULES = ["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"]
const REFS = ["prrd-design-rules-full.md", "trdd-design-tasks-full.md", "universal-kanban-3p300-columns.md"]
const SELF = "3-pillars-tasks-management"
const KEY = `${SELF}@test-market`
const KEY2 = `${SELF}@dev-market`
const tmp = (l) => fs.mkdtempSync(path.join(os.tmpdir(), `3p-pres-${l}-`))
const UNDECIDED = new RegExp(`whether ${SELF} is installed at user scope cannot be told \\(fail closed\\)`) // names the PRESENCE gate
const NOT_INSTALLED = new RegExp(`not installed: ${RULES.join(", ").replace(/\./g, "\\.")} \\(`)

function mkRoot(version = "0.1.0", at = null) {
  if (at) fs.mkdirSync(at, { recursive: true })
  const root = fs.realpathSync(at ?? tmp("root"))
  fs.mkdirSync(path.join(root, "rules", "references"), { recursive: true })
  fs.mkdirSync(path.join(root, ".claude-plugin"), { recursive: true })
  fs.mkdirSync(path.join(root, "bin"), { recursive: true })
  for (const f of RULES) fs.copyFileSync(path.join(REPO, "rules", f), path.join(root, "rules", f))
  for (const f of REFS) fs.copyFileSync(path.join(REPO, "rules", "references", f), path.join(root, "rules", "references", f))
  fs.copyFileSync(path.join(REPO, "rules", "known-janitor-bodies.json"), path.join(root, "rules", "known-janitor-bodies.json"))
  fs.writeFileSync(path.join(root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: SELF, version }))
  fs.writeFileSync(path.join(root, "bin", "trddgrep"), "#!/usr/bin/env bash\nexit 0\n", { mode: 0o755 })
  return root
}

// A temp HOME with CLAUDE_CONFIG_DIR pointing at <HOME>/cfg, so the config dir is the one the test controls.
function mkEnv() {
  const home = fs.realpathSync(tmp("home"))
  const cfg = path.join(home, "cfg")
  fs.mkdirSync(path.join(cfg, "plugins"), { recursive: true })
  return { root: mkRoot(), home, cfg, data: path.join(home, "data") }
}
const listFile = (s) => path.join(s.cfg, "plugins", "installed_plugins.json")
const settingsFile = (s) => path.join(s.cfg, "settings.json")
const setList = (s, plugins) => fs.writeFileSync(listFile(s), JSON.stringify({ version: 2, plugins }))
const setEnabled = (s, enabledPlugins) => fs.writeFileSync(settingsFile(s), JSON.stringify({ enabledPlugins }))
// A plugins-list element; installPath defaults to the plugin root the test runs, which is what makes it THE user-scope install.
const entry = (s, scope, installPath = s.root) => [{ scope, version: "0.1.0", installPath }]
// The PRESENT fixture: a user-scope entry at the running root and enabledPlugins true.
const setPresent = (s) => { setList(s, { [KEY]: entry(s, "user") }); setEnabled(s, { [KEY]: true }) }

function run(s, root = s.root) {
  const env = { PATH: process.env.PATH, HOME: s.home, CLAUDE_CONFIG_DIR: s.cfg, CLAUDE_PLUGIN_ROOT: root, CLAUDE_PLUGIN_DATA: s.data }
  const r = spawnSync(process.execPath, [INSTALLER], { env, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, `installer exit ${r.status}: ${r.stderr}`)
  const o = JSON.parse(r.stdout.trim())
  return { sys: o.systemMessage || "", ctx: o.hookSpecificOutput.additionalContext }
}
const rulesWritten = (s) => (fs.existsSync(path.join(s.cfg, "rules")) ? fs.readdirSync(path.join(s.cfg, "rules")) : [])
const rulesDirMissing = (s) => !fs.existsSync(path.join(s.cfg, "rules"))

// The <DATA>/bin shims land whatever the presence state (installShims has its own version logic). The references in the shared
// <DATA>/rules-reference/ are behind the same gate as the rules (only the user-scope install writes them), so refs says whether they must be there or absent.
function assertDataWrites(s, label, refs) {
  for (const f of REFS) assert.equal(fs.existsSync(path.join(s.data, "rules-reference", f)), refs, `${label}: reference ${f} ${refs ? "not written to" : "written to"} the DATA dir`)
  assert.ok(fs.existsSync(path.join(s.data, "bin", "trddgrep")), `${label}: the <DATA>/bin shim was not written`)
}

test("PRESENT: a user-scope entry listed true in enabledPlugins writes the rules; any one true key suffices", () => {
  const link = (s) => { const l = path.join(s.home, "root-link"); fs.symlinkSync(s.root, l); return l }
  const cases = [
    ["user entry, enabledPlugins true", (s) => { setList(s, { [KEY]: entry(s, "user") }); setEnabled(s, { [KEY]: true }) }],
    ["user entry next to a project entry", (s) => { setList(s, { [KEY]: [...entry(s, "project", "/x/proj"), ...entry(s, "user")] }); setEnabled(s, { [KEY]: true }) }],
    ["another plugin disabled", (s) => { setList(s, { [KEY]: entry(s, "user") }); setEnabled(s, { [KEY]: true, "other@x": false }) }],
    ["two keys, one false and one true", (s) => { setList(s, { [KEY]: entry(s, "user", "/x/other"), [KEY2]: entry(s, "user") }); setEnabled(s, { [KEY]: false, [KEY2]: true }) }],
    ["two keys, one true and one unlisted", (s) => { setList(s, { [KEY]: entry(s, "user"), [KEY2]: entry(s, "user", "/x/other") }); setEnabled(s, { [KEY]: true }) }],
    ["installPath is a symlink to the root", (s) => { setList(s, { [KEY]: entry(s, "user", link(s)) }); setEnabled(s, { [KEY]: true }) }],
    ["two user elements, the second is this root", (s) => { setList(s, { [KEY]: [...entry(s, "user", "/x/old"), ...entry(s, "user")] }); setEnabled(s, { [KEY]: true }) }],
  ]
  for (const [label, make] of cases) {
    const s = mkEnv()
    make(s)
    const o = run(s)
    assert.deepEqual(rulesWritten(s).sort(), RULES, label)
    assertDataWrites(s, label, true)
    assert.doesNotMatch(o.ctx, /not installed/, label)
  }
})

// WHY the third case: after an uninstall the entry is gone, and that answer must not depend on settings.json (step 3 of the order).
test("ABSENT: no user-scope entry (settings.json is not even read), or every user-scope key exactly false, writes nothing into the rules dir or the shared references dir; the DATA shims are still written", () => {
  const cases = [
    ["no entry of this plugin", (s) => setList(s, { "other@x": entry(s, "user") }), /no user-scope entry/],
    ["empty plugins object", (s) => setList(s, {}), /no user-scope entry/],
    ["only malformed elements (null, a string, an array, an empty object) are not user scope", (s) => setList(s, { [KEY]: [null, "user", [], {}] }), /no user-scope entry/],
    ["project scope only", (s) => setList(s, { [KEY]: entry(s, "project") }), /no user-scope entry/],
    ["local scope only", (s) => setList(s, { [KEY]: entry(s, "local") }), /no user-scope entry/],
    ["key of another plugin with the same prefix text", (s) => setList(s, { [`x${SELF}@m`]: entry(s, "user") }), /no user-scope entry/],
    ["a sibling plugin whose name starts with this plugin's name, user scope, and no key of this plugin", (s) => setList(s, { [`${SELF}-kanban@m`]: entry(s, "user") }), /no user-scope entry/],
    ["no user-scope entry and a NON-JSON settings.json", (s) => { setList(s, { [KEY]: entry(s, "project") }); fs.writeFileSync(settingsFile(s), "{ not json") }, /no user-scope entry/],
    ["no entry and an UNREADABLE settings.json", (s) => { setList(s, {}); fs.writeFileSync(settingsFile(s), "{}"); fs.chmodSync(settingsFile(s), 0o000) }, /no user-scope entry/],
    ["user entry disabled in settings.json", (s) => { setList(s, { [KEY]: entry(s, "user") }); setEnabled(s, { [KEY]: false }) }, /is disabled/],
    ["two user-scope keys, every one false", (s) => { setList(s, { [KEY]: entry(s, "user"), [KEY2]: entry(s, "user", "/x/other") }); setEnabled(s, { [KEY]: false, [KEY2]: false }) }, /is disabled/],
  ]
  for (const [label, make, why] of cases) {
    if (/UNREADABLE/.test(label) && process.getuid && process.getuid() === 0) continue
    const s = mkEnv()
    make(s)
    const o = run(s)
    assert.ok(rulesDirMissing(s), `${label}: the rules dir was created`)
    assertDataWrites(s, label, false)
    assert.match(o.ctx, NOT_INSTALLED, label)
    assert.match(o.ctx, why, label)
    assert.doesNotMatch(o.ctx, /cannot be told/, `${label}: an ABSENT plugin must not read as CANNOT TELL`)
    assert.doesNotMatch(o.sys, /not installed/, `${label}: an ABSENT plugin is no defect and must not reach the USER`)
  }
})

test("ABSENT after PRESENT: rule files already written stay untouched even when the new run's version and rule text differ (the janitor, not the installer, takes them back)", () => {
  const s = mkEnv()
  setPresent(s)
  run(s)
  const before = RULES.map((f) => fs.readFileSync(path.join(s.cfg, "rules", f), "utf8"))
  // Discriminating: were the gate not applied, this newer version with changed rule text would rewrite every file.
  fs.writeFileSync(path.join(s.root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: SELF, version: "0.2.0" }))
  for (const f of RULES) fs.appendFileSync(path.join(s.root, "rules", f), "\nA line added after the first run.\n")
  setList(s, { [KEY]: entry(s, "project") })
  run(s)
  const after = RULES.map((f) => fs.readFileSync(path.join(s.cfg, "rules", f), "utf8"))
  assert.deepEqual(after, before)
  assert.ok(after.every((t) => t.includes("version=0.1.0") && !t.includes("added after the first run")), "the old bytes are not the old bytes")
  // Control: PRESENT again, the same changed root does rewrite them.
  setPresent(s)
  run(s)
  assert.ok(RULES.every((f) => fs.readFileSync(path.join(s.cfg, "rules", f), "utf8").includes("version=0.2.0")), "the control run did not rewrite: the test would prove nothing")
})

test("CANNOT TELL: every undecidable list or settings.json state writes nothing and reports the presence gate's reason", () => {
  const lists = [
    ["list missing", (s) => {}, /installed_plugins\.json is missing/],
    ["list not JSON", (s) => fs.writeFileSync(listFile(s), "{ not json"), /installed_plugins\.json is not JSON/],
    // Strict parity with the janitor's Python: a BOM is not JSON, invalid UTF-8 is not text, NaN is not JSON.
    ["list with a BOM", (s) => fs.writeFileSync(listFile(s), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(JSON.stringify({ version: 2, plugins: { [KEY]: entry(s, "user") } }))])), /installed_plugins\.json is not JSON/],
    ["list with invalid UTF-8 bytes", (s) => fs.writeFileSync(listFile(s), Buffer.concat([Buffer.from('{"version":2,"plugins":{},"note":"'), Buffer.from([0xff, 0xfe]), Buffer.from('"}')])), /installed_plugins\.json is not valid UTF-8/],
    ["list with NaN in a value", (s) => fs.writeFileSync(listFile(s), '{"version": 2, "plugins": {}, "note": NaN}'), /installed_plugins\.json is not JSON/],
    ["top level null", (s) => fs.writeFileSync(listFile(s), "null"), /no "plugins" object/],
    ["plugins an array", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ plugins: [] })), /no "plugins" object/],
    ["plugins a string", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ plugins: "x" })), /no "plugins" object/],
    ["plugins null (schema version 2)", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ version: 2, plugins: null })), /no "plugins" object/],
    ["matching key whose value is not a list", (s) => setList(s, { [KEY]: { scope: "user" } }), new RegExp(`entry ${KEY} is not a list`)],
    ["not-a-list key next to a valid user entry (step 2 comes before step 3)", (s) => { setList(s, { [KEY]: entry(s, "user"), [KEY2]: { scope: "user" } }); setEnabled(s, { [KEY]: true }) }, new RegExp(`entry ${KEY2} is not a list`)],
    // The schema version must be exactly the JSON number 2 (a future schema fails closed, as in ai-maestro-janitor); not quiet.
    ["schema version 3", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ version: 3, plugins: { [KEY]: entry(s, "user") } })), /has schema version 3, expected 2/],
    ["schema version missing", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ plugins: { [KEY]: entry(s, "user") } })), /has schema version missing, expected 2/],
    ["schema version the string \"2\"", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ version: "2", plugins: { [KEY]: entry(s, "user") } })), /has schema version "2", expected 2/],
    ["schema version null", (s) => fs.writeFileSync(listFile(s), JSON.stringify({ version: null, plugins: { [KEY]: entry(s, "user") } })), /has schema version null, expected 2/],
  ]
  const withUser = (s) => setList(s, { [KEY]: entry(s, "user") })
  const settings = [
    ["settings.json missing", (s) => withUser(s), /settings\.json is missing/],
    ["settings.json not JSON", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), "{ not json") }, /settings\.json is not JSON/],
    // Strict parity with the janitor's Python: a BOM is not JSON, invalid UTF-8 is not text, NaN is not JSON. Discriminating for the BOM and NaN fixtures: a lenient read (BOM stripped, NaN accepted) would parse them and say PRESENT.
    // The invalid UTF-8 fixture lists only x@y, so a lenient read (bytes repaired) gives CANNOT TELL (the key unlisted), not PRESENT: that case discriminates through the reason text ("is not valid UTF-8" against "holds neither true nor false").
    ["settings.json with a BOM", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(JSON.stringify({ enabledPlugins: { [KEY]: true } }))])) }, /settings\.json is not JSON/],
    ["settings.json with invalid UTF-8 bytes", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), Buffer.concat([Buffer.from('{"enabledPlugins":{"x@y":true},"note":"'), Buffer.from([0xff, 0xfe]), Buffer.from('"}')])) }, /settings\.json is not valid UTF-8/],
    ["settings.json with NaN in a value", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), `{"enabledPlugins": {"${KEY}": true}, "note": NaN}`) }, /settings\.json is not JSON/],
    ["settings.json top level null", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), "null") }, /no "enabledPlugins" object/],
    ["settings.json top level array", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), "[]") }, /no "enabledPlugins" object/],
    ["enabledPlugins missing", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), JSON.stringify({ theme: "x" })) }, /no "enabledPlugins" object/],
    ["enabledPlugins an array", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), JSON.stringify({ enabledPlugins: [] })) }, /no "enabledPlugins" object/],
    ["enabledPlugins a string", (s) => { withUser(s); fs.writeFileSync(settingsFile(s), JSON.stringify({ enabledPlugins: "x" })) }, /no "enabledPlugins" object/],
    ["user-scope key unlisted in enabledPlugins", (s) => { withUser(s); setEnabled(s, { "other@x": true }) }, new RegExp(`holds neither true nor false for ${KEY}`)],
    ["user-scope key with a non-boolean value", (s) => { withUser(s); setEnabled(s, { [KEY]: "yes" }) }, new RegExp(`holds neither true nor false for ${KEY}`)],
    ["user-scope key null", (s) => { withUser(s); setEnabled(s, { [KEY]: null }) }, new RegExp(`holds neither true nor false for ${KEY}`)],
    ["one key false and the other unlisted (none true)", (s) => { setList(s, { [KEY]: entry(s, "user"), [KEY2]: entry(s, "user") }); setEnabled(s, { [KEY]: false }) }, new RegExp(`holds neither true nor false for ${KEY2}`)],
  ]
  const cases = [...lists, ...settings]
  if (!(process.getuid && process.getuid() === 0)) {
    cases.push(["list unreadable", (s) => { withUser(s); fs.chmodSync(listFile(s), 0o000) }, /installed_plugins\.json is unreadable \(EACCES\)/])
    cases.push(["settings.json unreadable", (s) => { withUser(s); setEnabled(s, {}); fs.chmodSync(settingsFile(s), 0o000) }, /settings\.json is unreadable \(EACCES\)/])
  }
  for (const [label, make, why] of cases) {
    const s = mkEnv()
    make(s)
    const o = run(s)
    assert.ok(rulesDirMissing(s), `${label}: written although the presence cannot be told`)
    assertDataWrites(s, label, false)
    assert.match(o.ctx, NOT_INSTALLED, label)
    assert.match(o.ctx, why, label)
    assert.match(o.ctx, UNDECIDED, label)
    // A missing list is a fresh host, CI or a --plugin-dir session: no USER message. Every other cause is a defect the USER must hear.
    if (label === "list missing") assert.doesNotMatch(o.sys, /not installed|cannot be told/, `${label}: a missing list must not reach the USER`)
    else assert.match(o.sys, new RegExp(`not installed: .*${UNDECIDED.source}`), `${label}: the USER must hear about a defect`)
  }
})

test("CANNOT TELL is told to the USER once per plugin version, again for a new version, and again after a run that could tell; a missing list is never told and never recorded", () => {
  const s = mkEnv()
  fs.writeFileSync(listFile(s), "{ not json")
  assert.match(run(s).sys, UNDECIDED, "first session")
  assert.equal(run(s).sys, "", "told the USER twice at one version")
  fs.writeFileSync(path.join(s.root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: SELF, version: "0.2.0" }))
  assert.match(run(s).sys, UNDECIDED, "a new plugin version must tell the USER again")
  setPresent(s)
  assert.doesNotMatch(run(s).sys, /cannot be told/, "a decidable presence announced an undecidable one")
  fs.writeFileSync(listFile(s), "{ not json")
  assert.match(run(s).sys, UNDECIDED, "the second break at the same version was not announced")
  // missing list: quiet in both directions, and it drops the record, so a break after it is announced again
  fs.rmSync(listFile(s))
  const m = run(s)
  assert.equal(m.sys, "", "a missing list reached the USER")
  assert.match(m.ctx, /installed_plugins\.json is missing/, "a missing list must still be said in additionalContext")
  assert.ok(!fs.existsSync(path.join(s.data, ".rules-install-presence-undecided.json")), "a missing list left a notice record")
  fs.writeFileSync(listFile(s), "{ not json")
  assert.match(run(s).sys, UNDECIDED, "a break after a missing list was not announced")
})

test("SELF CHECK: a copy whose root is not the installPath of a user-scope element writes nothing to the user dir, says so in additionalContext only, and is no USER notice", () => {
  const other = mkRoot()
  const cases = [
    ["project-scope copy while a user-scope entry exists elsewhere", (s) => setList(s, { [KEY]: entry(s, "user", other) })],
    ["installPath does not exist", (s) => setList(s, { [KEY]: entry(s, "user", path.join(s.home, "gone")) })],
    ["element without an installPath", (s) => setList(s, { [KEY]: [{ scope: "user", version: "0.1.0" }] })],
    ["installPath of a PROJECT element is this root, the user element is elsewhere", (s) => setList(s, { [KEY]: [...entry(s, "project"), ...entry(s, "user", other)] })],
  ]
  for (const [label, make] of cases) {
    const s = mkEnv()
    make(s)
    setEnabled(s, { [KEY]: true })
    const o = run(s)
    assert.ok(rulesDirMissing(s), `${label}: the user dir was written by a copy that is not the user-scope install`)
    assertDataWrites(s, label, false)
    assert.match(o.ctx, /this copy is not the user-scope install/, label)
    assert.doesNotMatch(o.sys, /not installed|user-scope install/, `${label}: not being the install is no USER notice`)
  }
})

test("SELF CHECK keeps the janitor-gate notice record: a non-self copy neither shows nor erases what the user-scope copy recorded", () => {
  const s = mkEnv()
  const other = mkRoot()
  setList(s, { [KEY]: entry(s, "user"), "ai-maestro-janitor@m": { scope: "user", version: "3.9.0" } }) // janitor entry not a list: the janitor gate is undecidable
  setEnabled(s, { [KEY]: true })
  assert.match(run(s).sys, /whether a 3\.8\.x ai-maestro-janitor is installed cannot be told/, "first session")
  assert.doesNotMatch(run(s, other).sys, /cannot be told/, "a non-self copy talked to the USER")
  assert.equal(run(s).sys, "", "the non-self copy erased the record, so the user-scope copy told the USER again")
})

test("the janitor >= 3.9.0 gate stays ANDed with PRESENT for the three contested rules", () => {
  const J = (v) => ({ "ai-maestro-janitor@m": [{ scope: "user", version: v }] })
  let s = mkEnv()
  setList(s, { [KEY]: entry(s, "user"), ...J("3.8.13") }); setEnabled(s, { [KEY]: true })
  const o = run(s)
  assert.deepEqual(rulesWritten(s), [], "contested rules written under a 3.8.13 janitor")
  assert.match(o.ctx, /< 3\.9\.0/)
  s = mkEnv()
  setList(s, { [KEY]: entry(s, "user"), ...J("3.9.0") }); setEnabled(s, { [KEY]: true })
  run(s)
  assert.deepEqual(rulesWritten(s).sort(), RULES)
  s = mkEnv()
  setList(s, { [KEY]: entry(s, "project"), ...J("3.9.0") })
  run(s)
  assert.deepEqual(rulesWritten(s), [], "janitor >= 3.9.0 alone must not open the gate when this plugin is not at user scope")
})

test("SELF CHECK: only a key that enabledPlugins sets to true can make a copy the install; the user element of a disabled key at this root does not", () => {
  const s = mkEnv()
  const other = mkRoot()
  setList(s, { [KEY]: entry(s, "user"), [KEY2]: entry(s, "user", other) })
  setEnabled(s, { [KEY]: false, [KEY2]: true })
  const o = run(s)
  assert.ok(rulesDirMissing(s), "a disabled key's element made this copy the install")
  assertDataWrites(s, "disabled key at this root", false)
  assert.match(o.ctx, /this copy is not the user-scope install/)
  assert.doesNotMatch(o.sys, /not installed|user-scope install/, "not being the install is no USER notice")
  // Control: the same two keys with the paths swapped make this copy the install, so the case above fails on the self check alone.
  setList(s, { [KEY]: entry(s, "user", other), [KEY2]: entry(s, "user") })
  run(s)
  assert.deepEqual(rulesWritten(s).sort(), RULES, "the control run did not write: the test would prove nothing")
})

test("STRAY CACHE COPY: a cache-layout copy that no element of the plugin's own list names is told to the USER once per plugin version; a --plugin-dir copy and a copy matching a project, local or disabled-key element stay quiet", () => {
  const other = mkRoot()
  const STRAY = /a plugin cache copy that no entry of 3-pillars-tasks-management in \S*installed_plugins\.json names/
  const cacheRoot = (s, ver = "0.1.0") => mkRoot(ver, path.join(s.cfg, "plugins", "cache", "test-market", SELF, ver))
  const s = mkEnv()
  const root = cacheRoot(s)
  setList(s, { [KEY]: entry(s, "user", other) })
  setEnabled(s, { [KEY]: true })
  const first = run(s, root)
  assert.ok(rulesDirMissing(s), "a stray cache copy wrote the user dir")
  assertDataWrites(s, "stray cache copy", false)
  assert.match(first.sys, NOT_INSTALLED)
  assert.match(first.sys, STRAY)
  assert.match(first.ctx, /this copy is not the user-scope install/)
  assert.equal(run(s, root).sys, "", "told the USER twice at one version")
  fs.writeFileSync(path.join(root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: SELF, version: "0.2.0" }))
  assert.match(run(s, root).sys, STRAY, "a new plugin version must tell the USER again")
  const quiet = [
    ["--plugin-dir copy outside the cache", (t) => { setList(t, { [KEY]: entry(t, "user", other) }); setEnabled(t, { [KEY]: true }); return t.root }],
    ["cache copy that is the installPath of a project element", (t) => { const r = cacheRoot(t); setList(t, { [KEY]: [...entry(t, "project", r), ...entry(t, "user", other)] }); setEnabled(t, { [KEY]: true }); return r }],
    ["cache copy that is the installPath of a local element", (t) => { const r = cacheRoot(t); setList(t, { [KEY]: [...entry(t, "local", r), ...entry(t, "user", other)] }); setEnabled(t, { [KEY]: true }); return r }],
    ["cache copy that is the installPath of a disabled key's user element", (t) => { const r = cacheRoot(t); setList(t, { [KEY]: entry(t, "user", r), [KEY2]: entry(t, "user", other) }); setEnabled(t, { [KEY]: false, [KEY2]: true }); return r }],
  ]
  for (const [label, make] of quiet) {
    const t = mkEnv()
    const r = make(t)
    const o = run(t, r)
    assert.ok(rulesDirMissing(t), `${label}: the user dir was written`)
    assertDataWrites(t, label, false)
    assert.match(o.ctx, /this copy is not the user-scope install/, label)
    assert.doesNotMatch(o.sys, /not installed|cache copy/, `${label}: must not reach the USER`)
  }
})

// SF1: Claude Code keeps old version dirs in the cache for a while, and a session started before an auto-update keeps running from
// one of them, while the list names only the new version dir. That is no disagreement between list and cache and must stay quiet.
test("STRAY CACHE COPY: an old session still running from its previous cache dir after an update (the list names a newer version elsewhere) is quiet; the same copy with an equal or older listed version is loud", () => {
  const STRAY = /a plugin cache copy that no entry of 3-pillars-tasks-management in \S*installed_plugins\.json names/
  const other = mkRoot("0.2.0")
  const listed = (v, installPath) => [{ scope: "user", version: v, installPath }]
  const s = mkEnv()
  const root = mkRoot("0.1.0", path.join(s.cfg, "plugins", "cache", "test-market", SELF, "0.1.0"))
  setEnabled(s, { [KEY]: true })
  setList(s, { [KEY]: listed("0.2.0", other) })
  const o = run(s, root)
  assert.ok(rulesDirMissing(s), "an old session wrote the user dir")
  assert.match(o.ctx, /this copy is not the user-scope install/)
  assert.equal(o.sys, "", "an old session after an update reached the USER")
  assert.ok(!fs.existsSync(path.join(s.data, ".rules-install-stray-cache-copy.json")), "an old session left a stray record")
  // Controls: the same running root with the same list but an equal, an older or an unparsable listed version IS stray.
  for (const v of ["0.1.0", "0.0.9", "newest"]) {
    setList(s, { [KEY]: listed(v, other) })
    assert.match(run(s, root).sys, STRAY, `listed version ${v} must stay loud`)
    fs.rmSync(path.join(s.data, ".rules-install-stray-cache-copy.json"))
  }
  // Round 5, prerelease pair: a 0.2.0-rc.1 copy is older than a listed 0.2.0 (quiet); a 0.2.0 copy is newer than a listed 0.2.0-rc.1 (loud).
  const pre = (copyVersion, listedVersion) => {
    const t = mkEnv()
    const r = mkRoot(copyVersion, path.join(t.cfg, "plugins", "cache", "test-market", SELF, copyVersion))
    setEnabled(t, { [KEY]: true })
    setList(t, { [KEY]: listed(listedVersion, mkRoot(listedVersion)) })
    return run(t, r)
  }
  assert.equal(pre("0.2.0-rc.1", "0.2.0").sys, "", "a prerelease copy older than the listed release reached the USER")
  assert.match(pre("0.2.0", "0.2.0-rc.1").sys, STRAY, "a release copy newer than the listed prerelease must stay loud")
})

// Round 5: the exemption needs the newer element's dir to exist: when it is gone no update is in progress and list and cache really disagree.
test("STRAY CACHE COPY: a listed newer version whose installPath no longer exists does not exempt an old cache copy", () => {
  const STRAY = /a plugin cache copy that no entry of 3-pillars-tasks-management in \S*installed_plugins\.json names/
  const s = mkEnv()
  const root = mkRoot("0.1.0", path.join(s.cfg, "plugins", "cache", "test-market", SELF, "0.1.0"))
  setEnabled(s, { [KEY]: true })
  setList(s, { [KEY]: [{ scope: "user", version: "0.2.0", installPath: path.join(s.home, "gone") }] })
  const o = run(s, root)
  assert.ok(rulesDirMissing(s), "the user dir was written")
  assert.match(o.sys, STRAY, "a newer version whose dir is gone silenced the notice")
})

// Round 5: only versions of this copy's own key (<plugin>@<marketplace of the cache path>) are comparable.
test("STRAY CACHE COPY: a newer version under a DIFFERENT marketplace key does not exempt an unlisted cache copy; the same version under its own key does", () => {
  const STRAY = /a plugin cache copy that no entry of 3-pillars-tasks-management in \S*installed_plugins\.json names/
  const other = mkRoot("0.1.0")
  const newer = mkRoot("0.2.0")
  const s = mkEnv()
  const root = mkRoot("0.1.0", path.join(s.cfg, "plugins", "cache", "test-market", SELF, "0.1.0"))
  setEnabled(s, { [KEY]: true, [KEY2]: true })
  setList(s, { [KEY]: [{ scope: "user", version: "0.1.0", installPath: other }], [KEY2]: [{ scope: "user", version: "0.2.0", installPath: newer }] })
  assert.match(run(s, root).sys, STRAY, "a newer version of another marketplace silenced the notice")
  // Control: the same newer element under this copy's own key is the old-session case and stays quiet.
  fs.rmSync(path.join(s.data, ".rules-install-stray-cache-copy.json"))
  setList(s, { [KEY]: [{ scope: "user", version: "0.2.0", installPath: newer }], [KEY2]: [{ scope: "user", version: "0.1.0", installPath: other }] })
  assert.equal(run(s, root).sys, "", "the control run was loud: the test would prove nothing")
})

// Round 4: the stray record must not outlive the state it announced (same lesson as the janitor-gate record, round 4 I6).
test("STRAY CACHE COPY is told again at the SAME plugin version after a run where the copy was self, and after a run where it was present and not stray", () => {
  const STRAY = /a plugin cache copy that no entry of 3-pillars-tasks-management in \S*installed_plugins\.json names/
  const RECORD = ".rules-install-stray-cache-copy.json"
  const other = mkRoot()
  const s = mkEnv()
  const root = mkRoot("0.1.0", path.join(s.cfg, "plugins", "cache", "test-market", SELF, "0.1.0"))
  setEnabled(s, { [KEY]: true })
  const stray = () => setList(s, { [KEY]: entry(s, "user", other) })
  stray()
  assert.match(run(s, root).sys, STRAY, "first stray session")
  assert.equal(run(s, root).sys, "", "told the USER twice at one version")
  assert.ok(fs.existsSync(path.join(s.data, RECORD)), "the record was not written")
  // the list is fixed: this copy is the user-scope install (a self run)
  setList(s, { [KEY]: entry(s, "user", root) })
  run(s, root)
  assert.ok(!fs.existsSync(path.join(s.data, RECORD)), "a self run left the stray record")
  stray()
  assert.match(run(s, root).sys, STRAY, "the second stray state at the same version was not announced")
  // present and not stray: this root is the installPath of a project element, the user element is elsewhere
  setList(s, { [KEY]: [...entry(s, "project", root), ...entry(s, "user", other)] })
  assert.equal(run(s, root).sys, "")
  assert.ok(!fs.existsSync(path.join(s.data, RECORD)), "a present, not stray run left the stray record")
  stray()
  assert.match(run(s, root).sys, STRAY, "the third stray state at the same version was not announced")
  // round 5: ABSENT is decided too (no user-scope entry at all), so it drops the record as well
  setList(s, { [KEY]: entry(s, "project", root) })
  assert.equal(run(s, root).sys, "", "an ABSENT plugin reached the USER")
  assert.ok(!fs.existsSync(path.join(s.data, RECORD)), "an ABSENT run left the stray record")
  stray()
  assert.match(run(s, root).sys, STRAY, "the fourth stray state at the same version was not announced")
})
test("schema version 2.0 is read by JSON.parse as the number 2 and accepted (the janitor was asked to accept it too)", () => {
  const s = mkEnv()
  const raw = `{"version": 2.0, "plugins": ${JSON.stringify({ [KEY]: entry(s, "user") })}}`
  assert.ok(raw.includes("2.0"))
  fs.writeFileSync(listFile(s), raw)
  setEnabled(s, { [KEY]: true })
  run(s)
  assert.deepEqual(rulesWritten(s).sort(), RULES)
})
