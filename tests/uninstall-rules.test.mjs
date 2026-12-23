// TRDD-GPKCJ7PG: scripts/uninstall-rules.mjs (the /3p-uninstall-rules command), against migration plan section 4,
// Uninstall. WHY: it is the one place this plugin deletes files in ~/.claude/rules, so it must remove only its own
// marked copies, never lose a USER edit (backup read back byte-identical first) and never touch the D7 files.
// Temp HOME and DATA dirs only; every child process has a timeout. THREEP_INSTALLER / THREEP_UNINSTALLER /
// THREEP_UNINSTALL_LAUNCHER may point at other copies (used to see each assertion fail on a neutered copy).
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import crypto from "node:crypto"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const INSTALLER = process.env.THREEP_INSTALLER || path.join(REPO, "scripts", "install-rules.mjs")
// install-rules.mjs is a module with no program entry (TRDD-ZIJRB96K): the setups call install() in-process with an env object.
const { install } = await import(pathToFileURL(INSTALLER).href)
const UNINSTALLER = process.env.THREEP_UNINSTALLER || path.join(REPO, "scripts", "uninstall-rules.mjs")
const UNLAUNCHER = process.env.THREEP_UNINSTALL_LAUNCHER || path.join(REPO, "scripts", "uninstall-rules.sh")
const RULES = ["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"]
const REFS = ["prrd-design-rules-full.md", "trdd-design-tasks-full.md", "universal-kanban-3p300-columns.md"]
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex")
// WHY (issue 52): remove every folder this file made, also when a test fails; they used to pile up in the temp folder.
const madeDirs = []
const tmp = (l) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), `3p-uninst-${l}-`)); madeDirs.push(dir); return dir }
after(() => { for (const dir of madeDirs) fs.rmSync(dir, { recursive: true, force: true }) })
const rulesDir = (home) => path.join(home, ".claude", "rules")
const baks = (dir) => fs.readdirSync(dir).filter((f) => f.includes(".bak"))

function installed() {
  const home = tmp("home")
  // A user-scope entry of this plugin at the plugin root, enabled in settings.json: the installer's presence gate and self check write no rule without them.
  fs.mkdirSync(path.join(home, ".claude", "plugins"), { recursive: true })
  fs.writeFileSync(path.join(home, ".claude", "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "3-pillars-tasks-management@test-market": [{ scope: "user", version: "0.1.0", installPath: REPO }] } }))
  fs.writeFileSync(path.join(home, ".claude", "settings.json"), JSON.stringify({ enabledPlugins: { "3-pillars-tasks-management@test-market": true } }))
  const data = path.join(home, ".claude", "plugins", "data", "3p")
  install({ HOME: home, CLAUDE_PLUGIN_ROOT: REPO, CLAUDE_PLUGIN_DATA: data })
  for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(home), f)), "setup: install failed")
  return { home, data }
}

function uninstall(home, { data, args = [], env: extra = {} } = {}) {
  const env = { PATH: process.env.PATH, HOME: home, ...extra }
  if (data) env.CLAUDE_PLUGIN_DATA = data
  return spawnSync(process.execPath, [UNINSTALLER, ...args], { env, encoding: "utf8", timeout: 20000 })
}

test("unedited copies are removed without a backup, references found through the rule pointers alone", () => {
  const { home, data } = installed()
  const r = uninstall(home) // no CLAUDE_PLUGIN_DATA: the DATA dir comes from the rules
  assert.equal(r.status, 0, r.stdout)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(rulesDir(home), f)), `${f} not removed`)
  for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${f} not removed`)
  assert.deepEqual(baks(rulesDir(home)), [], "an unedited copy was backed up")
  assert.match(r.stdout, /removed .*universal-kanban\.md/)
})

test("references are found through CLAUDE_PLUGIN_DATA or --data-dir when no rule names them", () => {
  for (const mode of ["env", "arg"]) {
    const { home, data } = installed()
    for (const f of RULES) fs.writeFileSync(path.join(rulesDir(home), f), "# user\n") // rules gone: nothing names DATA
    const r = mode === "env" ? uninstall(home, { data }) : uninstall(home, { args: ["--data-dir", data] })
    assert.equal(r.status, 0)
    for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${mode}: ${f} not removed`)
    for (const f of RULES) assert.equal(fs.readFileSync(path.join(rulesDir(home), f), "utf8"), "# user\n", "an unmarked file was touched")
  }
})

