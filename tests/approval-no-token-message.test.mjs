// TRDD-XMSRU7BZ: the APPROVAL-NO-TOKEN message must not send a standalone user to another product server, or to a verify() function this plugin does not ship. Runs the BUILT CLI (bin/lib/trddgrep.mjs) on a mktemp corpus holding two approved manager-floor cards with no token, one in tasks/ and one in proposals/. Asserts both findings fire and neither message carries the retired wording. No Node 22-26 => FAIL, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
let T, DD

const card = (id, column) => [
  "---", `trdd-id: ${id}`, `title: Probe ${id}`, `column: ${column}`, "status: tasked", "approved: true",
  "approval-judge: Probe Approver", "min-approval-requirement: manager",
  "created: 2026-11-19T10:00:00+0100", "updated: 2026-11-19T10:00:00+0100", "task-type: feature",
  "---", "", `# Probe ${id}`, "",
].join("\n")
const TASK_ID = "PROBETSK"
const PROPOSAL_ID = "PROBEPRP"
const RETIRED = ["at the server", "MANAGER", "GFX57106", "verify()", "ai-maestro"]

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "approval-no-token-")))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
  fs.writeFileSync(path.join(DD, "tasks", `TRDD-20261119_100000+0100-${TASK_ID}-probe.md`), card(TASK_ID, "todo"))
  fs.writeFileSync(path.join(DD, "proposals", `TRDD-20261119_100000+0100-${PROPOSAL_ID}-probe.md`), card(PROPOSAL_ID, "proposal"))
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test("APPROVAL-NO-TOKEN fires for both token-less approved cards, and neither message names another product or an unshipped function", () => {
  // validate prints one TAB row per finding with the full message. lint prints only the first message of a rule, cut to 150 characters, so it cannot show both branches.
  const r = spawnSync(NODE, [path.join(ROOT, "bin", "lib", "trddgrep.mjs"), "--design-dir", DD, "validate", "--rule", "APPROVAL-NO-TOKEN"], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  assert.equal(r.error, undefined, `spawn failed: ${r.error}`)
  assert.equal(r.status, 0, `warnings only: validate exits 0\n${r.stdout}${r.stderr}`)
  // Columns: SEV, CODE, id, path, message, joined by TAB.
  const rows = r.stdout.trim().split("\n").map((l) => l.split("\t")).filter((c) => c[1] === "APPROVAL-NO-TOKEN")
  assert.deepEqual(rows.map((c) => c[2]).sort(), [PROPOSAL_ID, TASK_ID].sort(), r.stdout)
  for (const c of rows) {
    for (const word of RETIRED) assert.ok(!c[4].includes(word), `${c[2]}: retired wording "${word}"\n${c[4]}`)
    // Positive checks: the reworded text must be present, so an emptied or swapped message cannot pass.
    assert.ok(c[4].includes("this plugin mints no tokens"), `${c[2]}: missing the no-token statement\n${c[4]}`)
    assert.ok(c[4].includes(c[2] === PROPOSAL_ID ? "approve or refuse the proposal" : "approval-judge:"), `${c[2]}: missing its branch sentence\n${c[4]}`)
  }
})