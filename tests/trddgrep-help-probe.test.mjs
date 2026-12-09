// trddgrep help names the blocker-probe fields (TRDD-B0YBI1GC, issue 58): the help text must carry both field names. Runs the BUILT CLI (bin/lib/trddgrep.mjs) over a scratch corpus under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
import { test, after } from "node:test"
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
const temps = []

after(() => {
  for (const dir of temps) fs.rmSync(dir, { recursive: true, force: true })
})

test("help names the blocker-probe and blocker-holds-if fields", () => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "help-probe-"))
  temps.push(T)
  const DD = path.join(T, "proj", "design")
  fs.mkdirSync(path.join(DD, "tasks"), { recursive: true })
  const env = { ...process.env, HOME: T, NO_COLOR: "1" }
  delete env.FORCE_COLOR
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, "help"], { encoding: "utf8", env, timeout: 60000 })
  assert.equal(r.status, 0, r.stderr)
  assert.ok(r.stdout.includes("blocker-probe"), "help does not name blocker-probe")
  assert.ok(r.stdout.includes("blocker-holds-if"), "help does not name blocker-holds-if")
})
