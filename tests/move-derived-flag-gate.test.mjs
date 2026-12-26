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


/** A child that may move to complete: release-via publish, one ticked box, parent-trdd names P, no derived flag. */
function completableChild(id, parent) {
  const lines = [
    "---", `trdd-id: ${id}`, "title: derived gate completable child", "column: ai_review",
    "created: 2026-12-10T12:00:00+0100", "updated: 2026-12-10T12:00:00+0100",
    "current-owner: main", "assignee: main", "task-type: feature", "min-approval-requirement: none",
    "release-via: publish", `parent-trdd: ${parent}`, "npt: []", "eht: []",
    "blocked-by: []", "implementation-commits: []", "created-by: main",
    "---", "", `# TRDD-${id} completable child`, "", "## Done when", "- [x] item 1", "",
  ]
  fs.writeFileSync(path.join(DD, "tasks", `TRDD-20261210_120000+0100-${id}-gate.md`), lines.join("\n"))
}
/** P lists an archived child C under eht: (or npt:) and C names P as parent without derived: true (the sole-claim archive case). */
function archivedClaimed(kind = "eht") {
  const P = mint("derived gate parent")
  const C = mint("derived gate child")
  const s1 = cli(["set", C, "parent-trdd", P])
  assert.equal(s1.status, 0, `set parent-trdd: ${s1.stdout}${s1.stderr}`)
  const m = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(m.status, 0, `move C cancelled: ${m.stdout}${m.stderr}`)
  const s2 = cli(["set", P, kind, `[${C}]`])
  assert.equal(s2.status, 0, `set ${kind}: ${s2.stdout}${s2.stderr}`)
  return { P, C }
}

for (const kind of ["eht", "npt"]) {
  test(`an archived child without derived, claimed by an open card under ${kind}:, is an ERROR whose message says to drop that claim, and dropping it clears the corpus`, () => {
    const { P } = archivedClaimed(kind)
    const r = cli(["validate"])
    assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
    assert.match(r.stdout, /^ERROR\tDERIVED-FLAG-MISSING\t/m)
    assert.ok(r.stdout.includes("this card is archived and cannot be edited"), r.stdout)
    assert.ok(r.stdout.includes(`from the ${kind} list of TRDD-${P}`), r.stdout)
    const s = cli(["set", P, kind, "[]"])
    assert.equal(s.status, 0, `set ${kind}: ${s.stdout}${s.stderr}`)
    const v = cli(["validate"])
    assert.equal(v.status, 0, `${v.stdout}${v.stderr}`)
    assert.doesNotMatch(v.stdout, /DERIVED-FLAG-MISSING/)
    assert.doesNotMatch(v.stdout, /^WARN\t/m)
  })
}

test("a claimer finished but not archived is frozen, so the message names the second-claim route instead of editing it", () => {
  const { P } = archivedClaimed()
  const file = locate(P).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, "column: complete"))
  const r = cli(["validate"])
  assert.ok(r.stdout.includes(`TRDD-${P} is archived or finished too`), r.stdout)
  assert.ok(!r.stdout.includes(`from the eht list of TRDD-${P}`), r.stdout)
})
test("when the only claimer is archived too, the message names the second-claim route, which keeps the other claim and turns the error into a warning", () => {
  const { P, C } = archivedClaimed()
  const P2 = mint("derived gate second parent")
  const s1 = cli(["set", P2, "npt", `[${C}]`])
  assert.equal(s1.status, 0, `set npt: ${s1.stdout}${s1.stderr}`)
  const m = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(m.status, 0, `move P: ${m.stdout}${m.stderr}`)
  const s2 = cli(["set", P2, "npt", "[]"])
  assert.equal(s2.status, 0, `drop P2: ${s2.stdout}${s2.stderr}`)
  const r = cli(["validate"])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.ok(r.stdout.includes(`TRDD-${P} is archived or finished too`), r.stdout)
  assert.ok(r.stdout.includes("keeping the entries already there"), r.stdout)
  const O = mint("derived gate open claimer")
  const OTHER = mint("derived gate other child")
  const s3 = cli(["set", O, "eht", `[${OTHER}]`])
  assert.equal(s3.status, 0, `set eht: ${s3.stdout}${s3.stderr}`)
  const s4 = cli(["set", OTHER, "parent-trdd", O])
  assert.equal(s4.status, 0, `set parent-trdd: ${s4.stdout}${s4.stderr}`)
  const f = cli(["fix", OTHER])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  const s5 = cli(["set", O, "eht", `[${OTHER}, ${C}]`])
  assert.equal(s5.status, 0, `set eht: ${s5.stdout}${s5.stderr}`)
  assert.match(fs.readFileSync(locate(O).file, "utf8"), new RegExp(`^eht:.*${OTHER}.*${C}`, "m"))
  const v = cli(["validate"])
  assert.equal(v.status, 0, `${v.stdout}${v.stderr}`)
  assert.match(v.stdout, /^WARN\tGRAPH-TWO-PARENTS\t/m)
  assert.doesNotMatch(v.stdout, /DERIVED-FLAG-MISSING/)
})

