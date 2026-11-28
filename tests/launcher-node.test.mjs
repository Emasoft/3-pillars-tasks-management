// TRDD-WSJZJBMS: the Node picker (scripts/find-node.sh pick_node) and the bin/* launchers ABI check. WHY: the
// launchers refused Node 26 although the pinned better-sqlite3 ships a Node 26 (ABI 147) prebuild, and nothing compared
// the ABI the native module was built for with the Node that runs it. Fake node binaries (small shell scripts that
// report a given major and exec the real Node for anything else) make every host shape reproducible offline. Temp HOME,
// DATA and design dirs only; every child has a timeout. THREEP_LAUNCHER_ROOT may point at another copy of the plugin
// root (bin/ with its lib/ bundles, and scripts/), used to see each assertion fail on a neutered copy.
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
const LINE = /trddgrep: better-sqlite3 was built for Node ABI .* answering from the corpus walk \(--no-index\)/
const tmp = (l) => fs.mkdtempSync(path.join(os.tmpdir(), `3p-launch-${l}-`))

// A dir holding one fake `node` that answers the picker probe (the one -p whose script reads v.node.split) with
// "<major> <abi> <loads>" and the launcher ABI probe with <abi>, and execs the real Node for every other call, logging
// those argv lines to <dir>/argv.log (so a test sees whether the launcher added --no-index) and every -p probe script to
// <dir>/probes.log (so a test counts how often the launcher spawned the picked Node just to ask it something). abi defaults to the running
// Node ABI; loads is the picker dev-build load result (1 = the binary constructed a db).
function fakeNode(major, { abi = REAL_ABI, loads = 1 } = {}) {
  const dir = tmp(`node${major}`)
  const log = path.join(dir, "argv.log")
  const probes = path.join(dir, "probes.log")
  const body = [
    "#!/bin/bash",
    `if [ "$1" = -p ]; then printf "%s\\n" "$2" >> "${probes}"; case "$2" in *v.node.split*) echo "${major} ${abi} ${loads}"; exit 0 ;; process.versions.modules) echo ${abi}; exit 0 ;; esac; fi`,
    `printf "%s\\n" "$*" >> "${log}"`,
    `exec "${REAL}" "$@"`,
    "",
  ].join("\n")
  fs.writeFileSync(path.join(dir, "node"), body, { mode: 0o755 })
  return { dir, bin: path.join(dir, "node"), log, probes }
}

// No real Node reachable: PATH holds only the fake and the system tools, the fixed candidates are emptied and nvm points
// at an empty dir (fnm is not on /usr/bin:/bin).
function hostEnv(fake, extra = {}) {
  return { PATH: `${fake.dir}:/usr/bin:/bin`, HOME: tmp("home"), NVM_DIR: tmp("nvm"), THREEP_NODE_CANDIDATES: "", ...extra }
}

function pick(fake, args = "", { root = ROOT, env = {} } = {}) {
  return spawnSync("/bin/bash", ["-c", `. "${root}/scripts/find-node.sh"; pick_node ${args}`], { env: hostEnv(fake, env), encoding: "utf8", timeout: 20000 })
}

