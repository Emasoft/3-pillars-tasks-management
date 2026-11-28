// TRDD-P0F9IGRW increment 5c: the Node scripts of the shims and rules functions (hooks/plugin-setup/logic.ts, from
// RULES_LOCK on), run for real with this Node on folders of their own under the system temp folder. WHY here and not in
// the kit: the kit answers every $.process.run with a stub, so no kit test runs a script. These tests run each script as
// the mod runs it (node -e <script> <args>, the content on stdin), race several at once for one lock, and check that the
// lock keeps out the lock of scripts/install-rules.mjs, which an older copy of the plugin still runs on the same DATA.
// The logic file is imported as TypeScript (Node 22.18 or later strips the types); the scripts run on the Node that
// PLUGIN_SETUP_SCRIPT_NODE names, else on the one running the tests. Modes and links need POSIX.
import { test as nodeTest } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import crypto from "node:crypto"
import { spawn, spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const load = (rel) => import(pathToFileURL(path.join(ROOT, rel)).href)
// WHY the skip: as in tests/plugin-setup-config.test.mjs, only a Node that strips TypeScript types can import logic.ts.
const NO_TS = process.features.typescript ? false : `Node ${process.version} does not strip TypeScript types (process.features.typescript is ${process.features.typescript}); Node 22.18 or later does by default`
const posix = process.platform !== "win32"
const test = (name, opts, fn) => (fn === undefined ? nodeTest(name, { skip: NO_TS }, opts) : nodeTest(name, { ...opts, skip: NO_TS || opts.skip }, fn))
const L = NO_TS ? null : await load("hooks/plugin-setup/logic.ts")
const IR = await load("scripts/install-rules.mjs")
const sha = (b) => crypto.createHash("sha256").update(b).digest("hex")
// The Node the scripts run on: PLUGIN_SETUP_SCRIPT_NODE when set, else this one. WHY: this file needs Node 22.18 to
// import logic.ts, while the scripts must run on any Node from 18 up (RULES_NODE_MIN, as the retired install-rules.sh
// picked one), so an older Node is tested by naming it here while a newer one runs the tests.
const NODE = process.env.PLUGIN_SETUP_SCRIPT_NODE || process.execPath

/** A folder of its own for one test, removed when the test ends, pass or fail. */
function scratch(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "p0f9-scripts-"))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return fs.realpathSync(dir)
}

/** One script as the mod runs it: { code, out (parsed JSON or null), err }. */
function run(script, args, stdin = "") {
  const r = spawnSync(NODE, ["-e", script, ...args], { input: stdin, encoding: "utf8" })
  let out
  try { out = JSON.parse(r.stdout) } catch { out = null }
  return { code: r.status, out, err: r.stderr }
}

/** The same, started without waiting, so several race for one lock. */
function start(script, args) {
  return new Promise((resolve) => {
    const child = spawn(NODE, ["-e", script, ...args], { stdio: ["ignore", "pipe", "pipe"] })
    let stdout = ""
    child.stdout.on("data", (c) => { stdout += c })
    child.on("close", (code) => resolve({ code, out: JSON.parse(stdout) }))
  })
}

/** The pid of a process that has exited: a lock naming it is held by nobody. */
function deadPid() {
  const r = spawnSync(NODE, ["-e", "process.stdout.write(String(process.pid))"], { encoding: "utf8" })
  return Number(r.stdout)
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"))
const take = (lock, pid = String(process.pid)) => run(L.LOCK_TAKE, [lock, pid, String(L.RULES_LOCK_STALE_MS)])

test("a free lock is taken with the session pid and a token, and freed only with that token", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  const got = take(lock, "4242")
  assert.equal(got.code, 0)
  assert.match(got.out.token, /^[0-9a-f]{32}$/)
  assert.deepEqual(got.out.notes, [])
  const held = readJson(lock)
  assert.equal(held.pid, 4242)
  assert.equal(held.token, got.out.token)
  assert.ok(Math.abs(Date.now() - held.startedAt) < 60_000)
  assert.deepEqual(run(L.LOCK_FREE, [lock, "f".repeat(32)]).out.notes, [`${lock} holds another session token at release; left in place`])
  assert.ok(fs.existsSync(lock))
  assert.deepEqual(run(L.LOCK_FREE, [lock, got.out.token]).out.notes, [])
  assert.equal(fs.existsSync(lock), false)
  assert.deepEqual(run(L.LOCK_FREE, [lock, got.out.token]).out.notes, [`${lock} was already gone at release`])
})

