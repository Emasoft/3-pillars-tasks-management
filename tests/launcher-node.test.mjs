// TRDD-WSJZJBMS, reduced by TRDD-XIVKGKWM: the Node picker (scripts/find-node.sh pick_node) and the bin/* launchers. WHY:
// the launchers must find a Node of the supported majors and hand the CLI the right data dir. The index uses node:sqlite,
// so the launchers no longer check a native-module ABI, plant no stamp and add no --no-index. Fake node binaries (small
// shell scripts that report a given major and exec the real Node for anything else) make every host shape reproducible
// offline. Temp HOME, DATA and design dirs only; every child has a timeout. THREEP_LAUNCHER_ROOT may point at another
// copy of the plugin root (bin/ with its lib/ bundles, and scripts/), used to see each assertion fail on a neutered copy.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const ROOT = process.env.THREEP_LAUNCHER_ROOT || REPO
const REAL = process.execPath
const REAL_ABI = process.versions.modules
const tmp = (l) => fs.mkdtempSync(path.join(os.tmpdir(), `3p-launch-${l}-`))

// A dir holding one fake `node` that answers the picker probe (the one -p whose script reads v.node.split) with
// "<major> <abi> <loads>", and execs the real Node for every other call, logging those argv lines to <dir>/argv.log (so a
// test sees whether the launcher added --no-index), the NODE_PATH of each such call to <dir>/nodepath.log (so a test sees whether
// the launcher added a data-dir entry) and every -p probe script to <dir>/probes.log (so a test counts how often the launcher spawned
// the picked Node just to ask it something).
function fakeNode(major, { abi = REAL_ABI, loads = 1 } = {}) {
  const dir = tmp(`node${major}`)
  const log = path.join(dir, "argv.log")
  const probes = path.join(dir, "probes.log")
  const nodePaths = path.join(dir, "nodepath.log")
  const pluginData = path.join(dir, "plugindata.log")
  const body = [
    "#!/bin/bash",
    `if [ "$1" = -p ]; then printf "%s\\n" "$2" >> "${probes}"; case "$2" in *v.node.split*) echo "${major} ${abi} ${loads}"; exit 0 ;; esac; fi`,
    `printf "%s\\n" "$*" >> "${log}"`,
    `printf "%s\\n" "\${NODE_PATH:-}" >> "${nodePaths}"`,
    `printf "%s\\n" "\${CLAUDE_PLUGIN_DATA-<unset>}" >> "${pluginData}"`,
    `exec "${REAL}" "$@"`,
    "",
  ].join("\n")
  fs.writeFileSync(path.join(dir, "node"), body, { mode: 0o755 })
  return { dir, bin: path.join(dir, "node"), log, probes, nodePaths, pluginData }
}

// No real Node reachable: PATH holds only the fake and the system tools, the fixed candidates are emptied and nvm points
// at an empty dir (fnm is not on /usr/bin:/bin).
function hostEnv(fake, extra = {}) {
  return { PATH: `${fake.dir}:/usr/bin:/bin`, HOME: tmp("home"), NVM_DIR: tmp("nvm"), THREEP_NODE_CANDIDATES: "", ...extra }
}

function pick(fake, args = "", { root = ROOT, env = {} } = {}) {
  return spawnSync("/bin/bash", ["-c", `. "${root}/scripts/find-node.sh"; pick_node ${args}`], { env: hostEnv(fake, env), encoding: "utf8", timeout: 90000 })
}

// A DATA dir as an older install left it: it may hold a stale .node-abi stamp (the launchers no longer read it). Named like a
// real data dir of this plugin (<plugin>-<marketplace>): the launcher ignores a CLAUDE_PLUGIN_DATA whose basename does not
// start with the plugin name (it belongs to another plugin, e.g. the janitor).
function mkData({ stamp = null } = {}) {
  const data = path.join(tmp("data"), "3-pillars-tasks-management-test")
  fs.mkdirSync(data)
  if (stamp !== null) fs.writeFileSync(path.join(data, ".node-abi"), `${stamp}\n`)
  return data
}

function mkDesign() {
  const d = path.join(tmp("corpus"), "design")
  fs.mkdirSync(path.join(d, "tasks"), { recursive: true })
  return d
}

