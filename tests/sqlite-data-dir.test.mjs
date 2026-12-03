// TRDD-TC6JUP7D: in a marketplace install Claude Code's automatic npm install puts an UNBUILT better-sqlite3 in
// <cache>/<version>/node_modules, and Node resolves that parent folder before NODE_PATH. The launchers export THREEP_DEPS_DIR (the
// plugin data folder) and the bundle must load better-sqlite3 from there. The decoy package in these tests throws when loaded,
// so a load from the folder next to the bundle fails loudly. Temp dirs only, cleaned in finally; every child has a timeout.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const BUILT = fs.existsSync(path.join(REPO, "node_modules", "better-sqlite3", "build", "Release", "better_sqlite3.node"))
// POSIX only: the bash launcher, the ":"-joined PATH and the symlinks below do not run on Windows.
const POSIX = process.platform === "win32" ? "POSIX-only test (bash launcher, ':' PATH, symlinks)" : false
const SKIP = POSIX || (BUILT ? false : "the dev checkout has no built better-sqlite3 (npm test builds it through scripts/ensure-dev-binding.sh)")
const tmp = (l) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `3p-sqlite-${l}-`)))
const COMMON = { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, THREEP_NODE_CANDIDATES: "" }

// A package dir whose node_modules holds a decoy better-sqlite3 (throws on load) and a copy of the built bundle in lib/.
function mkPackage(root) {
  const decoy = path.join(root, "node_modules", "better-sqlite3")
  fs.mkdirSync(decoy, { recursive: true })
  fs.writeFileSync(path.join(decoy, "package.json"), JSON.stringify({ name: "better-sqlite3", main: "index.js" }))
  fs.writeFileSync(path.join(decoy, "index.js"), "throw new Error('DECOY cache copy loaded')\n")
  fs.mkdirSync(path.join(root, "lib"))
  fs.copyFileSync(path.join(REPO, "bin", "lib", "trddgrep.mjs"), path.join(root, "lib", "trddgrep.mjs"))
  const design = path.join(root, "design")
  fs.mkdirSync(path.join(design, "tasks"), { recursive: true })
  return design
}
const runBundle = (root, design, home, env) =>
  spawnSync(process.execPath, [path.join(root, "lib", "trddgrep.mjs"), "--design-dir", design, "--porcelain"], {
    // The registry excludes corpora inside TMPDIR; the fake HOME must stay separate.
    env: { ...COMMON, ...env, HOME: home, TMPDIR: root },
    encoding: "utf8",
    timeout: 30000,
  })