test("with no pid known the lock holds none, and is judged by its age alone", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  assert.equal(take(lock, "").code, 0)
  assert.equal("pid" in readJson(lock), false)
  const again = take(lock)
  assert.equal(again.out.token, null)
  assert.deepEqual(again.out.notes, [`another session holds ${lock} (pid unknown); skipped this session`])
})

test("a lock held by a running pid and younger than 120 s is left, and this session skips", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  // WHY 60 s and not just under 120 s: a loaded host can take seconds to start node -e, and the lock must still be young then.
  const raw = JSON.stringify({ pid: process.pid, startedAt: Date.now() - 60_000, token: "a".repeat(32) })
  fs.writeFileSync(lock, raw)
  const got = take(lock)
  assert.equal(got.out.token, null)
  assert.deepEqual(got.out.notes, [`another session holds ${lock} (pid ${process.pid}); skipped this session`])
  assert.equal(fs.readFileSync(lock, "utf8"), raw)
})

test("a lock whose pid is not running is broken at once and taken", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  const dead = deadPid()
  fs.writeFileSync(lock, JSON.stringify({ pid: dead, startedAt: Date.now(), token: "b".repeat(32) }))
  const got = take(lock)
  assert.match(got.out.token, /^[0-9a-f]{32}$/)
  assert.deepEqual(got.out.notes, [`broke a stale ${lock} (pid ${dead}, not running)`])
  assert.equal(readJson(lock).token, got.out.token)
  assert.deepEqual(fs.readdirSync(path.dirname(lock)), [L.RULES_LOCK])
})

test("a lock older than 120 s is broken even when its pid runs (a pid can be reused)", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  fs.writeFileSync(lock, JSON.stringify({ pid: process.pid, startedAt: Date.now() - 121_000, token: "c".repeat(32) }))
  const got = take(lock)
  assert.match(got.out.token, /^[0-9a-f]{32}$/)
  assert.deepEqual(got.out.notes, [`broke a stale ${lock} (pid ${process.pid}, 121 s old)`])
})

test("the mkdir lock of install-rules.mjs 0.1.0, a folder, is judged by its mtime and broken when stale", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  fs.mkdirSync(lock)
  const old = new Date(Date.now() - 300_000)
  fs.utimesSync(lock, old, old)
  const got = take(lock)
  assert.match(got.out.token, /^[0-9a-f]{32}$/)
  assert.equal(got.out.notes.length, 1)
  assert.match(got.out.notes[0], /^broke a stale .* \(pid unknown, 300 s old\)$/)
  assert.ok(fs.statSync(lock).isFile())
})

test("the lock keeps out install-rules.mjs, and install-rules.mjs keeps out the lock, both ways", (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  const ours = take(lock)
  const theirNotes = []
  assert.equal(IR.acquireLock(lock, theirNotes), null)
  assert.deepEqual(theirNotes, [`another session holds ${lock} (pid ${process.pid}); skipped this session`])
  IR.releaseLock(lock, "d".repeat(32), theirNotes)
  assert.equal(readJson(lock).token, ours.out.token)
  run(L.LOCK_FREE, [lock, ours.out.token])
  const notes = []
  const theirs = IR.acquireLock(lock, notes)
  assert.match(theirs, /^[0-9a-f]{32}$/)
  const got = take(lock)
  assert.equal(got.out.token, null)
  assert.deepEqual(got.out.notes, [`another session holds ${lock} (pid ${process.pid}); skipped this session`])
  assert.equal(run(L.FILE_REPLACE, [lock, "e".repeat(32), path.join(path.dirname(lock), "x.md"), "", "-", "0"], "x").code, L.LOCK_LOST)
  IR.releaseLock(lock, theirs, notes)
  assert.equal(fs.existsSync(lock), false)
})

test("eight sessions starting at once on a free lock: exactly one takes it", async (t) => {
  const lock = path.join(scratch(t), L.RULES_LOCK)
  const all = await Promise.all(Array.from({ length: 8 }, () => start(L.LOCK_TAKE, [lock, String(process.pid), String(L.RULES_LOCK_STALE_MS)])))
  const winners = all.filter((r) => r.out.token !== null)
  assert.equal(winners.length, 1)
  assert.equal(readJson(lock).token, winners[0].out.token)
})

