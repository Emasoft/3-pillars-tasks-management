// TRDD-P0F9IGRW Plan v2 item 12: the node entry bin/<tool>.mjs, the twin of the bash launcher bin/<tool> for a host with no
// bash. WHY: a second copy of the data-dir rule, the Node pick and the ABI check drifts unless a test holds it to the first,
// as the two Node pickers did before scripts/find-node.sh (TRDD-WSJZJBMS). These tests port tests/launcher-node.test.mjs to
// the entry, run the entry and the launcher side by side on a stub bundle that prints what it received, and check that the
// entry, the launcher and scripts/build_tools.py name the same data dir for an installed copy. Fake node binaries are shell
// scripts, so this file runs on macOS and Linux only, and it needs python3 on PATH (it calls build_tools.py). Temp HOME,
// DATA and design dirs only; every child has a timeout.
// THREEP_LAUNCHER_ROOT may point at another copy of the plugin root (bin/ with its lib/ bundles, scripts/ and package.json),
// used to see each assertion fail on a neutered copy.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = process.env.THREEP_LAUNCHER_ROOT || REPO
const TOOLS = ["trddgrep", "prrdgrep", "specgrep"]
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
const LINE = /trddgrep: better-sqlite3 was built for Node ABI .* answering from the corpus walk \(--no-index\)/
const tmp = (l) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `3p-entry-${l}-`)))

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

// A DATA dir as the deps install leaves it: binary "real" links node_modules to the repo build (it loads under the running
// Node), "fake" is an empty .node file (it must never be loaded), null is none.
function mkData({ binary, abi }, name = "3-pillars-tasks-management-test") {
  const data = path.join(tmp("data"), name)
  fs.mkdirSync(data)
  if (binary === "real") fs.symlinkSync(path.join(REPO, "node_modules"), path.join(data, "node_modules"))
  if (binary === "fake") {
    const rel = path.join(data, "node_modules", "better-sqlite3", "build", "Release")
    fs.mkdirSync(rel, { recursive: true })
    fs.writeFileSync(path.join(rel, "better_sqlite3.node"), "")
  }
  if (abi !== null) fs.writeFileSync(path.join(data, ".node-abi"), `${abi}\n`)
  return data
}
function mkDesign() {
  const d = path.join(tmp("corpus"), "design")
  fs.mkdirSync(path.join(d, "tasks"), { recursive: true })
  return d
}
const runEntry = (root, tool, args, env) => spawnSync(REAL, [entryOf(root, tool), ...args], { env, encoding: "utf8", timeout: 30000 })
const runLauncher = (root, tool, args, env) => spawnSync("/bin/bash", [path.join(root, "bin", tool), ...args], { env, encoding: "utf8", timeout: 30000 })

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
  assert.deepEqual(fs.readdirSync(path.join(data, "bin")).sort(), ["prrdgrep", "specgrep", "trddgrep"])
})

test("the fixed Node candidates of the entry are those of scripts/find-node.sh and scripts/build_tools.py", () => {
  const sh = fs.readFileSync(path.join(ROOT, "scripts", "find-node.sh"), "utf8")
  assert.deepEqual(/^\s*list="\$\{THREEP_NODE_CANDIDATES-([^}]*)\}"$/m.exec(sh)[1].split(":"), E.POSIX_CANDIDATES)
  const py = spawnSync("python3", ["-I", "-c", "import importlib.util, json, sys\ns = importlib.util.spec_from_file_location(\"bt\", sys.argv[1])\nm = importlib.util.module_from_spec(s)\ns.loader.exec_module(m)\nprint(json.dumps(list(m.POSIX_NODE_CANDIDATES)))", path.join(ROOT, "scripts", "build_tools.py")], { encoding: "utf8", timeout: 30000 })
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
  const out = spawnSync(REAL, ["-p", E.PROBE], { encoding: "utf8", timeout: 20000 }).stdout.trim()
  assert.equal(out, `${process.versions.node.split(".")[0]} ${REAL_ABI}`)
})

test("importing the entry runs nothing: no bundle, no probe, the importer keeps running", () => {
  const f = fakeNode(22)
  const code = `await import(${JSON.stringify(pathToFileURL(entryOf(ROOT)).href)}); console.log("imported")`
  const r = spawnSync(REAL, ["--input-type=module", "-e", code], { env: hostEnv(f), encoding: "utf8", timeout: 20000 })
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
  const r = spawnSync("python3", ["-I", "-c", py, path.join(ROOT, "scripts", "build_tools.py"), ...cases.map((c) => c[0])], { encoding: "utf8", timeout: 30000 })
  assert.equal(r.status, 0, r.stderr)
  const fromPython = JSON.parse(r.stdout)
  cases.forEach(([root, want], i) => {
    assert.equal(E.installedDataDir(root), want, `entry: ${root}`)
    assert.equal(fromPython[i], want, `build_tools.py: ${root}`)
  })
})

