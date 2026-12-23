// TRDD-8WYTUN2F: every byte a CLI prints reaches a pipe. The CLIs end with process.exit right after printing, and Node
// writes to a pipe asynchronously, so before the fix everything past the 64 KiB pipe buffer was dropped at exit:
// `trddgrep --porcelain | consumer` lost rows (measured: 65536 of 5000000 bytes). lib/pillar/stdio.ts makes stdout and
// stderr blocking at each entry point, exits 141 on EPIPE and 2 on any other stream error. Each case reads a REAL pipe with a slow start (a blocking
// writer waits for its reader, so reading only after exit would hang the test: see runPiped), and every spawn has a timeout.
// Runs the BUILT CLIs under the Node running this file (--no-index: no SQLite index is opened, the same on Node 22 and 26).
import { test, before, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawn } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const NODE = process.execPath
const BIN = (tool) => path.join(ROOT, "bin", "lib", `${tool}.mjs`)
const TIMEOUT = 120_000 // generous: a loaded host must read as slow, not as a hang
const PIPE_BUFFER = 65536
const CARDS = 3000
let T, BIG, PARTIAL, PRRD_DD, NOISY, SPEC_DD, INJECT

const card = (id) => [
  "---", `trdd-id: ${id}`, `title: Pipe flush probe card ${id}`, "column: todo",
  "created: 2026-11-04T10:00:00+0100", "updated: 2026-11-04T10:00:00+0100", "task-type: feature",
  "---", "", `# ${id}`, "",
].join("\n")
const idOf = (i) => `P${String(i).padStart(7, "0")}`
function corpus(dir, count, broken) {
  const tasks = path.join(dir, "tasks")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(dir, z), { recursive: true })
  for (let i = 0; i < count; i++) fs.writeFileSync(path.join(tasks, `TRDD-20261104_100000+0100-${idOf(i)}-probe.md`), card(idOf(i)))
  if (broken) fs.writeFileSync(path.join(tasks, "TRDD-20261104_100000+0100-FENCE001-probe.md"), "---js\n{ \"title\": \"fenced\" }\n---\n\n# fenced\n")
}

/**
 * Spawn with stdout on a pipe whose reader is SLOW at first, like a busy consumer: reading starts only once the child
 * has exited or HOLD_MS has passed. WHY: a reader that drains as fast as the child writes hides the defect (the
 * pipe never fills, so no write is queued and exit drops nothing; measured: with a reader that drained at once, every
 * case passed with the fix neutered). Held back, an unfixed child fills the pipe, queues the rest and exits, losing
 * it; a fixed child blocks on the full pipe until the reader resumes, so it never exits early.
 */
const HOLD_MS = 5_000
function runPiped(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { env: { ...process.env, HOME: T, NO_COLOR: "1" }, timeout: TIMEOUT, killSignal: "SIGKILL", ...opts })
    const out = [], err = []
    if (child.stdout) {
      child.stdout.on("data", (c) => out.push(c))
      child.stdout.pause()
      const resume = () => child.stdout.resume()
      child.on("exit", resume)
      setTimeout(resume, HOLD_MS).unref()
    }
    child.stderr.on("data", (c) => err.push(c))
    child.on("error", reject)
    child.on("close", (status, signal) => resolve({ status, signal, stdout: Buffer.concat(out).toString("utf8"), stderr: Buffer.concat(err).toString("utf8") }))
  })
}
const trdd = (dd, extra = []) => runPiped(NODE, [BIN("trddgrep"), "--design-dir", dd, "--no-index", "--porcelain", ...extra])
const rows = (stdout) => stdout.split("\n").filter(Boolean)