test("eight sessions breaking one stale lock at once: the lock ends with one token, and only that session changes a file", async (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  fs.writeFileSync(lock, JSON.stringify({ pid: deadPid(), startedAt: Date.now(), token: "f".repeat(32) }))
  const all = await Promise.all(Array.from({ length: 8 }, () => start(L.LOCK_TAKE, [lock, String(process.pid), String(L.RULES_LOCK_STALE_MS)])))
  const winners = all.filter((r) => r.out.token !== null)
  const holder = readJson(lock).token
  assert.ok(winners.some((r) => r.out.token === holder))
  // WHY not "exactly one winner": the break of install-rules.mjs, kept so the two keep out of each other, can leave a
  // second session sure it holds a lock another took (it renames a live lock away, and the put-back finds the path taken
  // already). Seen once in 18 runs of this test on 2026-11-28. The check of the token before every change keeps that
  // session out: only the token in the lock file writes.
  for (const r of winners) {
    const code = run(L.FILE_REPLACE, [lock, r.out.token, path.join(dir, `w-${r.out.token}.md`), "", "-", "0"], "x").code
    assert.equal(code, r.out.token === holder ? 0 : L.LOCK_LOST)
  }
  assert.deepEqual(fs.readdirSync(dir).filter((n) => n.includes(".stale-")), [])
})

test("a stale lock taken by another session between the look and the break is put back, and this session skips", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  fs.writeFileSync(lock, JSON.stringify({ pid: deadPid(), startedAt: Date.now(), token: "f".repeat(32) }))
  const fresh = JSON.stringify({ pid: process.pid, startedAt: Date.now(), token: "9".repeat(32) })
  // WHY a preload: the window between the look and the rename is too short for a race to hit (eight sessions at once
  // never did). Loaded before the script, it lets "another session" break the same stale lock and take it just before
  // this script renames it, so the rename moves a live lock, which must be put back.
  const preload = path.join(dir, "take-first.cjs")
  fs.writeFileSync(preload, `const fs = require("fs"); const rename = fs.renameSync; let done = false; fs.renameSync = (from, to) => { if (!done && from === ${JSON.stringify(lock)}) { done = true; fs.unlinkSync(from); fs.writeFileSync(from, ${JSON.stringify(fresh)}) } return rename(from, to) }`)
  const r = spawnSync(NODE, ["--require", preload, "-e", L.LOCK_TAKE, lock, String(process.pid), String(L.RULES_LOCK_STALE_MS)], { encoding: "utf8" })
  assert.equal(r.status, 0)
  assert.deepEqual(JSON.parse(r.stdout), { token: null, notes: [`${lock} changed while a stale lock was being broken; skipped this session`] })
  assert.equal(fs.readFileSync(lock, "utf8"), fresh)
  assert.deepEqual(fs.readdirSync(dir).sort(), [L.RULES_LOCK, "take-first.cjs"].sort())
})

test("a write needs the lock with this token: without it nothing is written (exit LOCK_LOST)", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const file = path.join(dir, "rule.md")
  assert.equal(run(L.FILE_REPLACE, [lock, "a".repeat(32), file, "", "-", "0"], "new").code, L.LOCK_LOST)
  const got = take(lock)
  const r = run(L.FILE_REPLACE, [lock, "a".repeat(32), file, "", "-", "0"], "new")
  assert.equal(r.code, L.LOCK_LOST)
  assert.equal(r.err, `the lock ${lock} no longer holds the token of this session`)
  assert.equal(fs.existsSync(file), false)
  assert.equal(run(L.FILE_REMOVE, [lock, "a".repeat(32), file, sha("x")]).code, L.LOCK_LOST)
  assert.equal(run(L.FILE_REPLACE, [lock, got.out.token, file, "", "-", "0"], "new").code, 0)
})

test("a write puts the stdin bytes in place by a rename, with the mode asked, in a folder made for it", { skip: !posix }, (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "bin", "trddgrep")
  const text = "#!/usr/bin/env bash\necho é\n"
  const r = run(L.FILE_REPLACE, [lock, token, file, "755", "-", "0"], text)
  assert.deepEqual([r.code, r.out], [0, { backup: null }])
  assert.equal(fs.readFileSync(file, "utf8"), text)
  assert.equal(fs.statSync(file).mode & 0o777, 0o755)
  assert.deepEqual(fs.readdirSync(path.join(dir, "bin")), ["trddgrep"])
})