// A DATA dir as the deps install leaves it. binary: "real" = node_modules symlinked to the repo build (loads under the
// running Node), "fake" = an empty .node file (never loaded: the launcher must not reach the native module), null = none.
function mkData({ binary, abi }) {
  // Named like a real data dir of this plugin (<plugin>-<marketplace>): the launcher ignores a CLAUDE_PLUGIN_DATA whose
  // basename does not start with the plugin name (it belongs to another plugin, e.g. the janitor).
  const data = path.join(tmp("data"), "3-pillars-tasks-management-test")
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

function launch(tool, fake, data, args, env = {}) {
  return spawnSync("/bin/bash", [path.join(ROOT, "bin", tool), ...args], { env: hostEnv(fake, { CLAUDE_PLUGIN_DATA: data, ...env }), encoding: "utf8", timeout: 30000 })
}

const cliRuns = (fake, tool) => (fs.existsSync(fake.log) ? fs.readFileSync(fake.log, "utf8") : "").split("\n").filter((l) => l.includes(`bin/lib/${tool}.mjs`))
const probeRuns = (fake) => (fs.existsSync(fake.probes) ? fs.readFileSync(fake.probes, "utf8") : "").split("\n").filter((l) => l !== "")

test("bare pick_node accepts Node 26 (the pinned better-sqlite3 ships an ABI 147 prebuild) and refuses 21 and 27", () => {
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
function twoNodes(p26, p22) {
  const n26 = fakeNode(26, p26)
  const n22 = fakeNode(22, p22)
  return { n26, n22, env: { THREEP_NODE_CANDIDATES: n22.bin } }
}

test("bare pick_node prefers the in-range Node whose ABI matches THREEP_NODE_ABI over the first one on PATH", () => {
  const { n26, n22, env } = twoNodes({ abi: "147" }, { abi: "127" })
  const r = pick(n26, "", { env: { ...env, THREEP_NODE_ABI: "127" } })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout.trim(), n22.bin)
  const none = pick(n26, "", { env: { ...env, THREEP_NODE_ABI: "999" } })
  assert.equal(none.stdout.trim(), n26.bin, "no ABI match: the first in-range Node, for the launcher check to handle")
})

test("dev checkout (no stamp, binary in <root>/node_modules): bare pick_node prefers the Node that loads it", () => {
  const root = tmp("devroot")
  fs.mkdirSync(path.join(root, "scripts"))
  fs.copyFileSync(path.join(ROOT, "scripts", "find-node.sh"), path.join(root, "scripts", "find-node.sh"))
  const rel = path.join(root, "node_modules", "better-sqlite3", "build", "Release")
  fs.mkdirSync(rel, { recursive: true })
  fs.writeFileSync(path.join(rel, "better_sqlite3.node"), "")
  const { n26, n22, env } = twoNodes({ loads: 0 }, { loads: 1 })
  const r = pick(n26, "", { root, env })
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stdout.trim(), n22.bin)
})

test("the launcher passes the .node-abi stamp to the picker, so the matching Node runs trddgrep on the index path", () => {
  // WHY the PATH-first fake gets an ABI derived from REAL_ABI, not the literal "147": the stamp and the fake 22 both carry
  // REAL_ABI (the ABI of the Node running this test). Under a Node 26 test run REAL_ABI is 147, so a hard-coded "147" made
  // the PATH-first fake match the stamp too and the picker rightly kept it (a test defect, not a launcher one).
  const { n26, n22, env } = twoNodes({ abi: String(Number(REAL_ABI) + 1) }, {})
  const r = launch("trddgrep", n26, mkData({ binary: "real", abi: REAL_ABI }), ["--design-dir", mkDesign(), "--porcelain"], env)
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  assert.equal(cliRuns(n26, "trddgrep").length, 0, "the PATH-first Node 26 ran although the stamp names the 22 ABI")
  assert.equal(cliRuns(n22, "trddgrep").length, 1)
})

test("a matching .node-abi stamp runs trddgrep on the index path, with no launcher line", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ binary: "real", abi: REAL_ABI }), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  const runs = cliRuns(f, "trddgrep")
  assert.equal(runs.length, 1)
  assert.ok(!runs[0].split(" ").includes("--no-index"), runs[0])
})

