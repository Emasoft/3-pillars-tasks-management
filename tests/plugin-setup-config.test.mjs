// TRDD-P0F9IGRW increment 5a: setup.config.json, the declarative config of the plugin-setup mod (hooks/plugin-setup/
// logic.ts), checked against this plugin's own facts, and the texts the mod writes checked against the scripts it
// replaces. WHY: the mod trusts its config. A bundle, a package, a stamp name or a marker that drifted from what the
// build, the retired scripts/ensure-deps.sh (an older copy of the plugin still runs it), scripts/install-rules.mjs,
// scripts/uninstall-rules.mjs and the bin/ launchers use would make the mod name a bundle as missing or reinstall on
// every session, refuse every installed rule, or leave shims nobody can remove.
// The logic file is imported as TypeScript (Node 22.18 or later strips the types; it imports nothing itself). The cksum
// and executable-bit checks need POSIX, so they skip on win32 (increment 6 adds a Windows lane).
import { test as nodeTest } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href)
// WHY the skip: package.json engines allows Node 22.0, and only a Node that strips TypeScript types (Node 22.18 or later,
// where process.features.typescript is "strip") can import the logic file. On an older Node in range every test below
// is skipped with this reason, instead of the file failing at its import.
const NO_TS = process.features.typescript ? false : `Node ${process.version} does not strip TypeScript types (process.features.typescript is ${process.features.typescript}); Node 22.18 or later does by default`
const test = (name, opts, fn) => (fn === undefined ? nodeTest(name, { skip: NO_TS }, opts) : nodeTest(name, { ...opts, skip: NO_TS || opts.skip }, fn))
const L = NO_TS ? null : await load("hooks/plugin-setup/logic.ts")
const IR = await load("scripts/install-rules.mjs")
const BO = await load("scripts/build-options.mjs")
const ENTRY = await load("bin/trddgrep.mjs")
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8")
const RAW = JSON.parse(read("setup.config.json"))
const parsed = NO_TS ? null : L.parseConfig(RAW)
const CONFIG = parsed?.ok ? parsed.config : null
const posix = process.platform !== "win32"

test("setup.config.json parses with no error, as the plugin's own name", () => {
  assert.deepEqual(parsed, { ok: true, config: RAW })
  assert.equal(CONFIG.plugin, JSON.parse(read(".claude-plugin/plugin.json")).name)
  assert.equal(CONFIG.plugin, IR.PLUGIN)
})

test("the bundles of every platform are the ones scripts/build-options.mjs builds, and each is tracked in the repo", () => {
  const built = [...BO.tools, BO.library].map((t) => `${BO.bundleRel}/${t}.mjs`).sort()
  assert.deepEqual(CONFIG.bundles, { "*": built })
  for (const b of built) assert.ok(fs.statSync(path.join(ROOT, b)).size > 0, b)
})

// WHY (TRDD-0IKZJBOO): a session start builds nothing, and the line for a bundle that is not there names
// /<plugin>:<rebuildSkill> for somebody who changed src/. That skill must exist under that name, or the line would send
// the person to a command that is not there; it runs scripts/build_tools.py, which stays for that person.
test("the rebuild skill the config names is a skill of this plugin, under that name, and it runs scripts/build_tools.py", () => {
  assert.equal(CONFIG.rebuildSkill, "rebuild-binaries")
  const skill = read(path.join("skills", CONFIG.rebuildSkill, "SKILL.md"))
  assert.match(skill, new RegExp(`^---\\n(?:[^\\n]*\\n)*?name: ${CONFIG.rebuildSkill}\\n(?:[^\\n]*\\n)*?---\\n`))
  assert.ok(skill.includes('python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py"'), "the skill runs the build script")
  assert.ok(fs.statSync(path.join(ROOT, "scripts", "build_tools.py")).isFile())
})

