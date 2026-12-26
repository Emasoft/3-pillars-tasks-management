// TRDD-P0F9IGRW Plan v2 item 12: the node entry bin/<tool>.mjs, the twin of the bash launcher bin/<tool> for a host with no
// bash. WHY: a second copy of the data-dir rule and the Node pick drifts unless a test holds it to the first,
// as the two Node pickers did before scripts/find-node.sh (TRDD-WSJZJBMS). These tests port tests/launcher-node.test.mjs to
// the entry, run the entry and the launcher side by side on a stub bundle that prints what it received, and check that the
// entry, the launcher and scripts/build_tools.py name the same data dir for an installed copy. Fake node binaries are shell
// scripts, so this file runs on macOS and Linux only, and it needs python3 on PATH (it calls build_tools.py). Temp HOME,
// DATA and design dirs only; every child has a timeout.
// THREEP_LAUNCHER_ROOT may point at another copy of the plugin root (bin/ with its lib/ bundles, scripts/ and package.json),
// used to see each assertion fail on a neutered copy.
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = process.env.THREEP_LAUNCHER_ROOT || REPO
const TOOLS = ["trddgrep", "prrdgrep", "specgrep", "kanbangrep"]
const entryOf = (root, tool = "trddgrep") => path.join(root, "bin", `${tool}.mjs`)
// A broken main guard would run main() on this import and end the test process through process.exit with the bundle's
// status, which node --test reports as one passing file: the import is made to throw instead.
const realExit = process.exit
process.exit = (code) => {
  throw new Error(`importing ${entryOf(ROOT)} called process.exit(${code}): its main guard is broken`)
}
const E = await import(pathToFileURL(entryOf(ROOT)).href).finally(() => {
  process.exit = realExit
})
const { installShims, parseSemver } = await import(pathToFileURL(path.join(ROOT, "scripts", "install-rules.mjs")).href)
const REAL = process.execPath
const REAL_ABI = process.versions.modules
// WHY (issue 52): remove every folder this file made, also when a test fails; they used to pile up in the temp folder.
const madeDirs = []
const tmp = (l) => { const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `3p-entry-${l}-`))); madeDirs.push(dir); return dir }
after(() => { for (const dir of madeDirs) fs.rmSync(dir, { recursive: true, force: true }) })

// A fake `node` as in tests/launcher-node.test.mjs: it answers a -p probe whose script reads v.node.split with
// "<major> <abi> 1", logs that probe to probes.log, and execs the real Node for every other call, logging its argv to
// argv.log. The entry probes with the same expression (PROBE), so a probe in another form would fall through to the real Node
// and report the real ABI; a test below pins the expression.
function writeFake(file, major, abi) {
  const dir = path.dirname(file)
  fs.mkdirSync(dir, { recursive: true })
  const body = [
    "#!/bin/bash",
    `if [ "$1" = -p ]; then printf "%s\\n" "$2" >> "${dir}/probes.log"; case "$2" in *v.node.split*) echo "${major} ${abi} 1"; exit 0 ;; esac; fi`,
    `printf "%s\\n" "$*" >> "${dir}/argv.log"`,
    `exec "${REAL}" "$@"`,
    "",
  ].join("\n")
  fs.writeFileSync(file, body, { mode: 0o755 })
  return { dir, bin: file, log: path.join(dir, "argv.log"), probes: path.join(dir, "probes.log") }
}
const fakeNode = (major, abi = REAL_ABI) => writeFake(path.join(tmp(`node${major}`), "node"), major, abi)
const lines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "").split("\n").filter((l) => l !== "")
const cliRuns = (fake, tool = "trddgrep") => lines(fake.log).filter((l) => l.includes(`bin/lib/${tool}.mjs`))

// No real Node reachable by a pick: PATH holds only the fake and the system tools, the fixed candidates are emptied and nvm
// points at an empty dir (fnm is not on /usr/bin:/bin).
function hostEnv(fake, extra = {}) {
  return { PATH: `${fake.dir}:/usr/bin:/bin`, HOME: tmp("home"), NVM_DIR: tmp("nvm"), THREEP_NODE_CANDIDATES: "", ...extra }
}

