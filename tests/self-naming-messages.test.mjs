// TRDD-L75NW63W: `trddgrep`, `prrdgrep` and `specgrep` are generic names, and on a host where another product launcher
// of the same name comes first on PATH, a reader who follows a "run `trddgrep help`" message starts the OTHER tool.
// So every message that tells the reader to RUN a tool prints the path of the launcher actually running (TRDD-0NOVKVWW).
// Runs the BUILT CLIs (bin/lib/<tool>.mjs) through `node`, so argv[1] is that bundle and the printed form must name it.
// No Node 22-26 => FAIL loudly, never skip.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "bin", "lib")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const TOOLS = ["trddgrep", "prrdgrep", "specgrep"]
let T

const run = (tool, args) => {
  const env = { ...process.env, HOME: T, NO_COLOR: "1" }
  delete env.FORCE_COLOR
  return spawnSync(NODE, [path.join(DIST, `${tool}.mjs`), ...args], { encoding: "utf8", env, timeout: 60000 })
}
// The one form the messages must print: the bundle that is actually running, as one shell word.
const SELF = (tool) => path.join(DIST, `${tool}.mjs`)

test("a bad argument names the running launcher, never the bare tool name", () => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "self-naming-"))
  try {
    for (const tool of TOOLS) {
      const r = run(tool, ["--definitely-not-an-option"])
      assert.equal(r.status, 2, `${tool}: ${r.stdout}${r.stderr}`)
      assert.ok(r.stderr.includes(`see \`${SELF(tool)} help\``), `${tool} does not name its own launcher: ${r.stderr}`)
      // The bare name right before `help` would run whatever PATH resolves.
      assert.ok(!r.stderr.includes(`see \`${tool} help\``), `${tool} still prints the bare name: ${r.stderr}`)
    }
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})

test("a missing id names the running launcher for the list hint", () => {
  assert.ok(NODE, "no Node 22-26 found")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "self-naming-"))
  try {
    for (const tool of TOOLS) {
      const r = run(tool, ["show"])
      assert.equal(r.status, 2, `${tool}: ${r.stdout}${r.stderr}`)
      // trddgrep answers a usage line here, prrdgrep and specgrep a "try list" hint: both must name this copy.
      assert.ok(r.stderr.includes(SELF(tool)), `${tool} names no launcher: ${r.stderr}`)
    }
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})

// The other half of the contract: prose that merely NAMES a tool keeps the bare name, so the messages stay readable.
test("a prose mention of a tool stays bare in the help", () => {
  assert.ok(NODE, "no Node 22-26 found")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "self-naming-"))
  try {
    for (const tool of TOOLS) {
      const r = run(tool, ["help"])
      assert.equal(r.status, 0, `${tool}: ${r.stdout}${r.stderr}`)
      // Prose NAMES the siblings and must stay bare: a path there would be noise, not a command.
      assert.match(r.stdout, /The sibling\s+tools are (trddgrep|prrdgrep|specgrep)(, (trddgrep|prrdgrep|specgrep))* and (trddgrep|prrdgrep|specgrep)\./, `${tool} help lost the prose mention`)
    }
  } finally {
    fs.rmSync(T, { recursive: true, force: true })
  }
})
