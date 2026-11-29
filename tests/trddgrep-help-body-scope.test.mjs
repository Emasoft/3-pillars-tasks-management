// trddgrep help must print the help whatever the body-scope flag (TRDD-YTMZIMXM): a request for usage is not refused over an
// output-scope flag, while a corpus verb such as board still refuses --design-body (exit 2). Runs the BUILT CLI
// (bin/lib/trddgrep.mjs) over a scratch corpus under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "bin", "lib", "trddgrep.mjs")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
let T, DD

/** Run the built CLI with the design dir first, NO_COLOR set and a fake HOME. */
function run(args) {
  const env = { ...process.env, HOME: T, NO_COLOR: "1" }
  delete env.FORCE_COLOR
  return spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", env, timeout: 60000 })
}

function putCard(id) {
  const lines = [
    "---", `trdd-id: ${id}`, `title: fixture ${id}`, "column: todo", "status: tasked",
    "created: 2026-11-29T12:00:00+0100", "updated: 2026-11-29T12:00:00+0100", "current-owner: user", "task-type: bugfix",
    "---", "", `# fixture ${id}`, "",
  ]
  fs.writeFileSync(path.join(DD, "tasks", `TRDD-20261129_120000+0100-${id}-fixture.md`), lines.join("\n"))
}

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "help-body-"))
  DD = path.join(T, "proj", "design")
  fs.mkdirSync(path.join(DD, "tasks"), { recursive: true })
  putCard("HB000001")
})
afterEach(() => fs.rmSync(T, { recursive: true, force: true }))

test("help prints the plain help whatever the body-scope flag", () => {
  const plain = run(["help"])
  assert.equal(plain.status, 0, plain.stderr)
  for (const args of [["help", "--design-body"], ["help", "--no-design-body"], ["--help", "--design-body"], ["-h", "--design-body"]]) {
    const r = run(args)
    assert.equal(r.status, 0, `${args.join(" ")}: ${r.stderr}`)
    assert.equal(r.stdout, plain.stdout, `${args.join(" ")}: stdout differs from plain help`)
  }
})

test("control: board still refuses --design-body", () => {
  const r = run(["board", "--design-body"])
  assert.equal(r.status, 2)
  assert.ok(r.stderr.includes("it has no meaning on `board`"), r.stderr)
})
