// The <CLAUDE_PLUGIN_DATA>/bin tool shims written by scripts/install-rules.mjs installShims (the session start ran it
// until the plugin-setup mod took the job over, TRDD-P0F9IGRW 5d) and removed by scripts/uninstall-rules.mjs. WHY: the
// janitor, and any agent without the tools on PATH, calls the FROZEN path <DATA>/bin/trddgrep; a shim that points at a
// deleted cache dir, is downgraded by an older session, or swallows the exit status breaks every caller silently. Real
// files in temp HOME, DATA and plugin-root dirs only; every child has a timeout.
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const INSTALLER = path.join(REPO, "scripts", "install-rules.mjs")
// install-rules.mjs is a module with no program entry (TRDD-ZIJRB96K): install() runs in-process with an env object.
const { install: installRules } = await import(pathToFileURL(INSTALLER).href)
const UNINSTALLER = path.join(REPO, "scripts", "uninstall-rules.mjs")
const RULES = ["prrd-design-rules.md", "trdd-design-tasks.md", "universal-kanban.md"]
const REFS = ["prrd-design-rules-full.md", "trdd-design-tasks-full.md", "universal-kanban-3p300-columns.md"]
const MARKER = "# 3-pillars-tasks-management:data-bin-shim"
// WHY (issue 52): remove every folder this file made, also when a test fails; they used to pile up in the temp folder.
const madeDirs = []
const tmp = (l) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), `3p-shim-${l}-`)); madeDirs.push(dir); return dir }
after(() => { for (const dir of madeDirs) fs.rmSync(dir, { recursive: true, force: true }) })
// Prints the inherited CLAUDE_PLUGIN_DATA it received (the shim leaves it untouched), then each argument on its own line and exits 7.
const STUB = ["#!/usr/bin/env bash", "printf 'inherited=%s\\n' \"${CLAUDE_PLUGIN_DATA:-}\"", "for a in \"$@\"; do printf '[%s]\\n' \"$a\"; done", "exit 7", ""].join("\n")
function mkRoot({ version = "0.1.0", tools = ["trddgrep", "prrdgrep"] } = {}) {
  const root = tmp("root sp'ace")
  fs.mkdirSync(path.join(root, "rules", "references"), { recursive: true })
  fs.mkdirSync(path.join(root, ".claude-plugin"), { recursive: true })
  fs.mkdirSync(path.join(root, "bin"), { recursive: true })
  for (const f of RULES) fs.copyFileSync(path.join(REPO, "rules", f), path.join(root, "rules", f))
  for (const f of REFS) fs.copyFileSync(path.join(REPO, "rules", "references", f), path.join(root, "rules", "references", f))
  fs.writeFileSync(path.join(root, ".claude-plugin", "plugin.json"), JSON.stringify({ name: "3-pillars-tasks-management", version }))
  for (const t of tools) fs.writeFileSync(path.join(root, "bin", t), STUB, { mode: 0o755 })
  fs.writeFileSync(path.join(root, "bin", "not-executable"), "data\n", { mode: 0o644 })
  // bin/lib/ holds the bundles the launchers exec (TRDD-P0F9IGRW): neither the folder nor an executable file inside it may get a
  // shim, so the "only executables get a shim" assertion below also proves installShims reads bin/ one level deep and skips folders.
  fs.mkdirSync(path.join(root, "bin", "lib"))
  fs.writeFileSync(path.join(root, "bin", "lib", "trddgrep.mjs"), STUB, { mode: 0o755 })
  return root
}

// installPath = the test plugin root and enabledPlugins true: the installer's presence gate and self check write no rule without them
function mkHome(root, janitor = {}) {
  const home = tmp("home")
  fs.mkdirSync(path.join(home, ".claude", "plugins"), { recursive: true })
  fs.writeFileSync(path.join(home, ".claude", "plugins", "installed_plugins.json"), JSON.stringify({ version: 2, plugins: { "3-pillars-tasks-management@test-market": [{ scope: "user", version: "0.1.0", installPath: root }], ...janitor } }))
  fs.writeFileSync(path.join(home, ".claude", "settings.json"), JSON.stringify({ enabledPlugins: { "3-pillars-tasks-management@test-market": true } }))
  return home
}

function install({ root, home, data, extra = {} }) {
  const env = { HOME: home, CLAUDE_PLUGIN_ROOT: root, ...extra }
  if (data !== undefined) env.CLAUDE_PLUGIN_DATA = data
  return installRules(env)
}

