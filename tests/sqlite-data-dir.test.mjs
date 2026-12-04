// TRDD-XIVKGKWM: the index engine is the built-in node:sqlite, so the former THREEP_DEPS_DIR package-resolution cases are gone (decoy
// package, symlinked node_modules, not-installed message). Kept: the launcher cases (the launchers still export THREEP_DEPS_DIR until
// their own increment drops it) and the warn-once case. Temp dirs only, cleaned in finally; every child has a timeout.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
// POSIX only: the bash launcher, the ":"-joined PATH and the symlinks below do not run on Windows.
const POSIX = process.platform === "win32" ? "POSIX-only test (bash launcher, ':' PATH, symlinks)" : false
const SKIP = POSIX
const tmp = (l) => fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), `3p-sqlite-${l}-`)))
const COMMON = { PATH: `${path.dirname(process.execPath)}:/usr/bin:/bin`, THREEP_NODE_CANDIDATES: "" }

// A package dir with a copy of the built bundle in lib/ and an empty design folder.
function mkPackage(root) {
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

// TRDD-UCPMCQ7J (#38): an unavailable index engine warns ONCE per session (made unavailable with NODE_OPTIONS=--no-experimental-sqlite). The stamp lives under the fake HOME, so a
// fresh tmp("home") is a fresh host: the same CLAUDE_SESSION_ID across two runs is the same session, a different id is
// a new one, and no id at all is never suppressed.
const WARN = /the index could not answer/
const FALLBACK = /falling back to the corpus walk/
const runNoDeps = (root, design, home, session) =>
  runBundle(root, design, home, { NODE_OPTIONS: "--no-experimental-sqlite", ...(session === undefined ? {} : { CLAUDE_SESSION_ID: session }) })

test("an unavailable index engine warns once in a session, again in a new session, and always without a session id", { skip: SKIP }, () => {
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