// WHY: the launcher used to ask the picked Node for its ABI again (-p process.versions.modules) although the picker had
// just read it from its own probe: one extra Node start on every trddgrep/prrdgrep/specgrep call, a hot path.
test("the launcher probes the picked Node exactly once (the picker probe), with a matching stamp, a mismatch and no stamp", () => {
  for (const [label, data] of [
    ["matching stamp", mkData({ binary: "real", abi: REAL_ABI })],
    ["mismatched stamp", mkData({ binary: "fake", abi: "1" })],
    ["no native module", mkData({ binary: null, abi: null })],
  ]) {
    const f = fakeNode(22)
    const r = launch("trddgrep", f, data, ["--design-dir", mkDesign(), "--porcelain"])
    assert.equal(r.status, 0, `${label}: ${r.stderr}`)
    const probes = probeRuns(f)
    assert.equal(probes.length, 1, `${label}: the launcher spawned the picked Node ${probes.length} times for probes: ${probes.join(" | ")}`)
    assert.match(probes[0], /v\.node\.split/, `${label}: the one probe must be the picker probe`)
  }
})
test("a mismatched .node-abi stamp runs trddgrep with --no-index and exactly one stderr line, never loading the module", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ binary: "fake", abi: "1" }), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  assert.equal(r.stderr.split("\n").filter((l) => LINE.test(l)).length, 1, r.stderr)
  assert.doesNotMatch(r.stderr, /index could not answer/)
  assert.ok(cliRuns(f, "trddgrep")[0].split(" ").includes("--no-index"))
})

test("a missing .node-abi stamp with the native module present is treated as a mismatch", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ binary: "fake", abi: null }), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, LINE)
  assert.ok(cliRuns(f, "trddgrep")[0].split(" ").includes("--no-index"))
})

test("no native module in DATA: no stamp check, no --no-index, no launcher line", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ binary: null, abi: null }), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  assert.doesNotMatch(r.stderr, LINE)
  assert.ok(!cliRuns(f, "trddgrep")[0].split(" ").includes("--no-index"))
})

test("a lone --version keeps its frozen one-line answer under a mismatch (no --no-index appended)", () => {
  const f = fakeNode(22)
  const r = launch("trddgrep", f, mkData({ binary: "fake", abi: "1" }), ["--version"])
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stdout, /^3-pillars-tasks-management \S+\n$/)
  assert.equal(r.stderr, "")
  assert.deepEqual(cliRuns(f, "trddgrep")[0].split(" ").slice(-1), ["--version"])
})

test("prrdgrep and specgrep never load better-sqlite3, so a mismatch neither adds --no-index nor prints the line", () => {
  for (const tool of ["prrdgrep", "specgrep"]) {
    const f = fakeNode(22)
    const r = launch(tool, f, mkData({ binary: "fake", abi: "1" }), ["--design-dir", mkDesign()])
    assert.doesNotMatch(r.stderr, /unknown option --no-index/, `${tool}: ${r.stderr}`)
    assert.doesNotMatch(r.stderr, /built for Node ABI/, `${tool}: ${r.stderr}`)
    assert.ok(!cliRuns(f, tool)[0].split(" ").includes("--no-index"))
  }
})

test("a host with only Node 26 runs trddgrep; a host with only Node 27 or 21 is refused with exit 2", () => {
  const ok = fakeNode(26)
  const r = launch("trddgrep", ok, mkData({ binary: null, abi: null }), ["--design-dir", mkDesign(), "--porcelain"])
  assert.equal(r.status, 0, r.stderr)
  for (const m of [27, 21]) {
    const no = launch("trddgrep", fakeNode(m), mkData({ binary: null, abi: null }), ["--design-dir", mkDesign(), "--porcelain"])
    assert.equal(no.status, 2, `Node ${m}: ${no.stderr}`)
    assert.match(no.stderr, /needs Node 22-26/)
  }
})