test("a write whose file changed after the decision read it changes nothing (exit FILE_CHANGED)", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "rule.md")
  fs.writeFileSync(file, "edited meanwhile")
  const r = run(L.FILE_REPLACE, [lock, token, file, "", sha("as read"), "0"], "new")
  assert.equal(r.code, L.FILE_CHANGED)
  assert.equal(r.err, `${file} changed after it was read; left as it is`)
  assert.equal(fs.readFileSync(file, "utf8"), "edited meanwhile")
  assert.equal(run(L.FILE_REPLACE, [lock, token, file, "", "-", "0"], "new").code, L.FILE_CHANGED)
  assert.equal(run(L.FILE_REPLACE, [lock, token, file, "", "*", "0"], "new").code, 0)
  assert.equal(fs.readFileSync(file, "utf8"), "new")
})

test("an edited copy is backed up byte for byte under a free name, and the same bytes are not backed up twice", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "rule.md")
  const edited = Buffer.from([0x3c, 0x21, 0xff, 0xfe, 0x0a, 0x65])
  fs.writeFileSync(file, edited)
  const first = run(L.FILE_REPLACE, [lock, token, file, "", sha(edited), "1"], "fresh copy")
  assert.equal(first.code, 0)
  assert.match(path.basename(first.out.backup.path), /^rule\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.equal(first.out.backup.deduped, false)
  assert.ok(fs.readFileSync(first.out.backup.path).equals(edited))
  assert.equal(fs.readFileSync(file, "utf8"), "fresh copy")
  fs.writeFileSync(file, edited)
  const second = run(L.FILE_REPLACE, [lock, token, file, "", sha(edited), "1"], "fresh copy")
  assert.deepEqual(second.out.backup, { path: first.out.backup.path, deduped: true })
  assert.deepEqual(fs.readdirSync(dir).sort(), [L.RULES_LOCK, "rule.md", path.basename(first.out.backup.path)].sort())
})

test("a stale shim is removed only while it holds the bytes read; one already gone counts as removed", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "retired")
  fs.writeFileSync(file, "shim v1")
  assert.equal(run(L.FILE_REMOVE, [lock, token, file, sha("shim v0")]).code, L.FILE_CHANGED)
  assert.ok(fs.existsSync(file))
  assert.deepEqual(run(L.FILE_REMOVE, [lock, token, file, sha("shim v1")]), { code: 0, out: {}, err: "" })
  assert.equal(fs.existsSync(file), false)
  assert.equal(run(L.FILE_REMOVE, [lock, token, file, sha("shim v1")]).code, 0)
})

test("the shim folders: a tool by what it leads to, a shim by itself, a missing folder as none", { skip: !posix }, (t) => {
  const dir = scratch(t)
  const from = path.join(dir, "bin")
  const to = path.join(dir, "data", "bin")
  fs.mkdirSync(path.join(from, "lib"), { recursive: true })
  fs.mkdirSync(to, { recursive: true })
  fs.writeFileSync(path.join(from, "trddgrep"), "x", { mode: 0o755 })
  fs.writeFileSync(path.join(from, "trddgrep.mjs"), "x", { mode: 0o644 })
  fs.symlinkSync(path.join(from, "trddgrep"), path.join(from, "linked"))
  fs.writeFileSync(path.join(to, "trddgrep"), "x", { mode: 0o700 })
  fs.symlinkSync(path.join(to, "trddgrep"), path.join(to, "link"))
  const r = run(L.SHIM_FOLDERS, [from, to])
  assert.equal(r.code, 0)
  assert.deepEqual(r.out.from, [
    { name: "lib", file: false, mode: fs.statSync(path.join(from, "lib")).mode & 0o777 },
    { name: "linked", file: true, mode: 0o755 },
    { name: "trddgrep", file: true, mode: 0o755 },
    { name: "trddgrep.mjs", file: true, mode: 0o644 },
  ])
  assert.deepEqual(r.out.to, [
    { name: "link", file: false, mode: fs.lstatSync(path.join(to, "link")).mode & 0o777 },
    { name: "trddgrep", file: true, mode: 0o700 },
  ])
  assert.deepEqual(run(L.SHIM_FOLDERS, [path.join(dir, "none"), path.join(dir, "nothing")]).out, { from: [], to: [] })
})

/** A preload that runs swap() once, right after the call it watches, as another session taking the lock at that moment. */
function swapper(dir, lock, watch) {
  const other = JSON.stringify({ pid: process.pid, startedAt: Date.now(), token: "8".repeat(32) })
  const preload = path.join(dir, "swap.cjs")
  fs.writeFileSync(preload, `const fs = require("fs"); const orig = fs.${watch.call}; let done = false; fs.${watch.call} = (...a) => { const r = orig(...a); if (!done && ${watch.when}) { done = true; fs.writeFileSync(${JSON.stringify(lock)}, ${JSON.stringify(other)}) } return r }`)
  return preload
}

