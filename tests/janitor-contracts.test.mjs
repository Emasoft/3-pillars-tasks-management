// TRDD-E5TV4T47: the machine contracts the ai-maestro-janitor consumes when it calls this plugin trddgrep instead of its
// own card reader. Each test pins one FROZEN surface byte for byte, so a change to it fails here before it breaks the
// janitor: (1) `--version` of the three tools, (2) the bare `--porcelain` listing, (3) `show <id> --json`, (4) unknown
// `ticket-*` frontmatter surviving `set` and `move` and the proposal zone moves, (5) the author tokens `new --author
// user` and `move --approver` write. Runs the BUILT CLIs (dist/*.mjs) under a fake HOME and a mktemp corpus.
// No Node 22-25 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const dist = (tool) => path.join(ROOT, "dist", `${tool}.mjs`)
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, ".claude-plugin", "plugin.json"), "utf8")).version
const ISO = String.raw`\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}`
// Unknown keys as a ticket card carries them: a quoted value with a colon and two spaces, a flow list, trailing
// spaces, a slash and a hash. "Byte-for-byte" means these exact lines, trailing spaces included.
const TICKET_LINES = [
  "ticket-kind: bug-report",
  "ticket-dedupe-key: \"abc:123  x\"",
  "ticket-evidence: [a.log, \"b c\"]",
  "ticket-severity: HIGH   ",
  "ticket-origin: janitor/detector#7",
]
let T, DD