const shimOf = (data, t = "trddgrep") => path.join(data, "bin", t)
const stamp = (f) => { const s = fs.statSync(f, { bigint: true }); return `${s.ino}:${s.mtimeNs}` }
const runShim = (f, args = []) => spawnSync(f, args, { encoding: "utf8", timeout: 20000, env: { PATH: process.env.PATH } })
function setup(opts) { const root = mkRoot(opts); const home = mkHome(root); return { root, home, data: path.join(home, "data") } }

test("a shim is written for every executable in <root>/bin, mode 0755, with the marker, version and resolved root", () => {
  const s = setup()
  const o = install(s)
  assert.deepEqual(fs.readdirSync(path.join(s.data, "bin")).sort(), ["prrdgrep", "trddgrep"], "only executables get a shim")
  for (const t of ["prrdgrep", "trddgrep"]) {
    const f = shimOf(s.data, t)
    assert.equal(fs.statSync(f).mode & 0o777, 0o755)
    const text = fs.readFileSync(f, "utf8")
    assert.equal(text.split("\n")[1], `${MARKER} version=0.1.0`)
    assert.ok(text.includes(`# baked-root=${JSON.stringify(fs.realpathSync(s.root))}`), "the realpath of the root is not baked in")
  }
  assert.match(o.hookSpecificOutput.additionalContext, /tool shims in .*: written prrdgrep, trddgrep/)
})

test("the shim execs the launcher: arguments with spaces and quotes arrive intact and the exit status passes through", () => {
  const s = setup()
  install(s)
  const r = runShim(shimOf(s.data), ["a b", "it's", "$HOME", ""])
  assert.equal(r.status, 7, r.stderr)
  assert.equal(r.stdout, "inherited=" + String.fromCharCode(10) + "[a b]" + String.fromCharCode(10) + "[it's]" + String.fromCharCode(10) + "[$HOME]" + String.fromCharCode(10) + "[]" + String.fromCharCode(10))
})