// WHY: a janitor hook runs with the JANITOR's CLAUDE_PLUGIN_DATA, and a sibling plugin's hooks with a dir whose name starts
// with ours (3-pillars-tasks-management-kanban-<mkt>); calling trddgrep from either must not take NODE_PATH and .node-abi
// from that dir. The plugin root sits in a cache layout (<x>/plugins/cache/<mkt>/<plugin>/<ver>), so the launcher must
// always use the DATA dir derived from its own path; each dir holds a fake native module with a different ABI stamp, and
// the launcher line names the stamp it read.
test("in a cache-layout install any inherited CLAUDE_PLUGIN_DATA (the janitor's, a sibling plugin's) is ignored for the derived one", () => {
  for (const name of ["ai-maestro-janitor-mkt", "3-pillars-tasks-management-kanban-mkt"]) {
    const base = fs.realpathSync(tmp("cfg"))
    const root = path.join(base, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
    fs.mkdirSync(path.join(root, "bin"), { recursive: true })
    fs.copyFileSync(path.join(ROOT, "bin", "trddgrep"), path.join(root, "bin", "trddgrep"))
    fs.chmodSync(path.join(root, "bin", "trddgrep"), 0o755)
    for (const d of ["scripts", path.join("bin", "lib")]) fs.symlinkSync(path.join(ROOT, d), path.join(root, d))
    const stamp = (dir, abi) => {
      const rel = path.join(dir, "node_modules", "better-sqlite3", "build", "Release")
      fs.mkdirSync(rel, { recursive: true })
      fs.writeFileSync(path.join(rel, "better_sqlite3.node"), "")
      fs.writeFileSync(path.join(dir, ".node-abi"), `${abi}\n`)
    }
    const own = path.join(base, "plugins", "data", "3-pillars-tasks-management-mkt")
    const foreign = path.join(base, "plugins", "data", name)
    stamp(own, "2")
    stamp(foreign, "1")
    const f = fakeNode(22)
    const r = spawnSync("/bin/bash", [path.join(root, "bin", "trddgrep"), "--design-dir", mkDesign(), "--porcelain"], { env: hostEnv(f, { CLAUDE_PLUGIN_DATA: foreign }), encoding: "utf8", timeout: 30000 })
    assert.equal(r.status, 0, `${name}: ${r.stderr}`)
    assert.match(r.stderr, /built for Node ABI 2,/, `${name}: the launcher did not read its own DATA dir: ${r.stderr}`)
    assert.doesNotMatch(r.stderr, /built for Node ABI 1,/, name)
  }
})

// A launcher copy in the cache layout <cfg>/plugins/cache/mkt/3-pillars-tasks-management/1.0.0 (scripts/ and bin/lib/ linked
// to the repo); its derived DATA dir is <cfg>/plugins/data/3-pillars-tasks-management-mkt, created empty (no native module,
// so no stamp check and nothing is loaded) unless stamp is given: a fake native module stamped with that ABI.
function cacheInstall(cfg, stamp = null) {
  const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
  fs.mkdirSync(path.join(root, "bin"), { recursive: true })
  fs.copyFileSync(path.join(ROOT, "bin", "trddgrep"), path.join(root, "bin", "trddgrep"))
  fs.chmodSync(path.join(root, "bin", "trddgrep"), 0o755)
  for (const d of ["scripts", path.join("bin", "lib")]) fs.symlinkSync(path.join(ROOT, d), path.join(root, d))
  const own = path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt")
  fs.mkdirSync(own, { recursive: true })
  if (stamp !== null) {
    const rel = path.join(own, "node_modules", "better-sqlite3", "build", "Release")
    fs.mkdirSync(rel, { recursive: true })
    fs.writeFileSync(path.join(rel, "better_sqlite3.node"), "")
    fs.writeFileSync(path.join(own, ".node-abi"), `${stamp}\n`)
  }
  return { root, own }
}
// --no-index: the CLI resolves better-sqlite3 from the repo behind the bin/lib/ link even when DATA holds none, so without it these
// tests would depend on the repo binding matching the Node that runs them (and print an unrelated fallback line on stderr).
const runInstalled = (root, f, env) => spawnSync("/bin/bash", [path.join(root, "bin", "trddgrep"), "--design-dir", mkDesign(), "--porcelain", "--no-index"], { env: hostEnv(f, env), encoding: "utf8", timeout: 30000 })

// WHY: a CLAUDE_CONFIG_DIR can itself sit under a path containing /plugins/cache/; the match must anchor on the LAST
// /plugins/cache/ segment, or the first-segment match reads marketplace/plugin/version from the wrong place, finds a fifth
// path part, derives nothing and silently falls back to <root>/.deps (the stamp below would then never be read).
test("a CLAUDE_CONFIG_DIR whose own path contains /plugins/cache/ still derives the data dir from the last /plugins/cache/ segment", () => {
  const cfg = path.join(fs.realpathSync(tmp("cfg2")), "plugins", "cache", "outer")
  fs.mkdirSync(cfg, { recursive: true })
  const { root } = cacheInstall(cfg, "2")
  const r = runInstalled(root, fakeNode(22), {})
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, /built for Node ABI 2,/, `the launcher did not derive its own DATA dir: ${r.stderr}`)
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
// CLAUDE_PLUGIN_DATA). A DATA dir holding a fake native module stamped with an ABI makes the launcher line name the dir it
// read, so each case below reads which dir the launcher chose from "built for Node ABI <stamp>,".
function stampedData(parent, name, abi) {
  const dir = path.join(parent, name)
  const rel = path.join(dir, "node_modules", "better-sqlite3", "build", "Release")
  fs.mkdirSync(rel, { recursive: true })
  fs.writeFileSync(path.join(rel, "better_sqlite3.node"), "")
  fs.writeFileSync(path.join(dir, ".node-abi"), `${abi}\n`)
  return dir
}

test("dev checkout: a THREEP_DATA_DIR named 3-pillars-tasks-management-* beats a foreign inherited CLAUDE_PLUGIN_DATA", () => {
  const base = fs.realpathSync(tmp("tdd1"))
  const shim = stampedData(base, "3-pillars-tasks-management-x", "1")
  const foreign = stampedData(base, "ai-maestro-janitor-x", "2")
  const r = launch("trddgrep", fakeNode(22), foreign, ["--design-dir", mkDesign(), "--porcelain"], { THREEP_DATA_DIR: shim })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, /built for Node ABI 1,/, `the launcher did not take THREEP_DATA_DIR: ${r.stderr}`)
  assert.doesNotMatch(r.stderr, /built for Node ABI 2,/)
})

test("dev checkout: a THREEP_DATA_DIR with another name is ignored for the inherited CLAUDE_PLUGIN_DATA named 3-pillars-tasks-management-*", () => {
  const base = fs.realpathSync(tmp("tdd2"))
  const stray = stampedData(base, "ai-maestro-janitor-x", "1")
  const own = stampedData(base, "3-pillars-tasks-management-y", "2")
  const r = launch("trddgrep", fakeNode(22), own, ["--design-dir", mkDesign(), "--porcelain"], { THREEP_DATA_DIR: stray })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, /built for Node ABI 2,/, `the launcher took a THREEP_DATA_DIR that is not named for this plugin: ${r.stderr}`)
  assert.doesNotMatch(r.stderr, /built for Node ABI 1,/)
})