/** A card. `extra` lines go into the frontmatter, `body` replaces the default body. */
function card(id, { column = "todo", status = "tasked", title = `probe ${id}`, extra = [], body } = {}) {
  return [
    "---", `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`, `status: ${status}`,
    "created: 2026-11-04T10:00:00+0100", "updated: 2026-11-04T10:00:00+0100",
    "current-owner: main", "task-type: feature", "min-approval-requirement: none", ...extra,
    "parent-trdd: null", "npt: []", "eht: []", "created-by: main",
    "---", "", ...(body ?? [`# TRDD-${id} probe`, "", "## Approval log", "", "## Done when", "- [ ] one"]), "",
  ].join("\n")
}
function put(zone, id, opts) {
  const f = path.join(DD, zone, `TRDD-20261104_100000+0100-${id}-probe.md`)
  fs.mkdirSync(path.dirname(f), { recursive: true })
  fs.writeFileSync(f, card(id, opts))
  return f
}
/** Raw run: NO ANSI stripping, the machine surfaces must carry none on their own. */
function run(tool, args, cwd = T) {
  return spawnSync(NODE, [dist(tool), ...args], { cwd, encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
}
const cli = (args) => run("trddgrep", ["--design-dir", DD, ...args])

beforeEach(() => {
  assert.ok(NODE, "no Node 22-25 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "janitor-contracts-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-25) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

test("--version: trddgrep, prrdgrep and specgrep print exactly the plugin name and version, exit 0, no corpus needed", () => {
  for (const tool of ["trddgrep", "prrdgrep", "specgrep"]) {
    const r = run(tool, ["--version"])
    assert.equal(r.status, 0, `${tool}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, `3-pillars-tasks-management ${VERSION}\n`, tool)
    assert.equal(r.stderr, "", tool)
  }
})

test("bare --porcelain: one TAB row per card of every zone, path id column zone title, sorted, uncapped, no ANSI", () => {
  // 21 cards in ONE column: the human board caps a column at 20, the machine listing must not.
  const ids = Array.from({ length: 21 }, (_, i) => `TASK${String(i).padStart(4, "0")}`)
  const want = []
  want.push([put("proposals", "PROP0001", { column: "proposal", status: "proposed", title: "a proposal" }), "PROP0001", "proposal", "proposals", "a proposal"])
  for (const id of ids) want.push([put("tasks", id), id, "todo", "tasks", `probe ${id}`])
  want.push([put("archived", "ARCH0001", { column: "completed", status: "completed", title: "done one" }), "ARCH0001", "completed", "archived", "done one"])
  const r = cli(["--porcelain"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stdout, /\x1b/, "ANSI on the machine surface")
  assert.deepEqual(r.stdout.trimEnd().split("\n").map((l) => l.split("\t")), want)
})

test("show --json: one object with the frozen key set; refs, SHAs, raw frontmatter and the whole STATE block", () => {
  put("tasks", "DEPS0001")
  put("tasks", "JSON0001", {
    extra: ["blocked-by: [TRDD-deps0001, gh:Emasoft/x#9]", "implementation-commits: [7051d13abcdef, 49074d0]", ...TICKET_LINES],
    body: ["# probe", "", "## ⏵ STATE — READ THIS FIRST ON RESUME", "", "- line one", "", "- line two after a blank", "", "## Done when", "- [ ] one"],
  })
  const r = cli(["show", "JSON0001", "--json"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.equal(r.stdout.trimEnd().split("\n").length, 1, "one line of JSON")
  const o = JSON.parse(r.stdout)
  assert.deepEqual(Object.keys(o), ["id", "path", "column", "zone", "title", "frontmatter", "blocked-by", "npt", "eht", "implementation-commits", "state"])
  assert.equal(o.id, "JSON0001")
  assert.equal(o.path, path.join(DD, "tasks", "TRDD-20261104_100000+0100-JSON0001-probe.md"))
  assert.equal(o.column, "todo")
  assert.equal(o.zone, "tasks")
  assert.equal(o.title, "probe JSON0001")
  assert.equal(o.frontmatter.created, "2026-11-04T10:00:00+0100", "a timestamp stays the literal string")
  // As written (TRDD-7UVVT1Q8): quotes kept, a flow list stays its text, trailing spaces trimmed.
  assert.equal(o.frontmatter["ticket-dedupe-key"], "\"abc:123  x\"")
  assert.equal(o.frontmatter["ticket-evidence"], "[a.log, \"b c\"]")
  assert.equal(o.frontmatter["ticket-severity"], "HIGH")
  assert.deepEqual(o["blocked-by"], ["DEPS0001", "gh:Emasoft/x#9"])
  assert.deepEqual(o.npt, [])
  assert.deepEqual(o.eht, [])
  assert.deepEqual(o["implementation-commits"], ["7051d13abcdef", "49074d0"])
  assert.equal(o.state, "- line one\n\n- line two after a blank")
  put("tasks", "NOST0001")
  assert.equal(JSON.parse(cli(["show", "NOST0001", "--json"]).stdout).state, null)
  for (const args of [["board", "--json"], ["show", "JSON0001", "--json", "--porcelain"]]) {
    const bad = cli(args)
    assert.equal(bad.status, 2, `${args.join(" ")}: ${bad.stdout}${bad.stderr}`)
    assert.equal(bad.stdout, "", args.join(" "))
  }
})

// TRDD-7UVVT1Q8: `frontmatter` carries every top-level value AS WRITTEN (the text after `key:` trimmed, quotes kept, an
// indented continuation block joined with "\n"), never the YAML-typed value: no number, no Date, no array. npt and
// eht keep a non-local ref (gh:, cross-project, decision:) as written, exactly like blocked-by.
test("show --json: frontmatter values as written, never YAML-typed; npt and eht keep non-local refs as written", () => {
  const f = put("tasks", "RAWV0001", {
    extra: ["priority: 1", "review-after: 2026-12-01", "ticket-number: 12345678", "ticket-notes:", "  - first", "  - second: with colon"],
  })
  fs.writeFileSync(f, fs.readFileSync(f, "utf8")
    .replace("npt: []", "npt: [TRDD-deps0001, gh:Emasoft/x#9]")
    .replace("eht: []", "eht: [gh:Emasoft/y#3, other-project:TRDD-ABCD1234]"))
  const r = cli(["show", "RAWV0001", "--json"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const o = JSON.parse(r.stdout)
  const fm = o.frontmatter
  assert.equal(fm.priority, "1")
  assert.equal(fm["review-after"], "2026-12-01")
  assert.equal(fm["ticket-number"], "12345678")
  assert.equal(fm.created, "2026-11-04T10:00:00+0100")
  assert.equal(fm["ticket-notes"], "- first\n- second: with colon")
  assert.equal(fm.npt, "[TRDD-deps0001, gh:Emasoft/x#9]")
  for (const [k, v] of Object.entries(fm)) assert.equal(typeof v, "string", `${k} is ${typeof v}`)
  assert.deepEqual(o.npt, ["DEPS0001", "gh:Emasoft/x#9"])
  assert.deepEqual(o.eht, ["gh:Emasoft/y#3", "other-project:TRDD-ABCD1234"])
})

/** The ticket-* lines of a file, in file order — the bytes that must survive. */
const ticketLines = (f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => l.startsWith("ticket-"))

test("unknown ticket-* keys survive set and move byte-for-byte; proposal to planned moves to tasks, to refused stays", () => {
  const p1 = put("proposals", "TICK0001", { column: "proposal", status: "proposed", extra: TICKET_LINES })
  const p2 = put("proposals", "TICK0002", { column: "proposal", status: "proposed", extra: TICKET_LINES })
  let r = cli(["set", "TICK0001", "priority", "3"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(ticketLines(p1), TICKET_LINES, "after set")
  r = cli(["move", "TICK0001", "planned", "--approver", "user", "--reason", "probe"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const moved = path.join(DD, "tasks", path.basename(p1))
  assert.ok(!fs.existsSync(p1), "left design/proposals/")
  assert.ok(fs.existsSync(moved), "landed in design/tasks/")
  assert.deepEqual(ticketLines(moved), TICKET_LINES, "after move planned")
  r = cli(["move", "TICK0002", "refused", "--approver", "user"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.ok(fs.existsSync(p2), "a refused card stays in design/proposals/")
  assert.ok(!fs.existsSync(path.join(DD, "tasks", path.basename(p2))))
  assert.match(fs.readFileSync(p2, "utf8"), /^column: refused$/m)
  assert.deepEqual(ticketLines(p2), TICKET_LINES, "after move refused")
})

test("author tokens: new --author user and move --approver write these exact frontmatter and Approval log forms", () => {
  const r = cli(["new", "--title", "author probe", "--task-type", "feature", "--author", "user"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const made = fs.readdirSync(path.join(DD, "tasks")).find((n) => n.endsWith("-author-probe.md"))
  const text = fs.readFileSync(path.join(DD, "tasks", made), "utf8")
  for (const l of ["created-by: user", "current-owner: user", "assignee: user", "mandated-by: none", "approval-judge: user"]) {
    assert.match(text, new RegExp(`^${l}$`, "m"), l)
  }
  assert.match(text, new RegExp(`^- ${ISO} — MANDATE issued by user \\(min-approval-requirement: none\\)\\. Pre-approved: issuer authority >= required approver\\. No approval request was sent\\.$`, "m"))
  for (const [id, approver] of [["APPR0001", "user"], ["APPR0002", "main-agent@probe-project"]]) {
    const f = put("proposals", id, { column: "proposal", status: "proposed" })
    const m = cli(["move", id, "planned", "--approver", approver, "--reason", "probe"])
    assert.equal(m.status, 0, m.stdout + m.stderr)
    const after = fs.readFileSync(path.join(DD, "tasks", path.basename(f)), "utf8")
    assert.match(after, new RegExp(`^approval-judge: ${approver}$`, "m"))
    assert.match(after, new RegExp(`^- ${ISO} — APPROVED by ${approver} \\(min-approval-requirement: none\\)\\. probe\\.$`, "m"))
  }
  const f = put("proposals", "REFU0001", { column: "proposal", status: "proposed" })
  const m = cli(["move", "REFU0001", "refused", "--approver", "user"])
  assert.equal(m.status, 0, m.stdout + m.stderr)
  assert.match(fs.readFileSync(f, "utf8"), new RegExp(`^- ${ISO} — REFUSED by user \\(min-approval-requirement: none\\)\\. refused at proposal gate\\.$`, "m"))
})