// A DATA dir as an older install left it: stamp, when given, is a stale .node-abi (the launchers and the entries no longer
// read it).
function mkData({ stamp = null } = {}, name = "3-pillars-tasks-management-test") {
  const data = path.join(tmp("data"), name)
  fs.mkdirSync(data)
  if (stamp !== null) fs.writeFileSync(path.join(data, ".node-abi"), `${stamp}\n`)
  return data
}
function mkDesign() {
  const d = path.join(tmp("corpus"), "design")
  fs.mkdirSync(path.join(d, "tasks"), { recursive: true })
  return d
}
const runEntry = (root, tool, args, env) => spawnSync(REAL, [entryOf(root, tool), ...args], { env, encoding: "utf8", timeout: 90000 })
const runLauncher = (root, tool, args, env) => spawnSync("/bin/bash", [path.join(root, "bin", tool), ...args], { env, encoding: "utf8", timeout: 90000 })

// A plugin root at root with the launcher and the entry copied in (the entry finds its root from its own real path, so a
// link would point back at the repo) and scripts/ linked. bundle "stub" writes a bin/lib/trddgrep.mjs that prints the argv,
// CLAUDE_PLUGIN_DATA and NODE_PATH it received as one JSON line and exits with STUB_EXIT (or by STUB_SIGNAL); bundle "real"
// links bin/lib/ to the repo bundles.
function mkRoot(root, bundle) {
  fs.mkdirSync(path.join(root, "bin"), { recursive: true })
  fs.copyFileSync(path.join(ROOT, "bin", "trddgrep"), path.join(root, "bin", "trddgrep"))
  fs.chmodSync(path.join(root, "bin", "trddgrep"), 0o755)
  fs.copyFileSync(entryOf(ROOT), entryOf(root))
  fs.symlinkSync(path.join(ROOT, "scripts"), path.join(root, "scripts"))
  if (bundle === "real") fs.symlinkSync(path.join(ROOT, "bin", "lib"), path.join(root, "bin", "lib"))
  else {
    fs.mkdirSync(path.join(root, "bin", "lib"))
    const stub = [
      "const e = process.env",
      "process.stdout.write(JSON.stringify({ argv: process.argv.slice(2), data: e.CLAUDE_PLUGIN_DATA === undefined ? null : e.CLAUDE_PLUGIN_DATA, nodePath: e.NODE_PATH === undefined ? null : e.NODE_PATH }) + \"\\n\")",
      "if (e.STUB_SIGNAL) process.kill(process.pid, e.STUB_SIGNAL)",
      "process.exit(Number(e.STUB_EXIT || 0))",
      "",
    ].join("\n")
    fs.writeFileSync(path.join(root, "bin", "lib", "trddgrep.mjs"), stub)
  }
  return root
}
const cacheRoot = (cfg, mkt = "mkt", plugin = "3-pillars-tasks-management") => path.join(cfg, "plugins", "cache", mkt, plugin, "1.0.0")
const stubOut = (r) => {
  assert.equal(r.error, undefined, String(r.error))
  return JSON.parse(r.stdout.trim().split("\n").pop())
}

test("the three entries are byte-identical and none of them is executable", () => {
  const t = fs.readFileSync(entryOf(ROOT))
  for (const tool of TOOLS) {
    assert.ok(fs.readFileSync(entryOf(ROOT, tool)).equals(t), `bin/${tool}.mjs differs from bin/trddgrep.mjs`)
    assert.equal(fs.statSync(entryOf(ROOT, tool)).mode & 0o111, 0, `bin/${tool}.mjs is executable, so installShims would shim it`)
  }
})

test("installShims on the real bin/ writes a shim for each bash launcher and none for the node entries", () => {
  const data = tmp("shim-data")
  const res = installShims(ROOT, data, "0.1.0", parseSemver("0.1.0"))
  assert.deepEqual(res.filter((r) => r.action === "error"), [])
  assert.deepEqual(fs.readdirSync(path.join(data, "bin")).sort(), ["kanbangrep", "prrdgrep", "realtime-kanban", "specgrep", "trddgrep"])
})

