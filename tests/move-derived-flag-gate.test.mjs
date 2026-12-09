// issue 48 (TRDD-Y033P6CY): `trddgrep move <id> <archive column>` refuses while the doctor DERIVED-FLAG-MISSING finding is open on
// that card (another card lists it in its eht: or npt: without derived: true). The gate is refused before any write, and
// fix repairs the back-link, after which the same move passes. Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME
// and a mktemp corpus minted with `new`. No Node 22-26 => FAIL loudly, never skip.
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

function cli(args) {
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
/** Mint a card with `new`; a freshly minted card lints clean. */
function mint(title) {
  const r = cli(["new", "--title", title, "--task-type", "feature", "--author", "user"])
  assert.equal(r.status, 0, `new ${title}: ${r.stdout}${r.stderr}`)
  return /created (\w{8})/.exec(r.stdout)[1]
}
/** Where the card with this id sits now: its zone folder and file. */
function locate(id) {
  for (const zone of ["proposals", "tasks", "archived"]) {
    const dir = path.join(DD, zone)
    const hit = fs.readdirSync(dir).find((n) => n.includes(`-${id}-`))
    if (hit) return { zone, file: path.join(dir, hit) }
  }
  return null
}
/** P lists C in eht: and C names P as its parent but does not declare derived: true (the DERIVED-FLAG-MISSING case). */
function claimedChild() {
  const P = mint("derived gate parent")
  const C = mint("derived gate child")
  const s1 = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s1.status, 0, `set eht: ${s1.stdout}${s1.stderr}`)
  const s2 = cli(["set", C, "parent-trdd", P])
  assert.equal(s2.status, 0, `set parent-trdd: ${s2.stdout}${s2.stderr}`)
  return { P, C }
}

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "move-derived-flag-gate-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

test("move to an archive column refuses while DERIVED-FLAG-MISSING is open, names derived: true and fix, and writes nothing", () => {
  const { C } = claimedChild()
  const before = fs.readFileSync(locate(C).file, "utf8")
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  const out = r.stdout + r.stderr
  assert.ok(out.includes("DERIVED-FLAG-MISSING"), out)
  assert.ok(out.includes("derived: true"), out)
  assert.ok(out.includes("trddgrep fix " + C), out)
  assert.equal(locate(C).zone, "tasks", "a refused archive moved the card")
  assert.equal(fs.readFileSync(locate(C).file, "utf8"), before, "a refused archive wrote")
})

test("after fix repairs the back-link, the same archive move passes and the card lands in archived/", () => {
  const { C } = claimedChild()
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  assert.match(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "archived")
})

test("a card nobody lists moves to an archive column with exit 0", () => {
  const C = mint("unclaimed card")
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "archived")
})

test("the gate does not apply to a non-archiving move while the finding is open", () => {
  const { C } = claimedChild()
  const r = cli(["move", C, "todo"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "tasks")
})

test("two claimers: the gate does not refuse, because fix cannot repair an ambiguous lineage, so the card archives with exit 0", () => {
  const { C } = claimedChild()
  const P2 = mint("derived gate second parent")
  const s = cli(["set", P2, "npt", `[${C}]`])
  assert.equal(s.status, 0, `set npt: ${s.stdout}${s.stderr}`)
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "archived")
})

test("mismatched parent-trdd: the gate does not refuse, because fix would not repair it, so the card archives with exit 0", () => {
  const { C } = claimedChild()
  const Q = mint("derived gate other parent")
  const s = cli(["set", C, "parent-trdd", Q])
  assert.equal(s.status, 0, `set parent-trdd: ${s.stdout}${s.stderr}`)
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "archived")
})