test("a lock taken by another session after the first check, before the rename: the write is not done (exit LOCK_LOST)", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "rule.md")
  // WHY watching the temp file: the second check comes after it, and the rename after the second check.
  const preload = swapper(dir, lock, { call: "writeFileSync", when: "String(a[0]).includes(\".tmp-\")" })
  const r = spawnSync(NODE, ["--require", preload, "-e", L.FILE_REPLACE, lock, token, file, "", "-", "0"], { input: "new", encoding: "utf8" })
  assert.equal(r.status, L.LOCK_LOST)
  assert.equal(r.stderr, `the lock ${lock} no longer holds the token of this session`)
  assert.equal(fs.existsSync(file), false)
  assert.deepEqual(fs.readdirSync(dir).sort(), [L.RULES_LOCK, "swap.cjs"].sort())
})

test("a lock taken by another session after the first check, before the unlink: the shim stays (exit LOCK_LOST)", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "retired")
  fs.writeFileSync(file, "shim v1")
  const preload = swapper(dir, lock, { call: "readFileSync", when: `a[0] === ${JSON.stringify(file)}` })
  const r = spawnSync(NODE, ["--require", preload, "-e", L.FILE_REMOVE, lock, token, file, sha("shim v1")], { encoding: "utf8" })
  assert.equal(r.status, L.LOCK_LOST)
  assert.equal(fs.readFileSync(file, "utf8"), "shim v1")
})

/** The local time to the second, as localStamp of FILE_REPLACE names a backup. */
function stamp(d) {
  const p = (n) => String(n).padStart(2, "0")
  const off = -d.getTimezoneOffset()
  const a = Math.abs(off)
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${off >= 0 ? "+" : "-"}${p(Math.floor(a / 60))}${p(a % 60)}`
}

test("a backup name already taken by other bytes gets -2, and the file there is not written over", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "rule.md")
  fs.writeFileSync(file, "edited")
  // WHY five names: the script reads its own clock, so every second it can land on in the next 5 s is taken.
  const taken = []
  for (let s = 0; s < 5; s++) {
    const name = `rule.md.bak-${stamp(new Date(Date.now() + s * 1000))}`
    fs.writeFileSync(path.join(dir, name), `other ${s}`)
    taken.push(name)
  }
  const r = run(L.FILE_REPLACE, [lock, token, file, "", sha("edited"), "1"], "fresh copy")
  assert.equal(r.code, 0)
  assert.ok(taken.map((n) => path.join(dir, `${n}-2`)).includes(r.out.backup.path), r.out.backup.path)
  assert.equal(r.out.backup.deduped, false)
  assert.equal(fs.readFileSync(r.out.backup.path, "utf8"), "edited")
  taken.forEach((n, s) => assert.equal(fs.readFileSync(path.join(dir, n), "utf8"), `other ${s}`))
  assert.equal(fs.readFileSync(file, "utf8"), "fresh copy")
})

test("a lock taken by another session after the backup, before the rename: the file stays, the backup made stays, no temp file is left", (t) => {
  const dir = scratch(t)
  const lock = path.join(dir, L.RULES_LOCK)
  const { token } = take(lock).out
  const file = path.join(dir, "rule.md")
  fs.writeFileSync(file, "edited")
  // WHY this leftover is accepted (logic.ts GUARD, change C item 7): the backup comes before the last check, so the
  // window between that check and the rename stays one call; the backup holds the file's own bytes, which stay too.
  const preload = swapper(dir, lock, { call: "writeFileSync", when: "String(a[0]).includes(\".tmp-\")" })
  const r = spawnSync(NODE, ["--require", preload, "-e", L.FILE_REPLACE, lock, token, file, "", sha("edited"), "1"], { input: "new", encoding: "utf8" })
  assert.equal(r.status, L.LOCK_LOST)
  assert.equal(fs.readFileSync(file, "utf8"), "edited")
  const names = fs.readdirSync(dir).sort()
  const bak = names.filter((n) => n.startsWith("rule.md.bak-"))
  assert.equal(bak.length, 1)
  assert.match(bak[0], /^rule\.md\.bak-\d{8}_\d{6}[+-]\d{4}$/)
  assert.equal(fs.readFileSync(path.join(dir, bak[0]), "utf8"), "edited")
  assert.deepEqual(names, [L.RULES_LOCK, "rule.md", bak[0], "swap.cjs"].sort())
})
