// TRDD-E5TV4T47: the machine contracts the ai-maestro-janitor consumes when it calls this plugin trddgrep instead of its
// own card reader. Each test pins one FROZEN surface byte for byte, so a change to it fails here before it breaks the
// janitor: (1) `--version` of the three tools, (2) the bare `--porcelain` listing, (3) `show <id> --json`, (4) unknown
// `ticket-*` frontmatter surviving `set` and `move` and the proposal zone moves, (5) the author tokens `new --author
// user` and `move --approver` write. Runs the BUILT CLIs (bin/lib/*.mjs) under a fake HOME and a mktemp corpus.
// No Node 22-26 => FAIL loudly, never skip.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const bundle = (tool) => path.join(ROOT, "bin", "lib", `${tool}.mjs`)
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
  return spawnSync(NODE, [bundle(tool), ...args], { cwd, encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
}
const cli = (args) => run("trddgrep", ["--design-dir", DD, ...args])

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "janitor-contracts-"))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
})
// WHY the guard: when beforeEach fails (no Node 22-26) T is unset, and rmSync(undefined) would throw and mask it.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })
  // The fixture corpus is <T>/proj/design, so the corpus name (what a main-agent@ identity must name when
  // there is no PRRD project-id) is "design": the approver below names it, and MBRMTQP5 made an invented one
  // a refusal. Derived from DD exactly as corpusProjectName derives it.
  const corpus = () => `main-agent@${path.basename(DD)}`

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
  // eslint-disable-next-line no-control-regex -- the machine surface must carry no ANSI escape byte at all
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
  // Untyped (TRDD-7UVVT1Q8): quotes decoded, a flow list is an array of strings, trailing spaces trimmed.
  assert.equal(o.frontmatter["ticket-dedupe-key"], "abc:123  x")
  assert.deepEqual(o.frontmatter["ticket-evidence"], ["a.log", "b c"])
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

// TRDD-7UVVT1Q8: `frontmatter` is the UNTYPED parse (js-yaml FAILSAFE_SCHEMA through gray-matter): every scalar is a string
// (quotes decoded), a sequence an array, a mapping an object; never a number, a boolean or a Date. npt and eht keep a
// non-local ref (gh:, cross-project, decision:) as written, exactly like blocked-by.
test("show --json: frontmatter values untyped, never YAML-typed; npt and eht keep non-local refs as written", () => {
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
  assert.deepEqual(fm["ticket-notes"], ["first", { second: "with colon" }])
  assert.deepEqual(fm.npt, ["TRDD-deps0001", "gh:Emasoft/x#9"])
  // Every SCALAR is a string: walk the whole value, arrays and mappings included (a bare `key:` null is pinned below).
  const scalars = (v) => (Array.isArray(v) ? v.flatMap(scalars) : v && typeof v === "object" ? Object.values(v).flatMap(scalars) : [v])
  for (const [k, v] of Object.entries(fm)) for (const s of scalars(v)) assert.equal(typeof s, "string", `${k} holds a ${typeof s}`)
  assert.deepEqual(o.npt, ["DEPS0001", "gh:Emasoft/x#9"])
  assert.deepEqual(o.eht, ["gh:Emasoft/y#3", "other-project:TRDD-ABCD1234"])
})