test("the fixed Node candidates of the entry are those of scripts/find-node.sh and scripts/build_tools.py", () => {
  const sh = fs.readFileSync(path.join(ROOT, "scripts", "find-node.sh"), "utf8")
  assert.deepEqual(/^\s*list="\$\{THREEP_NODE_CANDIDATES-([^}]*)\}"$/m.exec(sh)[1].split(":"), E.POSIX_CANDIDATES)
  const py = spawnSync("python3", ["-I", "-c", "import importlib.util, json, sys\ns = importlib.util.spec_from_file_location(\"bt\", sys.argv[1])\nm = importlib.util.module_from_spec(s)\ns.loader.exec_module(m)\nprint(json.dumps(list(m.POSIX_NODE_CANDIDATES)))", path.join(ROOT, "scripts", "build_tools.py")], { encoding: "utf8", timeout: 90000 })
  assert.equal(py.status, 0, py.stderr)
  assert.deepEqual(JSON.parse(py.stdout), E.POSIX_CANDIDATES)
})

test("the Node range of the entry is NATIVE_MIN-NATIVE_MAX of scripts/find-node.sh and engines.node of package.json", () => {
  const sh = fs.readFileSync(path.join(ROOT, "scripts", "find-node.sh"), "utf8")
  assert.equal(Number(/^NATIVE_MIN=(\d+)$/m.exec(sh)[1]), E.NATIVE_MIN)
  assert.equal(Number(/^NATIVE_MAX=(\d+)$/m.exec(sh)[1]), E.NATIVE_MAX)
  const spec = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8")).engines.node
  const m = /^>=(\d+)(?:\.\d+){0,2}\s+<(\d+)(?:\.0){0,2}$/.exec(spec.trim())
  assert.ok(m, spec)
  assert.deepEqual([Number(m[1]), Number(m[2]) - 1], [E.NATIVE_MIN, E.NATIVE_MAX])
})

test("the probe of the entry is the find-node.sh probe expression, so the fake nodes answer it", () => {
  assert.match(E.PROBE, /v\.node\.split\("\."\)\[0\] \+ " " \+ v\.modules/)
  const out = spawnSync(REAL, ["-p", E.PROBE], { encoding: "utf8", timeout: 90000 }).stdout.trim()
  assert.equal(out, `${process.versions.node.split(".")[0]} ${REAL_ABI}`)
})

test("importing the entry runs nothing: no bundle, no probe, the importer keeps running", () => {
  const f = fakeNode(22)
  const code = `await import(${JSON.stringify(pathToFileURL(entryOf(ROOT)).href)}); console.log("imported")`
  const r = spawnSync(REAL, ["--input-type=module", "-e", code], { env: hostEnv(f), encoding: "utf8", timeout: 90000 })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout, "imported\n")
  assert.equal(lines(f.log).length + lines(f.probes).length, 0)
})

test("installedDataDir and build_tools.py installed_data_dir give the same data dir for every path", () => {
  const b = "/tmp/x"
  const cases = [
    [`${b}/.claude/plugins/cache/emasoft-plugins/3-pillars-tasks-management/0.1.0`, `${b}/.claude/plugins/data/3-pillars-tasks-management-emasoft-plugins`],
    [`${b}/.claude/plugins/cache/my.mkt/a_b/1.0.0`, `${b}/.claude/plugins/data/a_b-my-mkt`],
    [`${b}/plugins/cache/outer/.claude/plugins/cache/mkt/plug/0.1.0`, `${b}/plugins/cache/outer/.claude/plugins/data/plug-mkt`],
    ["/plugins/cache/mkt/plug/0.1.0", "/plugins/data/plug-mkt"],
    [`${b}/.claude/plugins/cache/mkt/café/1.0.0`, `${b}/.claude/plugins/data/caf---mkt`],
    [`${b}/Code/plugin`, null],
    [`${b}/plugins/cache/mkt/plug`, null],
    [`${b}/plugins/cache/mkt/plug/0.1.0/extra`, null],
  ]
  const py = [
    "import importlib.util, json, sys",
    "from pathlib import Path",
    "spec = importlib.util.spec_from_file_location(\"bt\", sys.argv[1])",
    "m = importlib.util.module_from_spec(spec)",
    "spec.loader.exec_module(m)",
    "print(json.dumps([None if r is None else r.as_posix() for r in (m.installed_data_dir(Path(p)) for p in sys.argv[2:])]))",
  ].join("\n")
  const r = spawnSync("python3", ["-I", "-c", py, path.join(ROOT, "scripts", "build_tools.py"), ...cases.map((c) => c[0])], { encoding: "utf8", timeout: 90000 })
  assert.equal(r.status, 0, r.stderr)
  const fromPython = JSON.parse(r.stdout)
  cases.forEach(([root, want], i) => {
    assert.equal(E.installedDataDir(root), want, `entry: ${root}`)
    assert.equal(fromPython[i], want, `build_tools.py: ${root}`)
  })
})