function launch(tool, fake, data, args, env = {}) {
  return spawnSync("/bin/bash", [path.join(ROOT, "bin", tool), ...args], { env: hostEnv(fake, { CLAUDE_PLUGIN_DATA: data, ...env }), encoding: "utf8", timeout: 90000 })
}

const readLines = (file) => (fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "").split("\n")
const cliRuns = (fake, tool) => readLines(fake.log).filter((l) => l.includes(`bin/lib/${tool}.mjs`))
const probeRuns = (fake) => readLines(fake.probes).filter((l) => l !== "")
// The NODE_PATH the launcher handed the CLI: one line per CLI start (the log holds nothing else).
const cliNodePaths = (fake) => readLines(fake.nodePaths).filter((_, i, a) => i < a.length - 1)
// The CLAUDE_PLUGIN_DATA the CLI got, one line per CLI start ("<unset>" when it was not set).
const cliPluginData = (fake) => readLines(fake.pluginData).filter((l) => l !== "")

test("bare pick_node accepts Node 26 and refuses 21 and 27", () => {
  const n26 = fakeNode(26)
  const r = pick(n26)
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout.trim(), n26.bin)
  for (const m of [21, 27]) assert.equal(pick(fakeNode(m)).status, 1, `Node ${m} is outside the native range`)
})

test("pick_node 18 (MIN only) has no upper bound and still enforces the minimum", () => {
  for (const m of [20, 30]) {
    const f = fakeNode(m)
    const r = pick(f, "18")
    assert.equal(r.status, 0, `Node ${m}: ${r.stderr}`)
    assert.equal(r.stdout.trim(), f.bin)
  }
  assert.equal(pick(fakeNode(17), "18").status, 1, "Node 17 is below MIN 18")
  assert.equal(pick(fakeNode(20)).status, 1, "bare pick_node must keep the native range")
})

test("pick_node MIN MAX honours both bounds", () => {
  assert.equal(pick(fakeNode(24), "20 24").status, 0)
  assert.equal(pick(fakeNode(25), "20 24").status, 1)
  assert.equal(pick(fakeNode(19), "20 24").status, 1)
})

// Two in-range Nodes: fake 26 first on PATH, fake 22 only among the fixed candidates.
function twoNodes() {
  const n26 = fakeNode(26)
  const n22 = fakeNode(22)
  return { n26, n22, env: { THREEP_NODE_CANDIDATES: n22.bin } }
}

test("bare pick_node returns the first in-range Node on PATH, then the fixed candidates", () => {
  const { n26, n22, env } = twoNodes()
  assert.equal(pick(n26, "", { env }).stdout.trim(), n26.bin)
  const out = pick(fakeNode(27), "", { env })
  assert.equal(out.status, 0, out.stderr)
  assert.equal(out.stdout.trim(), n22.bin, "PATH holds an out-of-range Node: the in-range candidate is taken")
})

test("the launcher runs trddgrep on the index path with no launcher line and no --no-index", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData(), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr, "")
  const runs = cliRuns(f, "trddgrep")
  assert.equal(runs.length, 1)
  assert.ok(!runs[0].split(" ").includes("--no-index"), runs[0])
})

// WHY: the launcher used to ask the picked Node for its ABI again (-p process.versions.modules) although the picker had
// just read it from its own probe: one extra Node start on every trddgrep/prrdgrep/specgrep call, a hot path.
test("the launcher probes the picked Node exactly once (the picker probe), with and without a data dir", () => {
  for (const [label, data] of [
    ["a data dir", mkData()],
    ["a data dir with a stale .node-abi stamp", mkData({ stamp: "1" })],
    ["no data dir", path.join(tmp("none"), "other")],
  ]) {
    const f = fakeNode(22)
    const r = launch("trddgrep", f, data, ["--design-dir", mkDesign(), "--porcelain"])
    assert.equal(r.status, 0, `${label}: ${r.stderr}`)
    const probes = probeRuns(f)
    assert.equal(probes.length, 1, `${label}: the launcher spawned the picked Node ${probes.length} times for probes: ${probes.join(" | ")}`)
    assert.match(probes[0], /v\.node\.split/, `${label}: the one probe must be the picker probe`)
  }
})