// WHY deps null (TRDD-XIVKGKWM): the index uses the built-in node:sqlite, so the plugin installs no package into its DATA dir.
// With deps null the mod decides "none" before it reads package.json (hooks/plugin-setup/register.ts runDeps), so a runtime
// dependency added back to package.json would never be installed; this test reads the manifest with the mod's own reader to
// catch that. The reverse, a package the config declares and package.json does not list, makes depsDecision refuse on every
// session (hooks/plugin-setup/logic.ts). Kept from the retired stamps test (TRDD-P0F9IGRW 5d): an older copy of the plugin on
// the same DATA dir may still run scripts/ensure-deps.sh at its own session start, which installs better-sqlite3 there under
// the stamps .node-abi and .src-version and the lock dir .install.lock (stale after 10 minutes, waited for 60 seconds; git show
// b22ef11:scripts/ensure-deps.sh). The one-time cleanup of increment 3 must allow for that copy.
test("the plugin declares no extra dependencies, and package.json lists none for the mod to install", () => {
  assert.equal(CONFIG.deps, null)
  assert.deepEqual(L.manifestDepNames(read("package.json")), [])
})

// WHY (TRDD-P0F9IGRW 5d): the plugin-setup mod, which hooks/index.ts starts, replaced the SessionStart command hooks
// scripts/ensure-deps.sh and scripts/install-rules.sh. A command hook added back would install a second time, beside the
// mod and under its own locks.
test("hooks.json lists the one hooks module and no SessionStart command hook", () => {
  const hooks = JSON.parse(read("hooks/hooks.json"))
  assert.deepEqual(hooks.modules, ["./index.ts"])
  assert.equal(hooks.hooks?.SessionStart, undefined)
})

test("a shim the mod writes is read by install-rules.mjs (and so the uninstaller), and one install-rules.mjs wrote is read by the mod", () => {
  const ours = L.shimText(CONFIG, "darwin", { root: "/r o's", name: "trddgrep", version: "0.1.0", data: "/h/d" })
  const theirs = IR.shimText("/r o's", "trddgrep", "0.1.0")
  assert.deepEqual(IR.parseShim(Buffer.from(ours)), { version: "0.1.0", root: "/r o's" })
  assert.deepEqual(L.parseShim(CONFIG, new Uint8Array(Buffer.from(theirs))), { version: "0.1.0", root: "/r o's" })
  // Only the comment that names the writer differs: the launcher path, guard and exec are identical.
  const a = ours.split("\n")
  const b = theirs.split("\n")
  assert.equal(a.length, b.length)
  assert.deepEqual(a.filter((_, i) => i !== 3), b.filter((_, i) => i !== 3))
})

test("a rule the mod writes carries the marker install-rules.mjs and the uninstaller read, with the sha256 they compute", async () => {
  const tokens = L.tokenValues(CONFIG, "darwin", "/h/d", "/h")
  const r = await L.renderRule(CONFIG, "\uFEFFsee {{3P_DATA_DIR}}/rules-reference/x.md, run {{3P_BIN_DIR}}/trddgrep\n", "0.1.0", tokens)
  assert.equal(r.ok, true)
  const own = IR.parseOwnMarker(Buffer.from(r.bytes))
  assert.equal(own.version, "0.1.0")
  assert.equal(own.hash, IR.sha(own.body))
  assert.equal(own.body.toString("utf8"), "see ~/d/rules-reference/x.md, run /h/d/bin/trddgrep\n")
  assert.deepEqual(IR.namedDataDirs(own.body.toString("utf8")), L.namedDataDirs(CONFIG, own.body.toString("utf8")))
  const body = Buffer.from("body\n")
  const theirs = Buffer.concat([Buffer.from(`<!-- ${IR.PLUGIN}:installed-rule version=0.1.0 sha256=${IR.sha(body)} -->\n`), body])
  assert.ok(IR.MARKER_RE.test(theirs.toString("utf8").split("\n")[0]))
  assert.deepEqual(L.parseRuleMarker(CONFIG, new Uint8Array(theirs)), { version: "0.1.0", hash: IR.sha(body), body: new Uint8Array(body) })
})

test("the rule groups and tokens are the destinations and tokens of install-rules.mjs", () => {
  assert.deepEqual(L.ruleTargets(CONFIG, "darwin", { root: "/r", data: "/h/d", configDir: "/h/.claude" }), [
    { from: "/r/rules/references", dest: "/h/d/rules-reference", shared: false },
    { from: "/r/rules", dest: "/h/.claude/rules", shared: true },
  ])
  for (const g of CONFIG.rules.groups) assert.ok(L.ruleFiles(fs.readdirSync(path.join(ROOT, g.from))).length > 0, g.from)
  for (const [data, home] of [["/h/d", "/h"], ["/x/d", "/h"], ["/h", "/h"]]) assert.equal(L.shownDataDir("darwin", data, home), IR.shownDataDir(data, home))
  assert.deepEqual(Object.keys(CONFIG.rules.tokens).sort(), ["3P_BIN_DIR", "3P_DATA_DIR"])
})