// TRDD-7UVVT1Q8 R2: the untyped shape on every YAML form a card can carry, read under LF, CRLF and a leading BOM; and npt
// and eht holding a malformed local ref (TRDD-12), which normalizeTrddRef would cut to "12": kept as written, never null.
test("show --json: block scalar, nested map, trailing and indented comments, quoted key, null forms, CRLF, BOM; malformed refs as written", () => {
  const f = put("tasks", "SHAP0001", {
    extra: [
      "ticket-block: |", "  line one", "  line two",
      "ticket-map:", "  inner: 1", "  deeper:", "    leaf: x",
      "ticket-trailing: value # a trailing comment",
      "\"ticket quoted key\": q",
      "  # an indented comment line",
      "ticket-bare:", "ticket-tilde: ~", "ticket-null: null",
    ],
  })
  const lf = fs.readFileSync(f, "utf8").replace("npt: []", "npt: [TRDD-12, TRDD-deps0001]").replace("eht: []", "eht: [TRDD-12]")
  for (const [label, text] of [["LF", lf], ["CRLF", lf.replace(/\n/g, "\r\n")], ["BOM", `\uFEFF${lf}`]]) {
    fs.writeFileSync(f, text)
    const r = cli(["show", "SHAP0001", "--json"])
    assert.equal(r.status, 0, `${label}: ${r.stdout}${r.stderr}`)
    const o = JSON.parse(r.stdout)
    const fm = o.frontmatter
    assert.equal(fm["ticket-block"], "line one\nline two\n", `${label}: a | block keeps its line breaks and the final one`)
    assert.deepEqual(fm["ticket-map"], { inner: "1", deeper: { leaf: "x" } }, label)
    assert.equal(fm["ticket-trailing"], "value", `${label}: a trailing comment is dropped`)
    assert.equal(fm["ticket quoted key"], "q", `${label}: a quoted key is decoded`)
    assert.ok(!Object.keys(fm).some((k) => k.includes("#")), `${label}: a comment became a key`)
    // The three null forms, as MEASURED on js-yaml 3.15.2 FAILSAFE: only the bare form is null.
    assert.equal(fm["ticket-bare"], null, label)
    assert.equal(fm["ticket-tilde"], "~", label)
    assert.equal(fm["ticket-null"], "null", label)
    assert.equal(fm["parent-trdd"], "null", label)
    assert.deepEqual(fm.npt, ["TRDD-12", "TRDD-deps0001"], label)
    assert.deepEqual(o.npt, ["TRDD-12", "DEPS0001"], label)
    assert.deepEqual(o.eht, ["TRDD-12"], label)
    for (const k of ["blocked-by", "npt", "eht", "implementation-commits"]) assert.ok(!o[k].includes(null), `${label}: ${k} holds a null`)
  }
})

// TRDD-7UVVT1Q8 A3: the untyped read takes gray-matter's OWN block, so an empty block is {} exactly like the typed parse.
test("show --json: an empty frontmatter block (---, ---) is {}", () => {
  const f = path.join(DD, "tasks", "TRDD-20261104_100000+0100-EMPT0001-probe.md")
  fs.writeFileSync(f, "---\n---\n\n# TRDD-EMPT0001 probe\n")
  const r = cli(["show", "EMPT0001", "--json"])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.deepEqual(JSON.parse(r.stdout).frontmatter, {})
})

// TRDD-7UVVT1Q8 R1: the untyped parse refuses a language fence ON ITS OWN (show --json re-reads the file, so this is the
// guard for a file swapped between the two reads), and FAILSAFE refuses the js-yaml 3 code tag. Imports the wrapper
// source directly: it imports only packages, so Node strips its types without a build.
test("parseFrontmatterUntyped refuses a language fence and !!js/function, and agrees with gray-matter on BOM and empty blocks", () => {
  const mod = path.join(ROOT, "src", "lib", "gray-matter-nocache.ts")
  const probe = `const m = await import(${JSON.stringify(mod)}); const out = {}
for (const [k, raw] of [["fence", "---js\\nx: 1\\n---\\n"], ["tag", "---\\nx: !!js/function \\"function () { return 1 }\\"\\n---\\n"]]) {
  try { m.parseFrontmatterUntyped(raw, "/p/f\\u202E\\u0007.md"); out[k] = "parsed" } catch (e) { out[k] = e.message } }
out.bom = m.parseFrontmatterUntyped("\\uFEFF---\\na: 1\\n---\\nbody", "f"); out.empty = m.parseFrontmatterUntyped("---\\n---\\nbody", "f")
console.log(JSON.stringify(out))`
  const r = spawnSync(NODE, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", probe], { cwd: ROOT, encoding: "utf8" })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  const out = JSON.parse(r.stdout)
  assert.match(out.fence, /^frontmatter fence names a language \(js\); only a bare --- is allowed — \/p\/f\.md$/)
  assert.match(out.tag, /unknown tag/)
  assert.deepEqual(out.bom, { a: "1" })
  assert.deepEqual(out.empty, {})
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
  for (const [id, approver] of [["APPR0001", "user"], ["APPR0002", corpus()]]) {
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