test("a lone --version keeps its frozen one-line answer and gets no --no-index, with a stale .node-abi stamp in DATA", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ stamp: "1" }), ["--version"])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^3-pillars-tasks-management \S+\n$/)
  assert.equal(r.stderr, "")
  assert.deepEqual(cliRuns(f, "trddgrep")[0].split(" ").slice(-1), ["--version"])
})

test("no launcher prints an ABI warning or adds --no-index, whatever .node-abi stamp an older install left in DATA", () => {
  for (const tool of ["trddgrep", "prrdgrep", "specgrep"]) {
    for (const stamp of [null, "1", String(Number(REAL_ABI) + 1)]) {
      const f = fakeNode(22)
      const r = launch(tool, f, mkData({ stamp }), ["--design-dir", mkDesign()])
      assert.doesNotMatch(r.stderr, /unknown option --no-index/, `${tool} ${stamp}: ${r.stderr}`)
      assert.doesNotMatch(r.stderr, /built for Node ABI|answering from the corpus walk/, `${tool} ${stamp}: ${r.stderr}`)
      assert.ok(!cliRuns(f, tool)[0].split(" ").includes("--no-index"), `${tool} ${stamp}`)
    }
  }
})

test("a host with only Node 26 runs trddgrep; a host with only Node 27 or 21 is refused with exit 2", () => {
  const ok = fakeNode(26)
  const r = launch("trddgrep", ok, mkData(), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  for (const m of [27, 21]) {
    const no = launch("trddgrep", fakeNode(m), mkData(), ["--design-dir", mkDesign(), "--porcelain"])
    assert.equal(no.status, 2, `Node ${m}: ${no.stderr}`)
    assert.match(no.stderr, /needs Node 22-26/)
  }
})

// A launcher copy in the cache layout <cfg>/plugins/cache/mkt/3-pillars-tasks-management/1.0.0 (scripts/ and bin/lib/ linked
// to the repo); its derived DATA dir is <cfg>/plugins/data/3-pillars-tasks-management-mkt, created empty.
function cacheInstall(cfg) {
  const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
  fs.mkdirSync(path.join(root, "bin"), { recursive: true })
  fs.copyFileSync(path.join(ROOT, "bin", "trddgrep"), path.join(root, "bin", "trddgrep"))
  fs.chmodSync(path.join(root, "bin", "trddgrep"), 0o755)
  for (const d of ["scripts", path.join("bin", "lib")]) fs.symlinkSync(path.join(ROOT, d), path.join(root, d))
  const own = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt")
  fs.mkdirSync(own, { recursive: true })
  return { root, own }
}
// --no-index: these tests are about the data dir the launcher handles, not about the index.
const runInstalled = (root, f, env) => spawnSync("/bin/bash", [path.join(root, "bin", "trddgrep"), "--design-dir", mkDesign(), "--porcelain", "--no-index"], { env: hostEnv(f, env), encoding: "utf8", timeout: 90000 })
// WHY (TRDD-XIVKGKWM): the launcher once prepended <DATA>/node_modules to NODE_PATH for better-sqlite3 (removed), so these tests
// read the chosen data dir from it. It adds nothing now: true when no entry of the NODE_PATH the CLI got names any of dirs
// (an inherited NODE_PATH passes through unchanged and is not an entry of ours).
const addsNoEntry = (f, ...dirs) => {
  const seen = cliNodePaths(f)
  assert.equal(seen.length, 1, `one CLI start expected: ${seen.join(" | ")}`)
  const entries = seen[0].split(path.delimiter)
  return dirs.every((dir) => !entries.includes(path.join(dir, "node_modules")))
}

// WHY: a janitor hook runs with the JANITOR's CLAUDE_PLUGIN_DATA, and a sibling plugin's hooks with a dir whose name starts
// with ours (3-pillars-tasks-management-kanban-<mkt>); calling trddgrep from either must not take the data dir from that value.
// The plugin root sits in a cache layout (<x>/plugins/cache/<mkt>/<plugin>/<ver>), so the launcher must always use the DATA
// dir derived from its own path.
test("in a cache-layout install an inherited CLAUDE_PLUGIN_DATA (the janitor's, a sibling plugin's) adds no NODE_PATH entry, neither for it nor for the derived dir", () => {
  for (const name of ["ai-maestro-janitor-mkt", "3-pillars-tasks-management-kanban-mkt"]) {
    const base = fs.realpathSync(tmp("cfg"))
    const { root, own } = cacheInstall(base)
    const foreign = path.join(base, "plugins", "data", name)
    fs.mkdirSync(foreign, { recursive: true })
    const f = fakeNode(22)
    const r = runInstalled(root, f, { CLAUDE_PLUGIN_DATA: foreign })
    assert.equal(r.status, 0, `${name}: ${r.stderr}`)
    assert.ok(addsNoEntry(f, own, foreign), `${name}: the launcher added a data-dir NODE_PATH entry: ${cliNodePaths(f).join(" | ")}`)
  }
})

// WHY: a CLAUDE_CONFIG_DIR can itself sit under a path containing /plugins/cache/; the match must anchor on the LAST
// /plugins/cache/ segment, or the first-segment match reads marketplace/plugin/version from the wrong place, finds a fifth
// path part, derives nothing and silently takes no data dir at all (since TRDD-XIVKGKWM no NODE_PATH entry is added either way).
test("a CLAUDE_CONFIG_DIR whose own path contains /plugins/cache/ still runs the launcher and adds no NODE_PATH entry for the derived dir", () => {
  const cfg = path.join(fs.realpathSync(tmp("cfg2")), "plugins", "cache", "outer")
  fs.mkdirSync(cfg, { recursive: true })
  const { root, own } = cacheInstall(cfg)
  const f = fakeNode(22)
  const r = runInstalled(root, f, {})
  assert.equal(r.status, 0, r.stderr)
  assert.ok(addsNoEntry(f, own), `the launcher added a data-dir NODE_PATH entry: ${cliNodePaths(f).join(" | ")}`)
})

// WHY (TRDD-XIVKGKWM): the data dir the launcher derives from an installed cache layout no longer feeds NODE_PATH, so the only
// thing left that depends on it is which CLAUDE_PLUGIN_DATA reaches the CLI: an inherited value that equals the derived dir
// stays, any other is unset. The sibling named 3-pillars-tasks-management-kanban-mkt is the discriminating case: a dev-checkout
// (derived "") branch would keep it by its name, so this fails if the derivation is forced empty or anchors on the FIRST
// /plugins/cache/ segment (the nested layout below). Both layouts are checked.
test("in a cache-layout install (plain and nested under /plugins/cache/) the CLI sees an inherited CLAUDE_PLUGIN_DATA only when it equals the derived dir", () => {
  for (const [label, outer] of [["plain", []], ["nested", ["plugins", "cache", "outer"]]]) {
    const cfg = path.join(fs.realpathSync(tmp("cfg5")), ...outer)
    fs.mkdirSync(cfg, { recursive: true })
    const { root, own } = cacheInstall(cfg)
    const sibling = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-kanban-mkt")
    fs.mkdirSync(sibling, { recursive: true })
    const same = fakeNode(22)
    assert.equal(runInstalled(root, same, { CLAUDE_PLUGIN_DATA: own }).status, 0)
    assert.deepEqual(cliPluginData(same), [own], `${label}: an inherited CLAUDE_PLUGIN_DATA equal to the derived dir must reach the CLI`)
    const other = fakeNode(22)
    assert.equal(runInstalled(root, other, { CLAUDE_PLUGIN_DATA: sibling }).status, 0)
    assert.deepEqual(cliPluginData(other), ["<unset>"], `${label}: a sibling plugin's CLAUDE_PLUGIN_DATA must not reach the CLI`)
  }
})

// WHY: every janitor-hook call inherits the janitor's CLAUDE_PLUGIN_DATA, and stderr of these tools carries the exit-3
// omitted-card names the janitor parses: any note about an inherited dir would pollute that channel on every call.
test("an inherited CLAUDE_PLUGIN_DATA naming another plugin is ignored with NO stderr output at all", () => {
  const cfg = fs.realpathSync(tmp("cfg3"))
  const { root } = cacheInstall(cfg)
  const janitor = path.join(cfg, "plugins", "data", "ai-maestro-janitor-mkt")
  fs.mkdirSync(janitor, { recursive: true })
  const r = runInstalled(root, fakeNode(22), { CLAUDE_PLUGIN_DATA: janitor })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr, "")
})

