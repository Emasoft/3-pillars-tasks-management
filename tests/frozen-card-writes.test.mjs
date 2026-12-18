// frozen card writes (TRDD rule: a terminal column is frozen after the transition that made it terminal).
// A card in column complete must refuse set, append and check-box writes: a non-zero exit and not one byte changed.
// Controls that the rule still allows (superseded-by, the Approval log, eht on an open card) must exit 0.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus minted with new, the same setup as
// tests/move-derived-flag-gate.test.mjs. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = process.env.THREEP_TRDDGREP_DIST || path.join(ROOT, "bin", "lib", "trddgrep.mjs")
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
/** Mint a card, then rewrite only its column: line with node fs (the card stays in tasks/). */
function mintAt(title, column) {
  const id = mint(title)
  const file = locate(id).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, `column: ${column}`))
  return id
}
/** Give a card one unticked box under ## Done when, with node fs; the rest of the body is untouched. */
function addBox(id) {
  const file = locate(id).file
  const text = fs.readFileSync(file, "utf8")
  fs.writeFileSync(file, text.includes("## Done when") ? text.replace("## Done when", "## Done when\n\n- [ ] item") : `${text}\n## Done when\n\n- [ ] item\n`)
}
/** The card file bytes, to prove a refused write changed nothing. */
function bytesOf(id) {
  return fs.readFileSync(locate(id).file)
}

test("control: move to dev reopens a complete card with exit 0", () => {
  const id = mintAt("control reopen card", "complete")
  const r = cli(["move", id, "dev"])
  assert.match(fs.readFileSync(locate(id).file, "utf8"), /^column: dev$/m)
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: fix on a complete card that lacks derived true writes derived true, exit 0", () => {
  const P = mint("control fix parent")
  const C = mint("control fix child")
  const s1 = cli(["set", C, "parent-trdd", P])
  assert.equal(s1.status, 0, `set parent-trdd: ${s1.stdout}${s1.stderr}`)
  const s2 = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s2.status, 0, `set eht: ${s2.stdout}${s2.stderr}`)
  const file = locate(C).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, "column: complete"))
  assert.doesNotMatch(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  assert.match(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
})

test("frozen: edit --expect and --replace on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen edit card", "complete")
  addBox(id)
  const before = bytesOf(id)
  const line = String(before).split("\n").indexOf("- [ ] item") + 1
  assert.ok(line > 0, "the box line is in the card")
  const r = cli(["edit", id, "--at-line", String(line), "--expect", "- [ ] item", "--replace", "- [ ] other"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused edit wrote")
})

test("frozen: set eht on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen eht card", "complete")
  const before = bytesOf(id)
  const r = cli(["set", id, "eht", "[]"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused set wrote")
})

test("frozen: set title on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen title card", "complete")
  const before = bytesOf(id)
  const r = cli(["set", id, "title", "x"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused set wrote")
})

test("frozen: append Notes on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen append card", "complete")
  fs.appendFileSync(locate(id).file, "\n## Notes\n\nold\n")
  const before = bytesOf(id)
  const r = cli(["append", id, "Notes", "x"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused append wrote")
})

test("frozen: check-box 1 on a complete card exits non-zero and writes no byte", () => {
  const id = mintAt("frozen check-box card", "complete")
  addBox(id)
  const before = bytesOf(id)
  const r = cli(["check-box", id, "1"])
  assert.notEqual(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.deepEqual(bytesOf(id), before, "a refused check-box wrote")
})

test("control: set superseded-by on a complete card exits 0", () => {
  const id = mintAt("control superseded card", "complete")
  const other = mint("control other card")
  const r = cli(["set", id, "superseded-by", other])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: append to the Approval log of a complete card exits 0", () => {
  const id = mintAt("control approval card", "complete")
  const r = cli(["append", id, "Approval log", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

test("control: set eht on a card still in dev exits 0", () => {
  const id = mintAt("control dev card", "dev")
  const r = cli(["set", id, "eht", "[]"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
})

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "frozen-card-writes-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})