test("an edited copy is backed up byte-identical before removal, and the output names the backup", () => {
  const { home } = installed()
  const f = path.join(rulesDir(home), "trdd-design-tasks.md")
  const edited = Buffer.from(fs.readFileSync(f, "utf8") + "\nmy edit\r\n")
  fs.writeFileSync(f, edited)
  const r = uninstall(home)
  assert.equal(r.status, 0)
  assert.ok(!fs.existsSync(f))
  const b = baks(rulesDir(home))
  assert.equal(b.length, 1)
  assert.match(b[0], /^trdd-design-tasks\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.ok(fs.readFileSync(path.join(rulesDir(home), b[0])).equals(edited), "backup is not byte-identical")
  assert.ok(r.stdout.includes(b[0]))
})

test("a marker without a hash counts as edited and is backed up", () => {
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const f = path.join(rulesDir(home), "universal-kanban.md")
  const bytes = Buffer.from("<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 -->\n# x\n")
  fs.writeFileSync(f, bytes)
  assert.equal(uninstall(home).status, 0)
  assert.ok(!fs.existsSync(f))
  const b = baks(rulesDir(home))
  assert.equal(b.length, 1)
  assert.ok(fs.readFileSync(path.join(rulesDir(home), b[0])).equals(bytes))
})

test("files without this plugin marker, janitor copies and the D7 files are never touched", () => {
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const keep = {
    "trdd-design-tasks.md": "<!-- ai-maestro-janitor:rule-stamp version=3.8.13 -->\n# janitor\n",
    "my-rule.md": "# mine\n<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 -->\n",
    "governance-trdd-kanban.md": "<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=" + sha(Buffer.from("# g\n")) + " -->\n# g\n",
    "trdd-read-whole-card.md": "# card\n",
  }
  for (const [n, t] of Object.entries(keep)) fs.writeFileSync(path.join(rulesDir(home), n), t)
  const r = uninstall(home)
  assert.equal(r.status, 0)
  for (const [n, t] of Object.entries(keep)) assert.equal(fs.readFileSync(path.join(rulesDir(home), n), "utf8"), t, `${n} touched`)
  assert.match(r.stdout, /nothing removed/)
})

test("a failed backup leaves the edited file in place and exits 1", (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip("root ignores directory permissions")
  const { home } = installed()
  const f = path.join(rulesDir(home), "prrd-design-rules.md")
  const edited = Buffer.from(fs.readFileSync(f, "utf8") + "\nedit\n")
  fs.writeFileSync(f, edited)
  fs.chmodSync(rulesDir(home), 0o555)
  let r
  try { r = uninstall(home) } finally { fs.chmodSync(rulesDir(home), 0o755) }
  assert.equal(r.status, 1)
  assert.ok(fs.readFileSync(f).equals(edited), "the edited file was lost")
  assert.match(r.stdout, /KEPT .*prrd-design-rules\.md/)
})

test("a backup that cannot be created keeps the edited file even though it could be removed", () => {
  // A 240-byte name is valid, but <name>.bak-<ts> exceeds the 255-byte name limit: only the backup fails.
  const home = tmp("home")
  fs.mkdirSync(rulesDir(home), { recursive: true })
  const f = path.join(rulesDir(home), "x".repeat(237) + ".md")
  const bytes = Buffer.from("<!-- 3-pillars-tasks-management:installed-rule version=0.1.0 sha256=" + "0".repeat(64) + " -->\n# edited\n")
  fs.writeFileSync(f, bytes)
  const r = uninstall(home)
  assert.equal(r.status, 1)
  assert.ok(fs.existsSync(f) && fs.readFileSync(f).equals(bytes), "an edit was deleted after a failed backup")
  assert.match(r.stdout, /KEPT /)
})

// Round 2 R4: /3p-uninstall-rules runs scripts/uninstall-rules.sh, which finds Node the way the installer does. Spawned as
// /bin/bash with PATH=/usr/bin:/bin (no node there), so only the launcher discovery can reach a Node.
// THREEP_NODE_CANDIDATES="" empties the fixed absolute candidates (/opt/homebrew/..., /usr/local/...), which a host may have.
function launch(home, nvmDir) {
  const env = { PATH: "/usr/bin:/bin", HOME: home, NVM_DIR: nvmDir, THREEP_NODE_CANDIDATES: "" }
  return spawnSync("/bin/bash", [UNLAUNCHER], { env, encoding: "utf8", timeout: 20000 })
}

test("the uninstall launcher runs the uninstaller with a Node found only by discovery (nvm), PATH holding none", () => {
  const { home, data } = installed()
  const nvm = tmp("nvm")
  fs.mkdirSync(path.join(nvm, "versions", "node", "v22.0.0", "bin"), { recursive: true })
  fs.symlinkSync(process.execPath, path.join(nvm, "versions", "node", "v22.0.0", "bin", "node"))
  const r = launch(home, nvm)
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(rulesDir(home), f)), `${f} not removed through the launcher`)
  for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${f} not removed through the launcher`)
  assert.match(r.stdout, /removed .*universal-kanban\.md/)
})

test("the uninstall launcher says clearly that no Node was found, removes nothing and exits 1", () => {
  const { home } = installed()
  const r = launch(home, tmp("empty-nvm"))
  assert.equal(r.status, 1)
  assert.match(r.stdout, /no Node >= 18 found.*nothing was removed/)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(home), f)), `${f} removed although no Node was found`)
})

test("the /3p-uninstall-rules command runs the launcher, not bare node", () => {
  const t = fs.readFileSync(path.join(REPO, "commands", "3p-uninstall-rules.md"), "utf8")
  assert.ok(t.includes("bash \"${CLAUDE_PLUGIN_ROOT}/scripts/uninstall-rules.sh\""), "the command does not call the launcher")
  assert.ok(!/^node /m.test(t), "the command still calls bare node")
})


// Round 4 I7: with the rules gone (or unmarked) nothing names the DATA dir, and a slash command may not see CLAUDE_PLUGIN_DATA,
// so the references of every <plugin>-<marketplace> dir under <config dir>/plugins/data must be found by the directory
// alone. The config dir is decided by CLAUDE_CONFIG_DIR: a decoy marked copy under the OTHER config dir, and one in a
// differently named data dir, must stay.
test("references are discovered under <config dir>/plugins/data/3-pillars-tasks-management-*, with CLAUDE_CONFIG_DIR set and unset", () => {
  for (const mode of ["unset", "set"]) {
    const home = tmp("home")
    const cfgRel = mode === "set" ? "cfg" : ".claude"
    const cfg = path.join(home, cfgRel)
    const instEnv = { PATH: process.env.PATH, HOME: home, CLAUDE_PLUGIN_ROOT: REPO }
    if (mode === "set") instEnv.CLAUDE_CONFIG_DIR = "~/cfg"
    fs.mkdirSync(path.join(cfg, "plugins"), { recursive: true })
    fs.writeFileSync(path.join(cfg, "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "3-pillars-tasks-management@test-market": [{ scope: "user", version: "0.1.0", installPath: REPO }] } }))
    fs.writeFileSync(path.join(cfg, "settings.json"), JSON.stringify({ enabledPlugins: { "3-pillars-tasks-management@test-market": true } }))
    const data = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-market")
    install({ ...instEnv, CLAUDE_PLUGIN_DATA: data })
    for (const f of REFS) assert.ok(fs.existsSync(path.join(data, "rules-reference", f)), `${mode}: setup: ${f} not installed`)
    // decoys: a marked copy in a differently named data dir, and (set mode) one under the default config dir
    const decoys = [path.join(cfg, "plugins", "data", "other-plugin-market", "rules-reference", REFS[0])]
    if (mode === "set") decoys.push(path.join(home, ".claude", "plugins", "data", "3-pillars-tasks-management-default", "rules-reference", REFS[0]))
    for (const d of decoys) { fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(data, "rules-reference", REFS[0]), d) }
    for (const f of RULES) fs.writeFileSync(path.join(cfg, "rules", f), "# user\n") // nothing names the data dir any more
    const u = uninstall(home, { env: mode === "set" ? { CLAUDE_CONFIG_DIR: "~/cfg" } : {} }) // no CLAUDE_PLUGIN_DATA, no --data-dir
    assert.equal(u.status, 0, u.stdout)
    for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${mode}: ${f} not discovered under the config dir`)
    for (const d of decoys) assert.ok(fs.existsSync(d), `${mode}: ${d} was removed`)
    for (const f of RULES) assert.equal(fs.readFileSync(path.join(cfg, "rules", f), "utf8"), "# user\n", `${mode}: an unmarked file was touched`)
  }
})
// Round 3 I1: an install under CLAUDE_CONFIG_DIR must be found and removed by an uninstall under it, and an uninstall
// without it must look in <HOME>/.claude only (it leaves the moved copies alone), so the variable is what decides.
test("the uninstaller reads the rules from CLAUDE_CONFIG_DIR when it is set, else from <HOME>/.claude", () => {
  const home = tmp("home")
  const cfg = path.join(home, "cfg")
  fs.mkdirSync(path.join(cfg, "plugins"), { recursive: true })
  fs.writeFileSync(path.join(cfg, "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "3-pillars-tasks-management@test-market": [{ scope: "user", version: "0.1.0", installPath: REPO }] } }))
  fs.writeFileSync(path.join(cfg, "settings.json"), JSON.stringify({ enabledPlugins: { "3-pillars-tasks-management@test-market": true } }))
  const data = path.join(home, "data")
  const env = { HOME: home, CLAUDE_PLUGIN_ROOT: REPO, CLAUDE_PLUGIN_DATA: data, CLAUDE_CONFIG_DIR: "~/cfg" }
  install(env)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(cfg, "rules", f)), "setup: install under CLAUDE_CONFIG_DIR failed")
  assert.equal(uninstall(home).status, 0)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(cfg, "rules", f)), `${f}: an uninstall without CLAUDE_CONFIG_DIR reached the config dir`)
  const u = spawnSync(process.execPath, [UNINSTALLER], { env: { PATH: process.env.PATH, HOME: home, CLAUDE_CONFIG_DIR: "~/cfg" }, encoding: "utf8", timeout: 20000 })
  assert.equal(u.status, 0, u.stdout)
  for (const f of RULES) assert.ok(!fs.existsSync(path.join(cfg, "rules", f)), `${f} not removed from the config dir`)
  for (const f of REFS) assert.ok(!fs.existsSync(path.join(data, "rules-reference", f)), `${f} not removed through the rule pointers`)
})