// WHY silence for a value that differs but is NAMED 3-pillars-tasks-management-*: a data-dir name cannot tell this plugin
// (marketplace "kanban-mkt") from a sibling plugin "3-pillars-tasks-management-kanban", so a note would be wrong half the
// time, and stderr carries the exit-3 omitted-card names the janitor parses.
test("an inherited CLAUDE_PLUGIN_DATA named 3-pillars-tasks-management-* is ignored for the derived dir with NO stderr output, like the derived dir itself", () => {
  const cfg = fs.realpathSync(tmp("cfg4"))
  const { root, own } = cacheInstall(cfg)
  const sibling = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-kanban-mkt")
  fs.mkdirSync(sibling, { recursive: true })
  for (const inherited of [sibling, own, `${own}/`]) {
    const r = runInstalled(root, fakeNode(22), { CLAUDE_PLUGIN_DATA: inherited })
    assert.equal(r.status, 0, r.stderr)
    assert.equal(r.stderr, "", `CLAUDE_PLUGIN_DATA=${inherited}`)
  }
})
// TRDD-VA8SPL2P: the <DATA>/bin shim hands its DATA dir over as THREEP_DATA_DIR (it must not write the harness-reserved
// CLAUDE_PLUGIN_DATA). Each case below checks that no <DATA>/node_modules entry reaches the CLI in NODE_PATH (TRDD-XIVKGKWM).
function dataIn(parent, name) {
  const dir = path.join(parent, name)
  fs.mkdirSync(dir, { recursive: true })
  return dir
}

