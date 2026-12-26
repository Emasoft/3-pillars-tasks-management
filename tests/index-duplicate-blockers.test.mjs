// TRDD-8N5M0PQV: the SQLite index must answer the blocker graph the way the corpus walk does. Before the fix the index
// keyed blocker edges by source id alone, so every copy of a duplicate id received the blocker refs of ALL its copies;
// the walk keeps the refs of each file. Each case runs the BUILT CLI (bin/lib/trddgrep.mjs) once on the index path and once
// with --no-index, and the two answers must be equal. Runs under a fake HOME. No Node 22-26 => FAIL loudly, never skip.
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

function card(id, column, title, blocked = []) {
  return [
    "---", `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`, "status: tasked",
    "created: 2026-11-04T10:00:00+0100", "updated: 2026-11-04T10:00:00+0100",
    "current-owner: main", "assignee: main", "task-type: feature", "min-approval-requirement: none",
    "parent-trdd: null", "npt: []", "eht: []", `blocked-by: [${blocked.join(", ")}]`, "implementation-commits: []", "created-by: main",
    "---", "", `# TRDD-${id} probe`, "", "## Done when", "- [ ] one", "",
  ].join("\n")
}
function put(zone, name, text) {
  fs.mkdirSync(path.join(DD, zone), { recursive: true })
  fs.writeFileSync(path.join(DD, zone, name), text)
}
function cli(args) {
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** Runs one command on the index path and on the walk; the index path must answer without falling back to the walk. */
function both(args) {
  const index = cli(args)
  const walk = cli([...args, "--no-index"])
  assert.equal(index.status, 0, index.stdout + index.stderr)
  assert.equal(walk.status, 0, walk.stdout + walk.stderr)
  assert.doesNotMatch(index.stderr, /falling back to the corpus walk/, index.stderr)
  return { index, walk }
}
/** The `next` rows of one id: [column, title] per row. */
const rows = (stdout, id) => [...stdout.matchAll(new RegExp(`^\\s+${id}\\s+P\\S+\\s+(\\S+)\\s+unblocks \\d+\\s+(.*)$`, "gm"))].map((m) => [m[1], m[2].trim()])

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "index-duplicate-blockers-"))
  DD = path.join(T, "proj", "design")
  fs.mkdirSync(path.join(DD, "tasks"), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw a TypeError that masks the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test("show and why: an id whose tasks/ copy is blocked by OPEN0001 and whose archived/ copy has no blocker agree on both paths and show no blocker", () => {
  put("tasks", "TRDD-20261104_100000+0100-DUPX0001-probe.md", card("DUPX0001", "todo", "tasks copy of x", ["TRDD-OPEN0001"]))
  put("archived", "TRDD-20261104_100000+0100-DUPX0001-probe.md", card("DUPX0001", "complete", "archived copy of x"))
  put("tasks", "TRDD-20261104_100000+0100-OPEN0001-probe.md", card("OPEN0001", "todo", "open blocker"))
  const show = both(["show", "DUPX0001", "--json"])
  assert.equal(show.index.stdout, show.walk.stdout)
  assert.equal(JSON.parse(show.walk.stdout).column, "complete", show.walk.stdout)
  const why = both(["why", "DUPX0001"])
  assert.equal(why.index.stdout, why.walk.stdout)
  assert.doesNotMatch(why.walk.stdout, /OPEN0001/)
})

// TRDD-7H1R2LZU: the assertion above on --json reads the frontmatter of the file, so it passed with the bug too. Plain show differed.
test("plain show of that duplicate id prints the same on both paths and no blocked-by line", () => {
  put("tasks", "TRDD-20261104_100000+0100-DUPX0001-probe.md", card("DUPX0001", "todo", "tasks copy of x", ["TRDD-OPEN0001"]))
  put("archived", "TRDD-20261104_100000+0100-DUPX0001-probe.md", card("DUPX0001", "complete", "archived copy of x"))
  put("tasks", "TRDD-20261104_100000+0100-OPEN0001-probe.md", card("OPEN0001", "todo", "open blocker"))
  const show = both(["show", "DUPX0001"])
  assert.equal(show.index.stdout, show.walk.stdout)
  assert.doesNotMatch(show.index.stdout, /blocked[ -]by/i)
})
test("next: an id with two tasks/ todo copies, the first blocked by OPEN0001, shows one READY row on both paths, from the last copy", () => {
  put("tasks", "TRDD-20261104_100000+0100-OPEN0001-probe.md", card("OPEN0001", "todo", "open blocker"))
  put("tasks", "TRDD-20261104_100000+0100-DUPY0001-a.md", card("DUPY0001", "todo", "copy a of y", ["TRDD-OPEN0001"]))
  put("tasks", "TRDD-20261104_100000+0100-DUPY0001-b.md", card("DUPY0001", "todo", "copy b of y"))
  const r = both(["next", "--limit", "0"])
  assert.equal(r.index.stdout, r.walk.stdout)
  assert.deepEqual(rows(r.walk.stdout, "DUPY0001"), [["todo", "copy b of y"]], r.walk.stdout)
})