test("THREEP_DEPS_DIR with a plain node_modules folder (as a real install has) loads the built module, never the decoy", { skip: SKIP }, async () => {
  const root = tmp("pkg")
  const data = tmp("data")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    for (const pkg of ["better-sqlite3", "bindings", "file-uri-to-path"]) fs.cpSync(path.join(REPO, "node_modules", pkg), path.join(data, "node_modules", pkg), { recursive: true, dereference: true })
    const r = runBundle(root, design, home, { THREEP_DEPS_DIR: data })
    assert.equal(r.status, 0, r.stderr)
    assert.doesNotMatch(r.stderr, /DECOY|unavailable|falling back/, r.stderr)
    assert.ok(fs.readdirSync(design).some((f) => f.endsWith("_index_3ps.db")), "no index file was built: " + fs.readdirSync(design).join(", "))
    await assert.rejects(fs.promises.access(path.join(home, ".claude", "3-pillars", "corpora.json")), { code: "ENOENT" })
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(data, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("THREEP_DEPS_DIR reached through a symlinked node_modules loads the built module, never the decoy", { skip: SKIP }, () => {
  const root = tmp("pkg")
  const data = tmp("data")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    fs.symlinkSync(path.join(REPO, "node_modules"), path.join(data, "node_modules"))
    const r = runBundle(root, design, home, { THREEP_DEPS_DIR: data })
    assert.equal(r.status, 0, r.stderr)
    assert.doesNotMatch(r.stderr, /DECOY|unavailable|falling back/, r.stderr)
    assert.ok(fs.readdirSync(design).some((f) => f.endsWith("_index_3ps.db")), "no index file was built: " + fs.readdirSync(design).join(", "))
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(data, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("THREEP_DEPS_DIR naming a folder with no better-sqlite3 fails with the not-installed message, never the decoy", { skip: SKIP }, () => {
  const root = tmp("pkg")
  const empty = tmp("empty")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    const r = runBundle(root, design, home, { THREEP_DEPS_DIR: empty })
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stderr, /is not installed in the plugin data folder/, r.stderr)
    assert.ok(r.stderr.includes(path.basename(empty)), r.stderr)
    assert.match(r.stderr, /falling back to the corpus walk/, r.stderr)
    assert.doesNotMatch(r.stderr, /DECOY/, r.stderr)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(empty, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("THREEP_DEPS_DIR with a trailing slash still names the data folder in the not-installed message", { skip: SKIP }, () => {
  const root = tmp("pkg")
  const empty = tmp("empty")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    const r = runBundle(root, design, home, { THREEP_DEPS_DIR: empty + "/" })
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stderr, /is not installed in the plugin data folder/, r.stderr)
    assert.ok(r.stderr.includes(path.basename(empty)), r.stderr)
    assert.match(r.stderr, /falling back to the corpus walk/, r.stderr)
    assert.doesNotMatch(r.stderr, /DECOY/, r.stderr)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(empty, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("control: with THREEP_DEPS_DIR unset the bundle loads the copy next to it (the decoy), so the tests above make a real index attempt", { skip: SKIP }, () => {
  const root = tmp("pkg")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    const r = runBundle(root, design, home, {})
    assert.match(r.stderr, /DECOY cache copy loaded/, r.stderr)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

// A plugin root with the bash launcher and a stub bundle that prints THREEP_DEPS_DIR; scripts/ is linked from the repo.
function mkLauncherRoot(root) {
  fs.mkdirSync(path.join(root, "bin", "lib"), { recursive: true })
  fs.copyFileSync(path.join(REPO, "bin", "trddgrep"), path.join(root, "bin", "trddgrep"))
  fs.chmodSync(path.join(root, "bin", "trddgrep"), 0o755)
  fs.copyFileSync(path.join(REPO, "bin", "trddgrep.mjs"), path.join(root, "bin", "trddgrep.mjs"))
  fs.symlinkSync(path.join(REPO, "scripts"), path.join(root, "scripts"))
  fs.writeFileSync(
    path.join(root, "bin", "lib", "trddgrep.mjs"),
    'const v = process.env.THREEP_DEPS_DIR\nprocess.stdout.write(JSON.stringify({ deps: v === undefined ? null : v }) + "\\n")\n',
  )
}
// entry "bash" runs bin/trddgrep through /bin/bash; entry "node" runs the Node entry bin/trddgrep.mjs.
const launch = (root, home, env, entry = "bash") => {
  const argv = entry === "bash" ? ["/bin/bash", [path.join(root, "bin", "trddgrep"), "x"]] : [process.execPath, [path.join(root, "bin", "trddgrep.mjs"), "x"]]
  const r = spawnSync(argv[0], argv[1], { env: { ...COMMON, HOME: home, ...env }, encoding: "utf8", timeout: 30000 })
  assert.equal(r.status, 0, r.stderr)
  return JSON.parse(r.stdout.trim().split("\n").pop()).deps
}

test("the bash launcher exports THREEP_DEPS_DIR as the plugin data folder for a cache-layout install", { skip: POSIX }, () => {
  const cfg = tmp("cfg")
  const home = tmp("home")
  try {
    const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, {}), path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt"))
  } finally {
    fs.rmSync(cfg, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("the bash launcher clears an inherited THREEP_DEPS_DIR in a dev checkout", { skip: POSIX }, () => {
  const base = tmp("dev")
  const home = tmp("home")
  try {
    const root = path.join(base, "checkout")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, { THREEP_DEPS_DIR: "/inherited/leak" }), null)
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("the node entry passes THREEP_DEPS_DIR as the plugin data folder for a cache-layout install", { skip: POSIX }, () => {
  const cfg = tmp("cfg")
  const home = tmp("home")
  try {
    const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, {}, "node"), path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt"))
  } finally {
    fs.rmSync(cfg, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("the node entry drops an inherited THREEP_DEPS_DIR in a dev checkout", { skip: POSIX }, () => {
  const base = tmp("dev")
  const home = tmp("home")
  try {
    const root = path.join(base, "checkout")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, { THREEP_DEPS_DIR: "/inherited/leak" }, "node"), null)
  } finally {
    fs.rmSync(base, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("the bash launcher overwrites an inherited THREEP_DEPS_DIR with the data folder of a cache-layout install", { skip: POSIX }, () => {
  const cfg = tmp("cfg")
  const home = tmp("home")
  try {
    const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, { THREEP_DEPS_DIR: "/inherited/leak" }), path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt"))
  } finally {
    fs.rmSync(cfg, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

test("the node entry overwrites an inherited THREEP_DEPS_DIR with the data folder of a cache-layout install", { skip: POSIX }, () => {
  const cfg = tmp("cfg")
  const home = tmp("home")
  try {
    const root = path.join(cfg, "plugins", "cache", "mkt", "3-pillars-tasks-management", "1.0.0")
    mkLauncherRoot(root)
    assert.equal(launch(root, home, { THREEP_DEPS_DIR: "/inherited/leak" }, "node"), path.join(cfg, "plugins", "data", "3-pillars-tasks-management-mkt"))
  } finally {
    fs.rmSync(cfg, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})

// TRDD-UCPMCQ7J (#38): a missing native dependency warns ONCE per session. The stamp lives under the fake HOME, so a
// fresh tmp("home") is a fresh host: the same CLAUDE_SESSION_ID across two runs is the same session, a different id is
// a new one, and no id at all is never suppressed.
const WARN = /the index could not answer/
const FALLBACK = /falling back to the corpus walk/
const runNoDeps = (root, design, home, session) =>
  runBundle(root, design, home, { THREEP_DEPS_DIR: path.join(root, "no-deps"), ...(session === undefined ? {} : { CLAUDE_SESSION_ID: session }) })

test("a missing dependency warns once in a session, again in a new session, and always without a session id", { skip: SKIP }, () => {
  const root = tmp("pkg")
  const home = tmp("home")
  try {
    const design = mkPackage(root)
    const first = runNoDeps(root, design, home, "session-A")
    assert.equal(first.status, 0, first.stderr)
    assert.match(first.stderr, WARN, first.stderr)
    assert.match(first.stderr, FALLBACK, first.stderr)
    const again = runNoDeps(root, design, home, "session-A")
    assert.equal(again.status, 0, again.stderr)
    assert.doesNotMatch(again.stderr, WARN, again.stderr)
    assert.match(again.stderr, FALLBACK, again.stderr)
    const other = runNoDeps(root, design, home, "session-B")
    assert.equal(other.status, 0, other.stderr)
    assert.match(other.stderr, WARN, other.stderr)
    for (let i = 0; i < 2; i += 1) {
      const anon = runNoDeps(root, design, home, undefined)
      assert.equal(anon.status, 0, anon.stderr)
      assert.match(anon.stderr, WARN, anon.stderr)
      assert.match(anon.stderr, FALLBACK, anon.stderr)
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
    fs.rmSync(home, { recursive: true, force: true })
  }
})