test("dev checkout: a THREEP_DATA_DIR named 3-pillars-tasks-management-* plus a foreign inherited CLAUDE_PLUGIN_DATA add no NODE_PATH entry", () => {
  const base = fs.realpathSync(tmp("tdd1"))
  const shim = dataIn(base, "3-pillars-tasks-management-x")
  const foreign = dataIn(base, "ai-maestro-janitor-x")
  const f = fakeNode(22)
  const r = launch("trddgrep", f, foreign, ["--design-dir", mkDesign(), "--porcelain"], { THREEP_DATA_DIR: shim })
  assert.equal(r.status, 0, r.stderr)
  assert.ok(addsNoEntry(f, shim, foreign), `the launcher added a data-dir NODE_PATH entry: ${cliNodePaths(f).join(" | ")}`)
})

test("dev checkout: a THREEP_DATA_DIR with another name plus an inherited CLAUDE_PLUGIN_DATA named 3-pillars-tasks-management-* add no NODE_PATH entry", () => {
  const base = fs.realpathSync(tmp("tdd2"))
  const stray = dataIn(base, "ai-maestro-janitor-x")
  const own = dataIn(base, "3-pillars-tasks-management-y")
  const f = fakeNode(22)
  const r = launch("trddgrep", f, own, ["--design-dir", mkDesign(), "--porcelain"], { THREEP_DATA_DIR: stray })
  assert.equal(r.status, 0, r.stderr)
  assert.ok(addsNoEntry(f, own, stray), `the launcher added a data-dir NODE_PATH entry: ${cliNodePaths(f).join(" | ")}`)
})

test("an installed (cache layout) launcher with THREEP_DATA_DIR set adds no NODE_PATH entry for it or for the derived dir", () => {
  const cfg = fs.realpathSync(tmp("tdd3"))
  const { root, own } = cacheInstall(cfg)
  const shim = dataIn(fs.realpathSync(tmp("tdd3b")), "3-pillars-tasks-management-x")
  const f = fakeNode(22)
  const r = runInstalled(root, f, { THREEP_DATA_DIR: shim })
  assert.equal(r.status, 0, r.stderr)
  assert.ok(addsNoEntry(f, own, shim), `the launcher added a data-dir NODE_PATH entry in an installed copy: ${cliNodePaths(f).join(" | ")}`)
})
// WHY: the three launchers are one script whose tool is its own name; a fix applied to one copy only (as the DATA-dir
// fixes could be) would leave prrdgrep or specgrep loading another plugin's modules.
test("bin/trddgrep, bin/prrdgrep and bin/specgrep are byte-identical", () => {
  const t = fs.readFileSync(path.join(ROOT, "bin", "trddgrep"))
  for (const n of ["prrdgrep", "specgrep"]) assert.ok(fs.readFileSync(path.join(ROOT, "bin", n)).equals(t), `bin/${n} differs from bin/trddgrep`)
})