before(() => {
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "stdout-pipe-flush-")))
  BIG = path.join(T, "big", "design")
  corpus(BIG, CARDS, false)
  PARTIAL = path.join(T, "partial", "design")
  corpus(PARTIAL, CARDS - 1, true)
  PRRD_DD = path.join(T, "prrd", "design")
  fs.mkdirSync(path.join(PRRD_DD, "requirements"), { recursive: true })
  const silver = Array.from({ length: 2000 }, (_, i) => `- **S${i + 2}.1** — silver rule ${i + 2}, long enough that two thousand of them overflow one pipe buffer`)
  fs.writeFileSync(path.join(PRRD_DD, "requirements", "PRRD.md"), [
    "---", "prrd-version: 0.1", "project: probe", "---", "", "# Project Requirements & Rules", "",
    "## 🥇 GOLDEN — set by the USER (immutable to any agent)", "", "- **G1.1** — golden one", "", "---", "",
    "## 🥈 SILVER — revisable without USER approval", "", ...silver, "",
  ].join("\n"))
  // Every card unparseable: one stderr line each, far past one pipe buffer.
  NOISY = path.join(T, "noisy", "design")
  corpus(NOISY, 0, false)
  for (let i = 0; i < 1500; i++) fs.writeFileSync(path.join(NOISY, "tasks", `TRDD-20261104_100000+0100-F${String(i).padStart(7, "0")}-probe.md`), "---js\n{ \"title\": \"fenced\" }\n---\n")
  SPEC_DD = path.join(T, "spec", "design")
  fs.mkdirSync(path.join(SPEC_DD, "specs"), { recursive: true })
  fs.writeFileSync(path.join(SPEC_DD, "specs", "probe.md"), "# Spec\n\n`AB-CD-01` **one** — first clause\n")
  INJECT = path.join(T, "inject-eio.mjs")
  // The failure enters where libuv reports a failed write: the write callback. (stdout.destroy(err) is not the same:
  // on stdout it is a no-op destroy that never marks the stream errored, measured.)
  fs.writeFileSync(INJECT, [
    "process.stdout._write = (chunk, encoding, cb) => cb(Object.assign(new Error(\"injected EIO\"), { code: \"EIO\" }))",
    "",
  ].join("\n"))
})
// WHY the guard: when before() fails T is unset, and rmSync(undefined) would mask the real failure.
after(() => { if (T) fs.rmSync(T, { recursive: true, force: true }) })

// CONTROL: a clean listing ends by falling off the script (exit 0, no process.exit), and a natural exit drains the
// queue, so this case passed with the fix neutered too (measured). It pins that path; the regression cases are the two
// that end in process.exit (exit 3 here, exit 0 in prrdgrep), which lost rows when neutered (662/2999, 959/2001).
test("trddgrep --porcelain through a pipe delivers every one of 3000 rows, well past 64 KiB, exit 0", async () => {
  const r = await trdd(BIG)
  assert.equal(r.signal, null, `killed by ${r.signal} (timeout?)`)
  assert.equal(r.status, 0, r.stderr)
  assert.ok(Buffer.byteLength(r.stdout) > PIPE_BUFFER, `only ${Buffer.byteLength(r.stdout)} bytes: the fixture does not overflow a pipe`)
  const got = rows(r.stdout)
  assert.equal(got.length, CARDS, `${got.length} of ${CARDS} rows reached the pipe`)
  assert.ok(r.stdout.endsWith("\n"), "the last row was cut mid-line")
  assert.equal(r.stderr, "")
})

test("a partial answer through a pipe: 2999 readable rows, the broken card named once on stderr, exit 3", async () => {
  const r = await trdd(PARTIAL)
  assert.equal(r.status, 3, r.stderr)
  assert.ok(Buffer.byteLength(r.stdout) > PIPE_BUFFER)
  assert.equal(rows(r.stdout).length, CARDS - 1, `${rows(r.stdout).length} of ${CARDS - 1} rows reached the pipe`)
  assert.ok(!r.stdout.includes("FENCE001"))
  const lines = rows(r.stderr)
  assert.equal(lines.length, 1, r.stderr)
  assert.match(lines[0], /trddgrep: FENCE001 omitted/)
})

