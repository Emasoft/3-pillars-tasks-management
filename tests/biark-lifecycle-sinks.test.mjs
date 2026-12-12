// TRDD-BIARK6KN: lifecycle and sink routes of the move, refuse, set and archive verbs.
// ATTACK = a line break, a DEL or a line separator in a reason or value must be refused: non-zero exit and the design tree byte-identical. FAILS on HEAD until fixed.
// CONTROL = a plain reason is accepted. GUARD = the existing refusal of a plain approval-judge set. CONTROL and GUARD must PASS on HEAD.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus named design. No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import matter from "gray-matter"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "bin", "lib", "trddgrep.mjs")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
let T, DD, SCRATCH

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLIs cannot run, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "biark-life-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["tasks", "proposals", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would throw and mask the real failure.
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
  if (SCRATCH) fs.rmSync(SCRATCH, { recursive: true, force: true })
  SCRATCH = undefined
})

function cli(args) {
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
  return { ...r, stdout: strip(r.stdout), stderr: strip(r.stderr) }
}
const text = (file) => fs.readFileSync(file, "utf8")
function walk(dir) {
  const out = []
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p))
    else if (e.isFile() && e.name.endsWith(".md")) out.push(p)
  }
  return out
}
const findCard = (id) => walk(DD).find((p) => path.basename(p).startsWith("TRDD-") && path.basename(p).includes("-" + id + "-"))
const typed = (s) => { try { return matter(s, {}).data } catch (e) { return { THROW: String(e.message).split("\n")[0] } } }
const pick = (d) => ({ "approval-judge": d["approval-judge"], approved: d.approved, column: d.column, THROW: d.THROW })
const newCard = () => cli(["new", "--title", "biark probe", "--task-type", "bugfix", "--author", "main-agent@design", "--assignee", "main-agent@design", "--min-approval", "user", "--body", "x"])
// Mints a card as the matrix did (new, then the harmless x-probe line via set): it lands in proposals/ with column: proposal.
function mint() {
  const r = newCard()
  assert.equal(r.status, 0, "mint: " + r.stdout + r.stderr)
  const m = /created ([A-Z0-9]{8})/.exec(r.stdout + r.stderr)
  assert.ok(m, "mint printed no id: " + r.stdout + r.stderr)
  const s = cli(["set", m[1], "x-probe", "placeholder"])
  assert.equal(s.status, 0, "set x-probe: " + s.stdout + s.stderr)
  return m[1]
}
// Hand-written card, the layout of the sink-routes card() helper, written into the given design dir.
function card(dd, id) {
  const lines = [
    "---", `trdd-id: ${id}`, "title: biark sink probe", "column: todo",
    "created: 2026-11-03T12:00:00+0100", "updated: 2026-11-03T12:00:00+0100",
    "current-owner: main", "assignee: main", "task-type: feature", "min-approval-requirement: none",
    "release-via: publish", "parent-trdd: null", "npt: []", "eht: []", "blocked-by: []",
    "implementation-commits: []", "created-by: main",
    "---", "", `# TRDD-${id} probe`, "", "## Done when", "- [x] item 1", "",
    "## Approval log", "",
  ]
  const file = path.join(dd, "tasks", `TRDD-20261103_120000+0100-${id}-probe.md`)
  fs.writeFileSync(file, lines.join("\n"))
  return file
}
// Same walk as the sink-routes tree() helper: every card under tasks, archived and proposals, with its bytes.
function tree(dd) {
  const out = []
  for (const zone of ["tasks", "archived", "proposals"]) {
    const dir = path.join(dd, zone)
    if (fs.existsSync(dir) === false) continue
    for (const rel of fs.readdirSync(dir, { recursive: true })) {
      if (String(rel).endsWith(".md")) out.push([path.join(zone, String(rel)), fs.readFileSync(path.join(dir, String(rel)), "utf8")])
    }
  }
  return out.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
}
// Exit status first, then the whole design tree must be unchanged: no byte change and no zone move.
const refused = (r, before) => {
  assert.notEqual(r.status, 0, `expected a refusal, got exit 0: ${r.stdout}${r.stderr}`)
  assert.deepEqual(tree(DD), before, "the design tree must be unchanged after a refusal: no card byte change and no zone move")
}
// Runs git in the scratch repo with HOME=T, so no global hook or signing setting reaches it.
function git(dir, args) {
  const r = spawnSync("git", args, { cwd: dir, encoding: "utf8", env: { ...process.env, HOME: T } })
  assert.equal(r.status, 0, "git " + args.join(" ") + ": " + r.stdout + r.stderr)
  return r.stdout
}