test("an installed (cache layout) launcher ignores THREEP_DATA_DIR for the derived dir", () => {
  const cfg = fs.realpathSync(tmp("tdd3"))
  const { root } = cacheInstall(cfg, "2")
  const shim = stampedData(fs.realpathSync(tmp("tdd3b")), "3-pillars-tasks-management-x", "1")
  const r = runInstalled(root, fakeNode(22), { THREEP_DATA_DIR: shim })
  assert.equal(r.status, 0, r.stderr)
  assert.match(r.stderr, /built for Node ABI 2,/, `the launcher took THREEP_DATA_DIR in an installed copy: ${r.stderr}`)
  assert.doesNotMatch(r.stderr, /built for Node ABI 1,/)
})
// WHY: the three launchers are one script whose tool is its own name; a fix applied to one copy only (as the DATA-dir
// fixes could be) would leave prrdgrep or specgrep loading another plugin's modules.
test("bin/trddgrep, bin/prrdgrep and bin/specgrep are byte-identical", () => {
  const t = fs.readFileSync(path.join(ROOT, "bin", "trddgrep"))
  for (const n of ["prrdgrep", "specgrep"]) assert.ok(fs.readFileSync(path.join(ROOT, "bin", n)).equals(t), `bin/${n} differs from bin/trddgrep`)
})