test("prrdgrep list through a pipe delivers every record of a PRRD whose listing exceeds 64 KiB, exit 0", async () => {
  const r = await runPiped(NODE, [BIN("prrdgrep"), "--design-dir", PRRD_DD, "list", "--limit", "0"])
  assert.equal(r.status, 0, r.stderr)
  assert.ok(Buffer.byteLength(r.stdout) > PIPE_BUFFER, `only ${Buffer.byteLength(r.stdout)} bytes: the fixture does not overflow a pipe`)
  const ids = new Set(r.stdout.match(/\b[GS]\d+\.1\b/g))
  assert.equal(ids.size, 2001, `${ids.size} of 2001 records reached the pipe`)
  assert.ok(ids.has("S2001.1"), "the last record is missing")
})

// The early hang-up cases run under `set -o pipefail`, so the shell status is the TOOL's, not head's (head always
// exits 0, so asserting on it could never fail). 141 = 128+SIGPIPE: the answer was cut short and must say so.
const sq = (s) => `'${s.replaceAll("'", "'\\''")}'`
const pipefail = (pipeline) => runPiped("bash", ["-c", `set -o pipefail; ${pipeline}`])

test("trddgrep --porcelain | head -1 under pipefail: one row, exit 141, nothing on stderr", async () => {
  const r = await pipefail(`${sq(NODE)} ${sq(BIN("trddgrep"))} --design-dir ${sq(BIG)} --no-index --porcelain | head -1`)
  assert.equal(r.status, 141, r.stderr)
  assert.equal(rows(r.stdout).length, 1, r.stdout)
  assert.equal(r.stderr, "", "a reader hanging up ends the run without a message or a stack trace")
})

// A reader may close STDERR early too. Unhandled, that EPIPE crashed into trddgrep's uncaughtException handler (exit 2)
// or Node's default (a stack trace on a closed stream, exit 1). 141 is the only status the fix produces here.
test("trddgrep with its stderr piped to head -c 1 (thousands of omitted-card lines): exit 141, no crash", async () => {
  const r = await pipefail(`${sq(NODE)} ${sq(BIN("trddgrep"))} --design-dir ${sq(NOISY)} --no-index --porcelain 2>&1 >/dev/null | head -c 1`)
  assert.equal(r.status, 141, r.stderr)
  assert.equal(r.stdout.length, 1, r.stdout)
  assert.equal(r.stderr, "")
})

// Any OTHER stream error means the answer was not delivered: exit 2 (could not run) in all three tools, never 1, which
// prrdgrep and specgrep use for "no match". No real OS error is reproducible on demand (a read-only fd or the read end
// of a pipe gives EPIPE on macOS, measured), so a preload injects one: every stdout write fails in its callback with
// EIO, the path a failed write takes. Before the fix the rethrown error crashed prrdgrep and specgrep (exit 1).
for (const [tool, dd, args] of [["trddgrep", () => BIG, ["--no-index", "--porcelain"]], ["prrdgrep", () => PRRD_DD, ["list"]], ["specgrep", () => SPEC_DD, ["list"]]]) {
  test(`${tool}: a non-EPIPE stdout error exits 2 with one "could not run" line and no stack trace`, async () => {
    const r = await runPiped(NODE, ["--import", pathToFileURL(INJECT).href, BIN(tool), "--design-dir", dd(), ...args])
    assert.equal(r.status, 2, r.stderr)
    assert.equal(r.stderr, `${tool}: could not run — stdout: injected EIO\n`)
  })
}

// Guards what the fix must NOT break (it passed neutered too): a file, never asynchronous, stays complete.
test("trddgrep --porcelain redirected to a file writes all 3000 rows", async () => {
  const file = path.join(T, "porcelain.txt")
  const fd = fs.openSync(file, "w")
  try {
    const r = await runPiped(NODE, [BIN("trddgrep"), "--design-dir", BIG, "--no-index", "--porcelain"], { stdio: ["ignore", fd, "pipe"] })
    assert.equal(r.status, 0, r.stderr)
  } finally {
    fs.closeSync(fd)
  }
  assert.equal(rows(fs.readFileSync(file, "utf8")).length, CARDS)
})