// The launcher and the entry are observed through the NODE_PATH they hand the stub bundle, never by copying their lines into the test.
test("for an installed copy the entry and build_tools.py name the same data dir, and neither the launcher nor the entry adds a NODE_PATH entry", () => {
  const layouts = [
    (cfg) => cacheRoot(cfg),
    (cfg) => cacheRoot(path.join(cfg, "plugins", "cache", "outer")),
    (cfg) => cacheRoot(cfg, "my.mkt"),
    (cfg) => cacheRoot(cfg, "mkt", "café"),
  ]
  for (const layout of layouts) {
    const root = mkRoot(layout(tmp("cfg")), "stub")
    const env = hostEnv(fakeNode(22))
    const viaLauncher = stubOut(runLauncher(root, "trddgrep", ["x"], env)).nodePath
    const viaEntry = stubOut(runEntry(root, "trddgrep", ["x"], env)).nodePath
    const py = spawnSync("python3", ["-I", "-c", "import importlib.util, sys\nfrom pathlib import Path\ns = importlib.util.spec_from_file_location(\"bt\", sys.argv[1])\nm = importlib.util.module_from_spec(s)\ns.loader.exec_module(m)\nprint(m.installed_data_dir(Path(sys.argv[2])).as_posix())", path.join(ROOT, "scripts", "build_tools.py"), root], { encoding: "utf8", timeout: 90000 })
    assert.equal(py.status, 0, py.stderr)
    // WHY (TRDD-XIVKGKWM): neither the launcher nor the entry hands the bundle <DATA>/node_modules any more (better-sqlite3 is gone),
    // so the data dir they derive cannot be read from NODE_PATH. The entry derivation is still checked against build_tools.py.
    assert.equal(E.installedDataDir(root), py.stdout.trim(), `entry: ${root}`)
    assert.equal(viaLauncher, null, `launcher added a NODE_PATH entry: ${root}`)
    assert.equal(viaEntry, null, `entry added a NODE_PATH entry: ${root}`)
  }
})

