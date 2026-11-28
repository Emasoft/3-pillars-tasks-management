// TRDD-P0F9IGRW increment 5a: setup.config.json, the declarative config of the plugin-setup mod (hooks/plugin-setup/
// logic.ts), checked against this plugin's own facts, and the texts the mod writes checked against the scripts it
// replaces. WHY: the mod trusts its config. A bundle, a package, a stamp name or a marker that drifted from what the
// build, the retired scripts/ensure-deps.sh (an older copy of the plugin still runs it), scripts/install-rules.mjs,
// scripts/uninstall-rules.mjs and the bin/ launchers use would make the mod rebuild or reinstall on every session, refuse
// every installed rule, or leave shims nobody can remove.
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

test("the build is scripts/build_tools.py with no argument", () => {
  assert.deepEqual(CONFIG.build, { script: "scripts/build_tools.py", args: [] })
  assert.ok(fs.statSync(path.join(ROOT, CONFIG.build.script)).isFile())
})

test("the extra dependencies are exactly the dependencies of package.json, in its range of Node majors", () => {
  assert.deepEqual(CONFIG.deps.manifests, ["package.json", "package-lock.json"])
  for (const m of CONFIG.deps.manifests) assert.ok(fs.statSync(path.join(ROOT, m)).isFile(), m)
  assert.deepEqual(CONFIG.deps.packages.map((p) => p.name), Object.keys(JSON.parse(read("package.json")).dependencies).sort())
  const sh = read("scripts/find-node.sh")
  assert.deepEqual(CONFIG.deps.node, { min: Number(/^NATIVE_MIN=(\d+)$/m.exec(sh)[1]), max: Number(/^NATIVE_MAX=(\d+)$/m.exec(sh)[1]) })
})

// WHY (TRDD-P0F9IGRW 5d): the plugin-setup mod, which hooks/index.ts starts, replaced the SessionStart command hooks
// scripts/ensure-deps.sh and scripts/install-rules.sh. A command hook added back would install a second time, beside the
// mod and under its own locks.
test("hooks.json lists the one hooks module and no SessionStart command hook", () => {
  const hooks = JSON.parse(read("hooks/hooks.json"))
  assert.deepEqual(hooks.modules, ["./index.ts"])
  assert.equal(hooks.hooks?.SessionStart, undefined)
})

// WHY written out (TRDD-P0F9IGRW 5d): scripts/ensure-deps.sh, which the deps function replaces, no longer runs at this
// plugin's session start, but an older copy of the plugin on the same DATA dir still runs it at its own. The two must keep
// one ABI stamp, one manifest stamp and one install lock with the same staleness and wait, and run the same steps, or
// each would reinstall what the other installed, or both would install at once. These are the values the script used
// (git show b22ef11:scripts/ensure-deps.sh: the stamps, `find "$LOCK" -mmin +10`, `[ "$waited" -lt 60 ]`, and the two
// npm commands).
test("the stamps, the lock and the steps are the ones the retired scripts/ensure-deps.sh used, and the module check and the ABI stamp the ones bin/<tool>.mjs reads", () => {
  // WHY the launchers and not a literal (TRDD-WSHCK9GS): the stamp name is read by the three bash launchers (`$DATA/<stamp>`) and the
  // three node entries (path.join(data, "<stamp>")); a literal here would pass while a launcher kept the old name.
  const stamp = CONFIG.deps.abiStamp
  for (const tool of ["trddgrep", "prrdgrep", "specgrep"]) {
    assert.ok(read(`bin/${tool}`).includes(`"$DATA/${stamp}"`), `bin/${tool} reads $DATA/${stamp}`)
    assert.ok(read(`bin/${tool}.mjs`).includes(`path.join(data, "${stamp}")`), `bin/${tool}.mjs reads ${stamp} from the data dir`)
  }
  assert.equal(CONFIG.deps.lockStamp, ".src-version")
  assert.deepEqual(CONFIG.deps.lock, { dir: ".install.lock", staleMs: 10 * 60 * 1000, waitMs: 60 * 1000 })
  assert.deepEqual(CONFIG.deps.steps, [
    { argv: ["npm", "ci", "--omit=dev", "--silent"], cwd: "." },
    { argv: ["npm", "run", "install", "--silent"], cwd: "node_modules/better-sqlite3" },
  ])
  assert.equal(ENTRY.nativeBinary("/d"), `/d/${CONFIG.deps.packages[0].check}`)
  const stampDir = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "3p-setup-stamp-"))
  try {
    fs.writeFileSync(path.join(stampDir, CONFIG.deps.abiStamp), "147\n")
    assert.equal(ENTRY.readStamp(stampDir), L.stampValue("147\n"), "the launcher entry reads the ABI stamp the mod writes")
  } finally {
    fs.rmSync(stampDir, { recursive: true, force: true })
  }
})