test("an open child that lacks derived: true is still an ERROR, and validate exits 1", () => {
  claimedChild()
  const r = cli(["validate"])
  assert.equal(r.status, 1, `${r.stdout}${r.stderr}`)
  assert.match(r.stdout, /^ERROR\tDERIVED-FLAG-MISSING\t/m)
  assert.ok(r.stdout.includes("repair the missing half"), r.stdout)
})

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
  assert.match(out, new RegExp(`trddgrep(\\.mjs)? fix ${C}\``), out)
  // What could still clear the finding afterwards: the two routes that the tests above take.
  assert.match(out, /could then be cleared only on open cards, by taking it out of the lists of TRDD-\w{8}, which loses the link, or by a second card that lists it too/)
  assert.doesNotMatch(out, /never/)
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
  const r = cli(["move", C, "design"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "tasks")
})

// TRDD-LI7CFFUJ, decided: a claim is counted per list entry, not per claiming card. A child in both lists of one card has no one kind
// for fix to write, so it is treated as two claims: lint reports it and the gate, which fix could not satisfy, lets the card archive.
test("one card listing the child in eht: and npt: counts as two claims: lint reports them, the gate does not refuse and archiving leaves no error", () => {
  const { P, C } = claimedChild()
  const s = cli(["set", P, "npt", `[${C}]`])
  assert.equal(s.status, 0, `set npt: ${s.stdout}${s.stderr}`)
  const before = cli(["validate"])
  assert.match(before.stdout, new RegExp(`^ERROR\\tGRAPH-TWO-PARENTS\\t${C}\\t.*${P}:npt, ${P}:eht`, "m"), before.stdout)
  const r = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(C).zone, "archived")
  const after = cli(["validate"])
  assert.equal(after.status, 0, `${after.stdout}${after.stderr}`)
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

test("archive route: a parent whose eht: holds the only claim on an archived child without derived is refused, names the claim, and writes nothing", () => {
  const { P } = archivedClaimed()
  const before = fs.readFileSync(locate(P).file, "utf8")
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok((r.stdout + r.stderr).includes("only claim"), r.stdout + r.stderr)
  assert.equal(locate(P).zone, "tasks", "a refused archive moved the card")
  assert.equal(fs.readFileSync(locate(P).file, "utf8"), before, "a refused archive wrote")
})

test("archive route: an npt: claim (not eht:) on an archived child is refused the same way, names the only claim, and writes nothing", () => {
  const { P } = archivedClaimed("npt")
  const before = fs.readFileSync(locate(P).file, "utf8")
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok((r.stdout + r.stderr).includes("only claim"), r.stdout + r.stderr)
  assert.equal(locate(P).zone, "tasks", "a refused archive moved the card")
  assert.equal(fs.readFileSync(locate(P).file, "utf8"), before, "a refused archive wrote")
})

test("archive route: once the parent drops the eht: claim, the same archive passes with exit 0 and the corpus lints clean", () => {
  const { P } = archivedClaimed()
  const s = cli(["set", P, "eht", "[]"])
  assert.equal(s.status, 0, `set eht: ${s.stdout}${s.stderr}`)
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(P).zone, "archived")
  const l = cli(["lint"])
  assert.equal(l.status, 0, `lint after the drop: ${l.stdout}${l.stderr}`)
})