// The launcher is observed through the NODE_PATH it hands the stub bundle, never by copying its lines into the test.
test("for an installed copy the launcher, the entry and build_tools.py name the same data dir", () => {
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
    const py = spawnSync("python3", ["-I", "-c", "import importlib.util, sys\nfrom pathlib import Path\ns = importlib.util.spec_from_file_location(\"bt\", sys.argv[1])\nm = importlib.util.module_from_spec(s)\ns.loader.exec_module(m)\nprint(m.installed_data_dir(Path(sys.argv[2])).as_posix())", path.join(ROOT, "scripts", "build_tools.py"), root], { encoding: "utf8", timeout: 30000 })
    assert.equal(py.status, 0, py.stderr)
    const want = `${py.stdout.trim()}/node_modules`
    assert.equal(viaLauncher, want, `launcher: ${root}`)
    assert.equal(viaEntry, want, `entry: ${root}`)
  }
})

test("the entry hands the bundle the same argv, CLAUDE_PLUGIN_DATA and NODE_PATH as the launcher, and the same exit status", () => {
  const cfg = tmp("parity")
  const inst = mkRoot(cacheRoot(cfg), "stub")
  const own = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt")
  const dev = mkRoot(path.join(tmp("dev"), "checkout"), "stub")
  const named = mkData({ binary: null, abi: null }, "3-pillars-tasks-management-x")
  const foreign = mkData({ binary: null, abi: null }, "ai-maestro-janitor-x")
  const mismatch = mkData({ binary: "fake", abi: "1" }, "3-pillars-tasks-management-y")
  const cases = [
    ["installed, nothing inherited", inst, ["a", "b c"], {}],
    ["installed, its own dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: own }],
    ["installed, its own dir inherited with a slash", inst, ["a"], { CLAUDE_PLUGIN_DATA: `${own}/` }],
    ["installed, a sibling plugin dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: path.join(cfg, "plugins", "data", "3-pillars-tasks-management-kanban-mkt") }],
    ["installed, the janitor dir inherited", inst, ["a"], { CLAUDE_PLUGIN_DATA: foreign }],
    ["installed, THREEP_DATA_DIR set", inst, ["a"], { THREEP_DATA_DIR: named }],
    ["dev, a dir named for this plugin inherited", dev, ["a"], { CLAUDE_PLUGIN_DATA: named }],
    ["dev, a foreign dir inherited", dev, ["a"], { CLAUDE_PLUGIN_DATA: foreign }],
    ["dev, THREEP_DATA_DIR beats a foreign inherited dir", dev, ["a"], { THREEP_DATA_DIR: named, CLAUDE_PLUGIN_DATA: foreign }],
    ["dev, a THREEP_DATA_DIR with another name is ignored", dev, ["a"], { THREEP_DATA_DIR: foreign, CLAUDE_PLUGIN_DATA: named }],
    ["dev, an existing NODE_PATH is kept after the data dir", dev, ["a"], { NODE_PATH: "/opt/x" }],
    ["a stamp mismatch adds --no-index", dev, ["--porcelain"], { THREEP_DATA_DIR: mismatch }],
    ["--no-index already given is not added twice", dev, ["--no-index"], { THREEP_DATA_DIR: mismatch }],
    ["a lone --version gets no --no-index", dev, ["--version"], { THREEP_DATA_DIR: mismatch }],
    ["exit status 7 passes through", dev, ["a"], { STUB_EXIT: "7" }],
  ]
  for (const [label, root, args, extra] of cases) {
    const env = hostEnv(fakeNode(22), extra)
    const a = runLauncher(root, "trddgrep", args, env)
    const b = runEntry(root, "trddgrep", args, env)
    assert.deepEqual(stubOut(b), stubOut(a), label)
    assert.equal(b.status, a.status, `${label}: exit status`)
    assert.equal(LINE.test(b.stderr), LINE.test(a.stderr), `${label}: the --no-index line`)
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

function twoNodes(abi26, abi22) {
  const n26 = fakeNode(26, abi26)
  const n22 = fakeNode(22, abi22)
  return { n26, n22, env: { THREEP_NODE_CANDIDATES: n22.bin } }
}
const bashPick = (fake, env) => spawnSync("/bin/bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { env: hostEnv(fake, env), encoding: "utf8", timeout: 20000 })

test("pickNode picks the Node that find-node.sh pick_node picks on the same host", () => {
  const nvmHost = () => {
    const nvm = tmp("nvm-fakes")
    for (const [v, m] of [["v22.1.0", 22], ["v26.0.0", 26], ["v24.10.0", 24]]) writeFake(path.join(nvm, "versions", "node", v, "bin", "node"), m, `abi${m}`)
    return { fake: fakeNode(21), env: { NVM_DIR: nvm } }
  }
  const hosts = [
    ["a stamp matching the second Node", () => { const t = twoNodes("147", "127"); return { fake: t.n26, env: t.env, want: "127" } }],
    ["a stamp matching the Node on PATH", () => { const t = twoNodes("147", "127"); return { fake: t.n26, env: t.env, want: "147" } }],
    ["no stamp match: the first Node in range", () => { const t = twoNodes("147", "127"); return { fake: t.n26, env: t.env, want: "999" } }],
    ["only Nodes 21 and 27", () => ({ fake: fakeNode(27), env: { THREEP_NODE_CANDIDATES: fakeNode(21).bin }, want: "999" })],
    ["nvm, newest first, after an out-of-range PATH Node", () => Object.assign(nvmHost(), { want: "999" })],
  ]
  for (const [label, make] of hosts) {
    const h = make()
    const env = Object.assign({ THREEP_NODE_ABI: h.want }, h.env)
    const r = bashPick(h.fake, env)
    const picked = E.pickNode(hostEnv(h.fake, h.env), h.want)
    assert.equal(picked === null ? "" : picked.path, r.status === 0 ? r.stdout.trim() : "", label)
  }
})

test("chooseNode: this Node when it fits, another Node only when one can do better, null when none is in range", () => {
  const cur = { path: "/cur", major: 24, abi: "A" }
  const old = { path: "/old", major: 20, abi: "O" }
  const calls = []
  const pick = (ret) => (want) => {
    calls.push(want)
    return ret
  }
  assert.deepEqual(E.chooseNode(cur, false, "X", pick(null)), { node: cur, noIndex: false })
  assert.deepEqual(E.chooseNode(cur, true, "A", pick(null)), { node: cur, noIndex: false })
  assert.deepEqual(calls, [], "a fitting Node probes nothing")
  assert.deepEqual(E.chooseNode(cur, true, "", pick(null)), { node: cur, noIndex: true })
  assert.deepEqual(calls, [], "no stamp: no Node can match it, so none is probed")
  const other = (abi) => ({ path: "/other", major: 22, abi })
  assert.deepEqual(E.chooseNode(cur, true, "X", pick(other("X"))), { node: other("X"), noIndex: false })
  assert.deepEqual(E.chooseNode(cur, true, "X", pick(other("Y"))), { node: cur, noIndex: true })
  assert.deepEqual(E.chooseNode(cur, true, "X", pick(null)), { node: cur, noIndex: true })
  assert.deepEqual(E.chooseNode(old, true, "X", pick(other("X"))), { node: other("X"), noIndex: false })
  assert.deepEqual(E.chooseNode(old, true, "X", pick(other("Y"))), { node: other("Y"), noIndex: true })
  assert.deepEqual(E.chooseNode(old, false, "X", pick(other("Y"))), { node: other("Y"), noIndex: false })
  assert.equal(E.chooseNode(old, true, "X", pick(null)), null)
})

test("a matching .node-abi stamp: this Node runs trddgrep on the index path and no candidate is probed", () => {
  const f = fakeNode(22)
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(f, { THREEP_DATA_DIR: mkData({ binary: "real", abi: REAL_ABI }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  assert.equal(lines(f.probes).length, 0, lines(f.probes).join(" | "))
})

test("a mismatched stamp with a Node whose ABI matches it: that Node runs trddgrep, without --no-index", () => {
  // The stamp "1" names the ABI fake n22 reports, not the ABI of the Node running the entry; the real binary loads under the
  // real Node that n22 execs.
  const { n26, n22, env } = twoNodes(REAL_ABI, "1")
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(n26, { ...env, THREEP_DATA_DIR: mkData({ binary: "real", abi: "1" }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  assert.equal(cliRuns(n26).length, 0)
  const runs = cliRuns(n22)
  assert.equal(runs.length, 1)
  assert.ok(!runs[0].split(" ").includes("--no-index"), runs[0])
})

test("a mismatched stamp with no matching Node: --no-index and exactly one stderr line, the module never loaded", () => {
  const f = fakeNode(22)
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(f, { THREEP_DATA_DIR: mkData({ binary: "fake", abi: "1" }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr.split("\n").filter((l) => LINE.test(l)).length, 1, r.stderr)
  assert.doesNotMatch(r.stderr, /index could not answer/)
})

test("a missing stamp with the native module present is a mismatch, and no candidate is probed for it", () => {
  const f = fakeNode(22)
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(f, { THREEP_DATA_DIR: mkData({ binary: "fake", abi: null }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, /built for Node ABI unknown \(no \.node-abi stamp\)/)
  assert.equal(lines(f.probes).length, 0)
})

test("no native module in DATA: no stamp check, no line, no probe", () => {
  const f = fakeNode(22)
  const r = runEntry(ROOT, "trddgrep", ["--design-dir", mkDesign(), "--porcelain"], hostEnv(f, { THREEP_DATA_DIR: mkData({ binary: null, abi: null }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  assert.equal(lines(f.probes).length, 0)
})

test("a lone --version keeps its frozen one-line answer under a mismatch", () => {
  const r = runEntry(ROOT, "trddgrep", ["--version"], hostEnv(fakeNode(22), { THREEP_DATA_DIR: mkData({ binary: "fake", abi: "1" }) }))
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^3-pillars-tasks-management \S+\n$/)
  assert.equal(r.stderr, "")
})

test("prrdgrep and specgrep never load better-sqlite3, so a mismatch neither adds --no-index nor prints the line", () => {
  for (const tool of ["prrdgrep", "specgrep"]) {
    const r = runEntry(ROOT, tool, ["--design-dir", mkDesign()], hostEnv(fakeNode(22), { THREEP_DATA_DIR: mkData({ binary: "fake", abi: "1" }) }))
    assert.doesNotMatch(r.stderr, /unknown option --no-index/, `${tool}: ${r.stderr}`)
    assert.doesNotMatch(r.stderr, /built for Node ABI/, `${tool}: ${r.stderr}`)
  }
})

test("with the real bundles the entry answers as the launcher: --version, a usage error, a board query", () => {
  for (const args of [["--version"], ["--no-such-flag"], ["--design-dir", mkDesign(), "--porcelain"]]) {
    const env = hostEnv(fakeNode(22), { THREEP_DATA_DIR: mkData({ binary: null, abi: null }) })
    const a = runLauncher(ROOT, "trddgrep", args, env)
    const b = runEntry(ROOT, "trddgrep", args, env)
    assert.equal(b.status, a.status, args.join(" "))
    assert.equal(b.stdout, a.stdout, args.join(" "))
    assert.equal(b.stderr, a.stderr, args.join(" "))
  }
})

// WHY (TRDD-XA9KN265): a dev checkout with no named data dir has NO data dir. The launchers once used <root>/.deps for it; the
// old behaviour is planted here (a stamped fake binary under <root>/.deps with a wrong ABI) and must be ignored: no NODE_PATH
// entry, no stamp read, no --no-index line. The relative path of path.join("", "node_modules") would be the caller's cwd.
test("a dev checkout with no named data dir has no data dir: no NODE_PATH entry, no stamp read, no ABI line, <root>/.deps ignored", () => {
  const root = mkRoot(tmp("devroot"), "stub")
  const planted = path.join(root, ".deps")
  fs.mkdirSync(path.join(planted, "node_modules", "better-sqlite3", "build", "Release"), { recursive: true })
  fs.writeFileSync(path.join(planted, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node"), "")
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
  assert.deepEqual(E.dataDirOf(root, {}), { data: "", showInherited: false })
  const cwd = process.cwd()
  const stray = tmp("stray-cwd")
  fs.mkdirSync(path.join(stray, "node_modules", "better-sqlite3", "build", "Release"), { recursive: true })
  fs.writeFileSync(path.join(stray, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node"), "")
  fs.writeFileSync(path.join(stray, ".node-abi"), "1\n")
  process.chdir(stray)
  try {
    assert.equal(E.readStamp(""), "")
    assert.equal(E.checksAbi("trddgrep", "", []), false)
  } finally {
    process.chdir(cwd)
  }
})