test("the entry hands the bundle the same argv, CLAUDE_PLUGIN_DATA and NODE_PATH as the launcher, and the same exit status", () => {
  const cfg = tmp("parity")
  const inst = mkRoot(cacheRoot(cfg), "stub")
  const own = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt")
  const dev = mkRoot(path.join(tmp("dev"), "checkout"), "stub")
  const named = mkData({}, "3-pillars-tasks-management-x")
  const foreign = mkData({}, "ai-maestro-janitor-x")
  const stale = mkData({ stamp: "1" }, "3-pillars-tasks-management-y")
  const cases = [
    ["installed, nothing inherited", inst, ["a", "b c"], {}],
    ["installed, its own dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: own }],
    ["installed, its own dir inherited with a slash", inst, ["a"], { CLAUDE_PLUGIN_DATA: `${own}/` }],
    ["installed, a sibling plugin dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: path.join(cfg, "plugins", "data", "3-pillars-tasks-management-kanban-mkt") }],
    ["installed, the janitor dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: foreign }],
    ["dev, a dir named for this plugin inherited", dev, ["a"], { CLAUDE_PLUGIN_DATA: named }],
    ["dev, a foreign dir inherited", dev, ["a"], { CLAUDE_PLUGIN_DATA: foreign }],
    ["dev, an existing NODE_PATH passes through unchanged", dev, ["a"], { NODE_PATH: "/opt/x" }],
    ["inherited stale DATA does not add --no-index", dev, ["--porcelain"], { CLAUDE_PLUGIN_DATA: stale }],
    ["--no-index already given is passed once", dev, ["--no-index"], { CLAUDE_PLUGIN_DATA: stale }],
    ["a lone --version is passed alone", dev, ["--version"], { CLAUDE_PLUGIN_DATA: stale }],
    ["exit status 7 passes through", dev, ["a"], { STUB_EXIT: "7" }],
  ]
  for (const [label, root, args, extra] of cases) {
    const env = hostEnv(fakeNode(22), extra)
    const a = runLauncher(root, "trddgrep", args, env)
    const b = runEntry(root, "trddgrep", args, env)
    assert.deepEqual(stubOut(b), stubOut(a), label)
    assert.equal(b.status, a.status, `${label}: exit status`)
    assert.equal(b.stderr, a.stderr, `${label}: stderr`)
  }
  // WHY (TRDD-XIVKGKWM): the launcher and the entry once prepended <DATA>/node_modules to NODE_PATH for better-sqlite3. With it
  // gone they must not, even with a data dir in play, and an inherited NODE_PATH reaches the bundle unchanged.
  for (const [who, run] of [["launcher", runLauncher], ["entry", runEntry]]) {
    for (const extra of [{ CLAUDE_PLUGIN_DATA: own, NODE_PATH: "/opt/x" }, { CLAUDE_PLUGIN_DATA: own }]) {
      const out = stubOut(run(inst, "trddgrep", ["a"], hostEnv(fakeNode(22), extra)))
      assert.equal(out.nodePath, extra.NODE_PATH === undefined ? null : extra.NODE_PATH, `${who} changed NODE_PATH: ${out.nodePath}`)
    }
  }
  const sig = { STUB_SIGNAL: "SIGTERM" }
  const a = runLauncher(dev, "trddgrep", ["a"], hostEnv(fakeNode(22), sig))
  const b = runEntry(dev, "trddgrep", ["a"], hostEnv(fakeNode(22), sig))
  assert.equal(a.signal, "SIGTERM")
  assert.equal(b.signal, "SIGTERM", "the signal that ended the bundle reaches the caller")
})

test("an ignored inherited CLAUDE_PLUGIN_DATA prints nothing on stderr", () => {
  const cfg = tmp("quiet")
  const root = mkRoot(cacheRoot(cfg), "stub")
  for (const name of ["ai-maestro-janitor-mkt", "3-pillars-tasks-management-kanban-mkt"]) {
    const r = runEntry(root, "trddgrep", ["a"], hostEnv(fakeNode(22), { CLAUDE_PLUGIN_DATA: path.join(cfg, "plugins", "data", name) }))
    assert.equal(r.status, 0, r.stderr)
    assert.equal(r.stderr, "", name)
  }
})

function twoNodes() {
  const n26 = fakeNode(26)
  const n22 = fakeNode(22)
  return { n26, n22, env: { THREEP_NODE_CANDIDATES: n22.bin } }
}
const bashPick = (fake, env) => spawnSync("/bin/bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { env: hostEnv(fake, env), encoding: "utf8", timeout: 90000 })

test("pickNode picks the Node that find-node.sh pick_node picks on the same host", () => {
  const nvmHost = () => {
    const nvm = tmp("nvm-fakes")
    for (const [v, m] of [["v22.1.0", 22], ["v26.0.0", 26], ["v24.10.0", 24]]) writeFake(path.join(nvm, "versions", "node", v, "bin", "node"), m, `abi${m}`)
    return { fake: fakeNode(21), env: { NVM_DIR: nvm } }
  }
  const hosts = [
    ["the first Node in range is the one on PATH", () => { const t = twoNodes(); return { fake: t.n26, env: t.env } }],
    ["an out-of-range Node on PATH: the in-range candidate", () => { const t = twoNodes(); return { fake: fakeNode(27), env: t.env } }],
    ["only Nodes 21 and 27", () => ({ fake: fakeNode(27), env: { THREEP_NODE_CANDIDATES: fakeNode(21).bin } })],
    ["nvm, newest first, after an out-of-range PATH Node", nvmHost],
  ]
  for (const [label, make] of hosts) {
    const h = make()
    const r = bashPick(h.fake, h.env)
    const picked = E.pickNode(hostEnv(h.fake, h.env))
    assert.equal(picked === null ? "" : picked.path, r.status === 0 ? r.stdout.trim() : "", label)
  }
})

test("chooseNode: this Node when it is in range, another Node only when it is not, null when none is in range", () => {
  const cur = { path: "/cur", major: 24, abi: "A" }
  const old = { path: "/old", major: 20, abi: "O" }
  const other = { path: "/other", major: 22, abi: "B" }
  let calls = 0
  const pick = (ret) => () => {
    calls++
    return ret
  }
  assert.deepEqual(E.chooseNode(cur, pick(other)), cur)
  assert.equal(calls, 0, "a Node in range probes nothing")
  assert.deepEqual(E.chooseNode(old, pick(other)), other)
  assert.equal(calls, 1)
  assert.equal(E.chooseNode(old, pick(null)), null)
})

test("this Node runs trddgrep when it is in range: no candidate is probed, no line, no --no-index", () => {
  const f = fakeNode(22)
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(f, { CLAUDE_PLUGIN_DATA: mkData() }))
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr, "")
  assert.equal(lines(f.probes).length, 0, lines(f.probes).join(" | "))
})

test("a lone --version keeps its frozen one-line answer, with a stale .node-abi stamp in DATA", () => {
  const r = runEntry(ROOT, "trddgrep", ["--version"], hostEnv(fakeNode(22), { CLAUDE_PLUGIN_DATA: mkData({ stamp: "1" }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^3-pillars-tasks-management \S+\n$/)
  assert.equal(r.stderr, "")
})

test("no entry prints an ABI warning or adds --no-index, whatever .node-abi stamp an older install left in DATA", () => {
  for (const tool of TOOLS) {
    for (const stamp of [null, "1", String(Number(REAL_ABI) + 1)]) {
      const f = fakeNode(22)
      const r = runEntry(ROOT, tool, ["--design-dir", mkDesign()], hostEnv(f, { CLAUDE_PLUGIN_DATA: mkData({ stamp }) }))
      assert.doesNotMatch(r.stderr, /unknown option --no-index/, `${tool} ${stamp}: ${r.stderr}`)
      assert.doesNotMatch(r.stderr, /built for Node ABI|answering from the corpus walk/, `${tool} ${stamp}: ${r.stderr}`)
      assert.ok(!cliRuns(f, tool).some((l) => l.split(" ").includes("--no-index")), `${tool} ${stamp}`)
    }
  }
})
test("with the real bundles the entry answers as the launcher: --version, a usage error, a board query", () => {
  for (const args of [["--version"], ["--no-such-flag"], ["--design-dir", mkDesign(), "--porcelain"]]) {
    const env = hostEnv(fakeNode(22), { CLAUDE_PLUGIN_DATA: mkData() })
    const a = runLauncher(ROOT, "trddgrep", args, env)
    const b = runEntry(ROOT, "trddgrep", args, env)
    assert.equal(b.status, a.status, args.join(" "))
    assert.equal(b.stdout, a.stdout, args.join(" "))
    assert.equal(b.stderr, a.stderr, args.join(" "))
  }
})

// WHY (TRDD-XA9KN265): a dev checkout with no named data dir has NO data dir. The launchers once used <root>/.deps for it; the
// old behaviour is planted here (a stale .node-abi stamp under <root>/.deps) and must be ignored: no NODE_PATH entry and no
// --no-index line.
test("a dev checkout with no named data dir has no data dir: no NODE_PATH entry, no ABI line, <root>/.deps ignored", () => {
  const root = mkRoot(tmp("devroot"), "stub")
  const planted = path.join(root, ".deps")
  fs.mkdirSync(path.join(planted, "node_modules"), { recursive: true })
  fs.writeFileSync(path.join(planted, ".node-abi"), "1\n")
  const env = hostEnv(fakeNode(22))
  for (const [who, run] of [["launcher", runLauncher], ["entry", runEntry]]) {
    const r = run(root, "trddgrep", ["--design-dir", mkDesign()], env)
    assert.equal(r.status, 0, `${who}: ${r.stderr}`)
    assert.equal(r.stderr, "", who)
    const out = stubOut(r)
    assert.equal(out.nodePath, null, `${who} added a NODE_PATH entry`)
    assert.deepEqual(out.argv, ["--design-dir", out.argv[1]], `${who} changed the arguments`)
  }
  assert.deepEqual(E.dataDirOf(root, {}), { showInherited: false })
})