test("semver is read and ordered as install-rules.mjs reads and orders it", () => {
  const vs = ["0.1.0", "v0.1.0", "0.1.0-beta", "0.1.0-beta.2", "0.1.0-beta.10", "0.1.0-alpha", "0.10.0", "0.9.0", "1.0.0+b", "0.1", "x"]
  for (const v of vs) assert.deepEqual(L.parseSemver(v), IR.parseSemver(v), v)
  const ok = vs.map((v) => IR.parseSemver(v)).filter((s) => s !== null)
  for (const a of ok) for (const b of ok) assert.equal(L.cmpSemver(a, b), IR.cmpSemver(a, b), `${a} ${b}`)
})

test("the shipped config selects the executable launchers of bin/ and opts out of any shim DATA export", { skip: !posix && "needs POSIX file modes" }, () => {
  const bin = path.join(ROOT, CONFIG.shims.from)
  const entries = fs.readdirSync(bin).map((name) => {
    const st = fs.statSync(path.join(bin, name))
    return { name, isFile: st.isFile(), executable: (st.mode & 0o111) !== 0 }
  })
  assert.deepEqual(L.shimTools(entries), ["kanbangrep", "prrdgrep", "realtime-kanban", "specgrep", "trddgrep"])
  assert.equal(CONFIG.shims.dir, "bin")
  assert.equal(CONFIG.shims.dataDirEnv, undefined)
})

test("the Node probe, the fixed candidates, the fnm question and the Node range are the ones of bin/trddgrep.mjs and scripts/find-node.sh, and the range that of package.json engines.node", () => {
  assert.equal(L.NODE_PROBE, ENTRY.PROBE)
  assert.deepEqual(L.POSIX_NODE_CANDIDATES, ENTRY.POSIX_CANDIDATES)
  assert.ok(read("scripts/find-node.sh").includes(`list="\${THREEP_NODE_CANDIDATES-${L.POSIX_NODE_CANDIDATES.join(":")}}"`), "the fixed list of find-node.sh")
  assert.deepEqual(L.fnmArgs(26), ["exec", "--using=26", "node", "-p", "process.execPath"])
  assert.ok(read("bin/trddgrep.mjs").includes('spawnSync(fnm, ["exec", `--using=${major}`, "node", "-p", "process.execPath"]'), "the fnm question of bin/trddgrep.mjs")
  // WHY three sources (TRDD-XIVKGKWM): with setup.config.json deps null, the setup config holds no Node range. scripts/find-node.sh,
  // bin/trddgrep.mjs and package.json engines.node each hold one (scripts/build_tools.py engine_range reads engines.node, in the
  // form matched here), and a range changed in one but not the others would let one entry run a Node another refuses.
  const sh = read("scripts/find-node.sh")
  const findNode = [Number(/^NATIVE_MIN=(\d+)$/m.exec(sh)[1]), Number(/^NATIVE_MAX=(\d+)$/m.exec(sh)[1])]
  const engines = /^>=(\d+)(?:\.\d+){0,2}\s+<(\d+)(?:\.0){0,2}$/.exec(JSON.parse(read("package.json")).engines.node.trim())
  assert.ok(engines, "engines.node has the form >=A[.x[.y]] <B[.0[.0]] that scripts/build_tools.py engine_range reads")
  assert.deepEqual([ENTRY.NATIVE_MIN, ENTRY.NATIVE_MAX], findNode)
  assert.deepEqual([Number(engines[1]), Number(engines[2]) - 1], findNode)
  const r = spawnSync(process.execPath, ["-p", L.NODE_PROBE], { encoding: "utf8", timeout: 60000 })
  assert.equal(r.status, 0, r.stderr)
  assert.deepEqual(L.parseProbe(process.execPath, r.stdout), { path: process.execPath, major: Number(process.versions.node.split(".")[0]), abi: process.versions.modules })
})