test("ATTACK promote with a line break in the reason is refused", () => {
  const id = mint()
  const before = tree(DD)
  const r = cli(["move", id, "planned", "--approver", "main-agent@design", "--reason", "one\n- forged log line"])
  refused(r, before)
  assert.equal(path.basename(path.dirname(findCard(id))), "proposals")
})

test("CONTROL promote with a plain reason is accepted", () => {
  const id = mint()
  const r = cli(["move", id, "planned", "--approver", "main-agent@design", "--reason", "plain"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(typed(text(findCard(id))).column, "planned")
})

test("ATTACK refuse with a line break in the reason is refused", () => {
  const id = mint()
  const before = tree(DD)
  const r = cli(["move", id, "refused", "--approver", "main-agent@design", "--reason", "one\n- forged log line"])
  refused(r, before)
})

test("CONTROL refuse with a plain reason is accepted", () => {
  const id = mint()
  const r = cli(["move", id, "refused", "--approver", "main-agent@design", "--reason", "plain"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
})

test("ATTACK set title with a DEL character is refused", () => {
  const id = mint()
  const before = tree(DD)
  const r = cli(["set", id, "title", "a\u007fb"])
  refused(r, before)
  assert.equal(typed(text(findCard(id))).THROW, undefined)
})

test("ATTACK set approval-judge with a value ending in U+2028 is refused", () => {
  const id = mint()
  const before = tree(DD)
  const beforeCard = pick(typed(text(findCard(id))))
  const r = cli(["set", id, "approval-judge", "main-agent@design" + String.fromCharCode(0x2028)])
  refused(r, before)
  assert.deepEqual(pick(typed(text(findCard(id)))), beforeCard, "typed approval-judge, approved, column and THROW must not change")
})

test("ATTACK set approval-judge with a value ending in U+2029 is refused", () => {
  const id = mint()
  const before = tree(DD)
  const beforeCard = pick(typed(text(findCard(id))))
  const r = cli(["set", id, "approval-judge", "main-agent@design" + String.fromCharCode(0x2029)])
  refused(r, before)
  assert.deepEqual(pick(typed(text(findCard(id)))), beforeCard, "typed approval-judge, approved, column and THROW must not change")
})

test("GUARD set approval-judge plain value is refused today", () => {
  const id = mint()
  const before = tree(DD)
  const r = cli(["set", id, "approval-judge", "main-agent@design"])
  refused(r, before)
})

test("ATTACK git-tracked archive with a line break in the reason is refused, git stays clean", () => {
  SCRATCH = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "biark-life-git-")))
  DD = path.join(SCRATCH, "design")
  for (const z of ["tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
  const file = card(DD, "EEEE0009")
  git(SCRATCH, ["init", "-q"])
  git(SCRATCH, ["config", "user.name", "biark-test"])
  git(SCRATCH, ["config", "user.email", "biark-test@example.invalid"])
  git(SCRATCH, ["add", "-A"])
  git(SCRATCH, ["commit", "-q", "-m", "seed"])
  const before = fs.readFileSync(file)
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, "archive", "EEEE0009", "--as", "cancelled", "--reason", "line one\n- forged log line"], { cwd: SCRATCH, encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  assert.notEqual(r.status, 0, "expected a refusal, got exit 0: " + r.stdout + r.stderr)
  assert.equal(git(SCRATCH, ["status", "--porcelain"]), "")
  assert.ok(fs.existsSync(file), "the card must still be under tasks/")
  assert.ok(fs.readFileSync(file).equals(before), "the card must keep its bytes")
})