test("archive route: two claimers of the archived child make the lineage ambiguous, so the archive passes with exit 0", () => {
  const { P, C } = archivedClaimed()
  const P2 = mint("derived gate second parent")
  const s = cli(["set", P2, "npt", `[${C}]`])
  assert.equal(s.status, 0, `set npt: ${s.stdout}${s.stderr}`)
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(P).zone, "archived")
})

test("archive route: an archived child with derived: true does not block the parent archive, exit 0", () => {
  const { P, C } = claimedChild()
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  const m = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(m.status, 0, `${m.stdout}${m.stderr}`)
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(P).zone, "archived")
})

test("archive route: a child still open does not block the parent archive, exit 0", () => {
  const { P, C } = claimedChild()
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(P).zone, "archived")
  assert.equal(locate(C).zone, "tasks")
})

test("archive route: an archived child whose parent-trdd names another card does not block the parent archive, exit 0", () => {
  const P = mint("derived gate parent")
  const C = mint("derived gate child")
  const Q = mint("derived gate other parent")
  const s1 = cli(["set", C, "parent-trdd", Q])
  assert.equal(s1.status, 0, `set parent-trdd: ${s1.stdout}${s1.stderr}`)
  const s2 = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s2.status, 0, `set eht: ${s2.stdout}${s2.stderr}`)
  const m = cli(["move", C, "cancelled", "--reason", "x"])
  assert.equal(m.status, 0, `${m.stdout}${m.stderr}`)
  const r = cli(["move", P, "cancelled", "--reason", "x"])
  assert.equal(r.status, 0, `${r.stdout}${r.stderr}`)
  assert.equal(locate(P).zone, "archived")
})

test("advance route: a child with no derived flag is refused at complete, fix repairs it, and the same move then passes and stays in tasks/", () => {
  const P = mint("derived gate parent")
  const C = "GGGG0001"
  completableChild(C, P)
  const s = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s.status, 0, `set eht: ${s.stdout}${s.stderr}`)
  const before = fs.readFileSync(locate(C).file, "utf8")
  const r = cli(["move", C, "complete", "--reason", "x"])
  assert.equal(r.status, 2, `${r.stdout}${r.stderr}`)
  assert.ok((r.stdout + r.stderr).includes("DERIVED-FLAG-MISSING"), r.stdout + r.stderr)
  assert.equal(locate(C).zone, "tasks", "a refused move left tasks/")
  assert.equal(fs.readFileSync(locate(C).file, "utf8"), before, "a refused move wrote")
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  const m = cli(["move", C, "complete", "--reason", "x"])
  assert.equal(m.status, 0, `${m.stdout}${m.stderr}`)
  assert.equal(locate(C).zone, "tasks")
})

test("a finished but unarchived child without derived is still repaired by fix, so its repair message holds", () => {
  const P = mint("derived gate parent")
  const C = "GGGG0002"
  completableChild(C, P)
  const file = locate(C).file
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, "column: complete"))
  const s = cli(["set", P, "eht", `[${C}]`])
  assert.equal(s.status, 0, `set eht: ${s.stdout}${s.stderr}`)
  assert.match(cli(["validate"]).stdout, /DERIVED-FLAG-MISSING/)
  const f = cli(["fix", C])
  assert.equal(f.status, 0, `${f.stdout}${f.stderr}`)
  assert.match(fs.readFileSync(locate(C).file, "utf8"), /^derived: true$/m)
})