// WHY: with the installer's presence gate a host can hold a plugin whose installer never made <config dir>/rules (project
// scope, disabled, not yet told); an uninstall there must find nothing, say so and exit 0, not throw on ENOENT.
test("an uninstall on a config dir with no rules dir at all exits 0 and creates nothing", () => {
  const home = tmp("home")
  fs.mkdirSync(path.join(home, ".claude"), { recursive: true })
  const u = uninstall(home)
  assert.equal(u.status, 0, `${u.stdout}${u.stderr}`)
  assert.ok(!fs.existsSync(rulesDir(home)), "the uninstaller created a rules dir")
  assert.deepEqual(fs.readdirSync(path.join(home, ".claude")), [], "the uninstaller wrote into the config dir")
})

// TRDD-3I061UTB: an unreadable rules folder or marked file used to be skipped with no line and exit 0, so a run could say
// nothing was removed while marked copies stayed. Every listing or read error other than ENOENT must print a line and exit 1.
test("an unreadable rules folder prints a could-not-list line and exits 1", (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip("root ignores directory permissions")
  const { home } = installed()
  fs.chmodSync(rulesDir(home), 0o000)
  let r
  try { r = uninstall(home) } finally { fs.chmodSync(rulesDir(home), 0o755) }
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /could not list .*rules \(EACCES\)/)
  for (const f of RULES) assert.ok(fs.existsSync(path.join(rulesDir(home), f)), `${f} removed from an unreadable folder`)
})

test("an unreadable marked file prints a could-not-read line and exits 1", (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip("root ignores file permissions")
  const { home } = installed()
  const f = path.join(rulesDir(home), "prrd-design-rules.md")
  fs.chmodSync(f, 0o000)
  let r
  try { r = uninstall(home) } finally { fs.chmodSync(f, 0o644) }
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /could not read .*prrd-design-rules\.md \(EACCES\)/)
  assert.ok(fs.existsSync(f), "the unreadable file was removed")
})

test("an unreadable rules-reference folder prints a could-not-list line and exits 1", (t) => {
  if (process.getuid && process.getuid() === 0) return t.skip("root ignores directory permissions")
  const { home, data } = installed()
  const refDir = path.join(data, "rules-reference")
  fs.chmodSync(refDir, 0o000)
  let r
  try { r = uninstall(home) } finally { fs.chmodSync(refDir, 0o755) }
  assert.equal(r.status, 1, r.stdout)
  assert.match(r.stdout, /could not list .*rules-reference \(EACCES\)/)
  for (const f of REFS) assert.ok(fs.existsSync(path.join(refDir, f)), `${f} removed from an unreadable folder`)
})