test("manifestStamp of the shipped manifests is what `cat package.json package-lock.json | cksum` prints", { skip: !posix && "needs a POSIX cksum" }, () => {
  const files = CONFIG.deps.manifests.map((m) => path.join(ROOT, m))
  const r = spawnSync("/bin/sh", ["-c", 'cat "$1" "$2" | cksum', "sh", ...files], { encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(L.manifestStamp(files.map((f) => new Uint8Array(fs.readFileSync(f)))), r.stdout.trim())
})

test("a shim the mod writes is read by install-rules.mjs (and so the uninstaller), and one install-rules.mjs wrote is read by the mod", () => {
  const ours = L.shimText(CONFIG, "darwin", { root: "/r o's", name: "trddgrep", version: "0.1.0", data: "/h/d" })
  const theirs = IR.shimText("/r o's", "trddgrep", "0.1.0", "/h/d")
  assert.deepEqual(IR.parseShim(Buffer.from(ours)), { version: "0.1.0", root: "/r o's" })
  assert.deepEqual(L.parseShim(CONFIG, new Uint8Array(Buffer.from(theirs))), { version: "0.1.0", root: "/r o's" })
  // Only the comment that names the writer differs: the launcher path, the exported DATA dir and the guard are the same.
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

test("the shims are for the executables of bin/, the three launchers, and pass the DATA dir in the variable the launcher reads", { skip: !posix && "needs POSIX file modes" }, () => {
  const bin = path.join(ROOT, CONFIG.shims.from)
  const entries = fs.readdirSync(bin).map((name) => {
    const st = fs.statSync(path.join(bin, name))
    return { name, isFile: st.isFile(), executable: (st.mode & 0o111) !== 0 }
  })
  assert.deepEqual(L.shimTools(entries), ["prrdgrep", "specgrep", "trddgrep"])
  assert.equal(CONFIG.shims.dir, "bin")
  assert.ok(read("bin/trddgrep").includes(`for cand in "\${${CONFIG.shims.dataDirEnv}:-}" "$inherited"; do`), "bin/trddgrep reads the variable")
  assert.ok(read("bin/trddgrep.mjs").includes(`for (const cand of [env.${CONFIG.shims.dataDirEnv} || "", inherited]) {`), "bin/trddgrep.mjs reads the variable")
})

test("the Node probe, the fixed candidates, the fnm question and the Node range are the ones of bin/trddgrep.mjs and scripts/find-node.sh", () => {
  assert.equal(L.NODE_PROBE, ENTRY.PROBE)
  assert.deepEqual(L.POSIX_NODE_CANDIDATES, ENTRY.POSIX_CANDIDATES)
  assert.ok(read("scripts/find-node.sh").includes(`list="\${THREEP_NODE_CANDIDATES-${L.POSIX_NODE_CANDIDATES.join(":")}}"`), "the fixed list of find-node.sh")
  assert.deepEqual(L.fnmArgs(26), ["exec", "--using=26", "node", "-p", "process.execPath"])
  assert.ok(read("bin/trddgrep.mjs").includes('spawnSync(fnm, ["exec", `--using=${major}`, "node", "-p", "process.execPath"]'), "the fnm question of bin/trddgrep.mjs")
  assert.deepEqual([ENTRY.NATIVE_MIN, ENTRY.NATIVE_MAX], [CONFIG.deps.node.min, CONFIG.deps.node.max])
  const r = spawnSync(process.execPath, ["-p", L.NODE_PROBE], { encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, r.stderr)
  assert.deepEqual(L.parseProbe(process.execPath, r.stdout), { path: process.execPath, major: Number(process.versions.node.split(".")[0]), abi: process.versions.modules })
})

test("the install lock commands, run with this Node, take the lock once, answer LOCK_HELD while it is held, and free it", () => {
  const dir = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TMPDIR || "/tmp"), "3p-setup-lock-"))
  const lock = path.join(dir, CONFIG.deps.lock.dir)
  const run = (script, target) => spawnSync(process.execPath, ["-e", script, target], { encoding: "utf8", timeout: 20000 })
  try {
    const first = run(L.MKDIR_LOCK, lock)
    assert.deepEqual([first.status, first.stderr], [0, ""])
    assert.ok(fs.statSync(lock).isDirectory())
    const second = run(L.MKDIR_LOCK, lock)
    assert.deepEqual([second.status, second.stderr], [L.LOCK_HELD, ""])
    const orphan = run(L.MKDIR_LOCK, path.join(dir, "no-such-parent", "x"))
    assert.equal(orphan.status, 1)
    assert.match(orphan.stderr, /^ENOENT: no such file or directory, mkdir /)
    const freed = run(L.RMDIR_LOCK, lock)
    assert.deepEqual([freed.status, freed.stderr], [0, ""])
    assert.equal(fs.existsSync(lock), false)
    const gone = run(L.RMDIR_LOCK, lock)
    assert.equal(gone.status, 1)
    assert.match(gone.stderr, /^ENOENT: no such file or directory, rmdir /)
  } finally {
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