test("a missing or non-executable launcher makes the shim exit 2 with the refresh message, no fallback", () => {
  for (const mode of ["deleted", "chmod"]) {
    const s = setup()
    install(s)
    const launcher = path.join(fs.realpathSync(s.root), "bin", "trddgrep")
    if (mode === "deleted") fs.unlinkSync(launcher)
    else fs.chmodSync(launcher, 0o644)
    const r = runShim(shimOf(s.data), ["x"])
    assert.equal(r.status, 2, `${mode}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, "")
    assert.equal(r.stderr, `3-pillars-tasks-management: ${launcher} is missing (the plugin was updated or removed); start a new Claude Code session to refresh this shim\n`)
  }
})

test("the same root and version twice rewrites nothing: inode and mtime unchanged, no shim line, no USER message", () => {
  const s = setup()
  install(s)
  const before = stamp(shimOf(s.data))
  const o = install(s)
  assert.equal(stamp(shimOf(s.data)), before)
  assert.equal(o.systemMessage, undefined)
  assert.doesNotMatch(o.hookSpecificOutput.additionalContext, /tool shims/, "an all-unchanged run printed a shim line")
})

test("a session at a newer version rewrites the shim to its own root", () => {
  const s = setup()
  install(s)
  const newer = mkRoot({ version: "0.2.0" })
  install({ ...s, root: newer })
  const text = fs.readFileSync(shimOf(s.data), "utf8")
  assert.ok(text.includes(`${MARKER} version=0.2.0`) && text.includes(JSON.stringify(fs.realpathSync(newer))), "not rewritten to the newer root")
})

test("an older session leaves a shim whose baked root still exists (no downgrade on /clear)", () => {
  const s = setup()
  const newer = mkRoot({ version: "0.2.0" })
  install({ ...s, root: newer })
  const before = fs.readFileSync(shimOf(s.data))
  const o = install(s) // s.root is 0.1.0
  assert.ok(fs.readFileSync(shimOf(s.data)).equals(before), "an older session downgraded the shim")
  assert.match(o.hookSpecificOutput.additionalContext, /left trddgrep \(version 0\.2\.0 at another existing root\)/)
})

test("a same-version session at another existing root leaves the shim", () => {
  const s = setup()
  install(s)
  const before = fs.readFileSync(shimOf(s.data))
  install({ ...s, root: mkRoot() })
  assert.ok(fs.readFileSync(shimOf(s.data)).equals(before))
})

test("an older session rewrites a shim whose baked root was deleted", () => {
  const s = setup()
  const newer = mkRoot({ version: "0.2.0" })
  install({ ...s, root: newer })
  fs.rmSync(newer, { recursive: true, force: true })
  install(s)
  const text = fs.readFileSync(shimOf(s.data), "utf8")
  assert.ok(text.includes(`${MARKER} version=0.1.0`) && text.includes(JSON.stringify(fs.realpathSync(s.root))), "a dangling shim was kept")
  assert.equal(runShim(shimOf(s.data)).status, 7)
})

test("a marked shim whose tool left <root>/bin is removed; an unmarked file, also one named like a tool, is never touched", () => {
  const s = setup()
  install(s)
  fs.mkdirSync(path.join(s.data, "bin"), { recursive: true })
  fs.writeFileSync(shimOf(s.data, "mine"), "#!/bin/sh\necho mine\n")
  fs.unlinkSync(shimOf(s.data, "prrdgrep"))
  fs.writeFileSync(shimOf(s.data, "prrdgrep"), "#!/bin/sh\necho user\n")
  fs.unlinkSync(path.join(s.root, "bin", "trddgrep"))
  const o = install(s)
  assert.ok(!fs.existsSync(shimOf(s.data, "trddgrep")), "the stale marked shim was kept")
  assert.equal(fs.readFileSync(shimOf(s.data, "mine"), "utf8"), "#!/bin/sh\necho mine\n")
  assert.equal(fs.readFileSync(shimOf(s.data, "prrdgrep"), "utf8"), "#!/bin/sh\necho user\n")
  const ctx = o.hookSpecificOutput.additionalContext
  assert.match(ctx, /removed trddgrep/)
  assert.match(ctx, /left mine \(no shim marker\)/)
  assert.match(ctx, /left prrdgrep \(no shim marker\)/)
})

test("an installed ai-maestro-janitor in the plugin list does not stop the shims being written", () => {
  const root = mkRoot()
  const home = mkHome(root, { "ai-maestro-janitor@m": [{ scope: "user", version: "3.8.5" }] })
  const data = path.join(home, "data")
  install({ root, home, data })
  assert.ok(fs.readFileSync(shimOf(data), "utf8").includes(MARKER), "no shim with a janitor listed as installed")
})

test("CLAUDE_PLUGIN_DATA unset: no shim is written anywhere", () => {
  const root = mkRoot()
  const home = mkHome(root)
  install({ root, home })
  const found = []
  const walk = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (fs.readFileSync(p, "utf8").includes(MARKER)) found.push(p) } }
  walk(home)
  assert.deepEqual(found, [])
})

test("the uninstaller removes marked shims only; an unmarked file in <DATA>/bin stays", () => {
  const s = setup()
  install(s)
  fs.writeFileSync(shimOf(s.data, "mine"), "#!/bin/sh\necho mine\n")
  const r = spawnSync(process.execPath, [UNINSTALLER, "--data-dir", s.data], { env: { PATH: process.env.PATH, HOME: s.home }, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, r.stdout)
  assert.deepEqual(fs.readdirSync(path.join(s.data, "bin")), ["mine"])
  assert.match(r.stdout, /removed .*bin\/trddgrep/)
})

test("the shim preserves inherited CLAUDE_PLUGIN_DATA and passes argv unchanged", () => {
  const s = setup()
  install(s)
  const r = spawnSync(shimOf(s.data), ["arg with spaces"], { encoding: "utf8", timeout: 20000, env: { PATH: process.env.PATH, CLAUDE_PLUGIN_DATA: "/some/other-plugin-data", STALE_SHIM_DATA: "/some/stale-data" } })
  assert.deepEqual(r.stdout.split("\n"), ["inherited=/some/other-plugin-data", "[arg with spaces]", ""])
  assert.equal(r.status, 7, r.stderr)
  assert.equal(fs.readFileSync(shimOf(s.data), "utf8").includes("STALE_SHIM_DATA"), false)
})

test("a session with AID_AUTH set gets shims like any other session", () => {
  const s = setup()
  const o = install({ ...s, extra: { AID_AUTH: "tok" } })
  assert.ok(fs.readFileSync(shimOf(s.data), "utf8").includes(MARKER), "no shim in a harness session")
  assert.equal(fs.statSync(shimOf(s.data)).mode & 0o777, 0o755)
  assert.match(o.hookSpecificOutput.additionalContext, /tool shims in .*: written prrdgrep, trddgrep/)
})

test("a marked same-root/version legacy shim drops stale export, second run unchanged", () => {
  const s = setup()
  install(s)
  const file = shimOf(s.data)
  const current = fs.readFileSync(file, "utf8")
  const retiredVariable = ["THREEP", "DATA", "DIR"].join("_")
  const legacy = current.replace("exec ", `export ${retiredVariable}=/old${String.fromCharCode(10)}exec `)
  assert.equal(legacy.includes(`export ${retiredVariable}=/old`), true)
  fs.writeFileSync(file, legacy, { mode: 0o755 })
  const first = install(s)
  const repaired = fs.readFileSync(file, "utf8")
  assert.equal(first.hookSpecificOutput.additionalContext.includes("written trddgrep"), true)
  assert.equal(repaired.includes(`export ${retiredVariable}=`), false)
  const before = stamp(file)
  const second = install(s)
  assert.equal(stamp(file), before)
  assert.equal(second.hookSpecificOutput.additionalContext?.includes("written trddgrep"), false)
})

test("a marked shim for another existing root is preserved", () => {
  const s = setup()
  const other = mkRoot()
  install({ ...s, root: other })
  const existingShimPath = shimOf(s.data)
  const current = fs.readFileSync(existingShimPath, "utf8")
  const retiredVariable = ["THREEP", "DATA", "DIR"].join("_")
  const legacy = current.replace("exec ", `export ${retiredVariable}=/old${String.fromCharCode(10)}exec `)
  assert.equal(legacy.includes(`export ${retiredVariable}=/old`), true)
  fs.writeFileSync(existingShimPath, legacy, { mode: 0o755 })
  const before = fs.readFileSync(existingShimPath)
  const beforeStamp = stamp(existingShimPath)
  const o = install(s)
  assert.equal(fs.readFileSync(existingShimPath).equals(before), true)
  assert.equal(o.hookSpecificOutput.additionalContext.includes("left trddgrep (version 0.1.0 at another existing root)"), true)
  assert.equal(stamp(existingShimPath), beforeStamp)
})
test("a crashed write's <tool>.tmp-* carrying the marker is cleaned on the next run", () => {
  const s = setup()
  install(s)
  const left = shimOf(s.data, "trddgrep.tmp-123-abcd1234")
  fs.copyFileSync(shimOf(s.data), left)
  const o = install(s)
  assert.ok(!fs.existsSync(left), "the crashed temp shim was kept")
  assert.match(o.hookSpecificOutput.additionalContext, /removed trddgrep\.tmp-123-abcd1234/)
})

test("a marked shim with an unreadable version is overwritten even though its root still exists", () => {
  const s = setup()
  install(s)
  const text = fs.readFileSync(shimOf(s.data), "utf8").replace(`${MARKER} version=0.1.0`, `${MARKER} version=garbage`)
  fs.writeFileSync(shimOf(s.data), text)
  install(s)
  assert.ok(fs.readFileSync(shimOf(s.data), "utf8").includes(`${MARKER} version=0.1.0`), "an unreadable version was left in place")
})

test("a stale marked shim written by a NEWER version whose root exists is left, not removed", () => {
  const s = setup()
  install(s)
  const newer = mkRoot({ version: "0.2.0", tools: ["newtool"] })
  const f = shimOf(s.data, "newtool")
  fs.writeFileSync(f, fs.readFileSync(shimOf(s.data), "utf8").replace(`${MARKER} version=0.1.0`, `${MARKER} version=0.2.0`).replace(JSON.stringify(fs.realpathSync(s.root)), JSON.stringify(fs.realpathSync(newer))))
  const o = install(s)
  assert.ok(fs.existsSync(f), "an older session removed a newer version's shim")
  assert.match(o.hookSpecificOutput.additionalContext, /left newtool \(stale here but written by newer version 0\.2\.0\)/)
})

test("the uninstaller without --data-dir finds the DATA dir under <config dir>/plugins/data and removes its shims", () => {
  const root = mkRoot()
  const home = mkHome(root)
  const data = path.join(home, ".claude", "plugins", "data", "3-pillars-tasks-management-market")
  install({ root, home, data })
  for (const f of RULES) fs.writeFileSync(path.join(home, ".claude", "rules", f), "# user\n") // nothing names the DATA dir
  const r = spawnSync(process.execPath, [UNINSTALLER], { env: { PATH: process.env.PATH, HOME: home }, encoding: "utf8", timeout: 20000 })
  assert.equal(r.status, 0, r.stdout)
  assert.deepEqual(fs.readdirSync(path.join(data, "bin")), [])
})

test("a plugin.json that is not JSON writes no shim: install throws, as a module has no program entry to turn it into a report", () => {
  const s = setup()
  fs.writeFileSync(path.join(s.root, ".claude-plugin", "plugin.json"), "{ not json")
  assert.throws(() => install(s), SyntaxError)
  assert.ok(!fs.existsSync(path.join(s.data, "bin")), "a shim was written without a plugin version")
})
