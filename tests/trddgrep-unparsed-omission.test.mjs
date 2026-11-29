// TRDD-7UVVT1Q8 S12: a card whose frontmatter does not parse (a language fence, bad YAML, a non-mapping top level) has no
// readable row. board, next, search, show, why, roots and --porcelain (bare and with a pattern) OMIT it from stdout,
// print every other row as before, name each omitted card on stderr (one line: id, file, parse error) and exit 3, a
// PARTIAL answer; 3 outranks a search miss (1). lint and validate keep their own grammar (UNPARSEABLE, exit 1). Before
// S12 every one of these exited 0 with the broken card printed as column "(none)" and an empty title. Each case runs
// with the index and with --no-index: the index row of a broken card carries no error, so both feeders are pinned.
// Runs the BUILT CLI (bin/lib/trddgrep.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL, never skip.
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

const card = (id, column, extra = []) => [
  "---", `trdd-id: ${id}`, `title: Readable ${id} alpha`, `column: ${column}`, "status: tasked",
  "created: 2026-11-04T10:00:00+0100", "updated: 2026-11-04T10:00:00+0100", "task-type: feature", ...extra,
  "---", "", `# ${id} alpha`, "",
].join("\n")
// The three broken shapes, each with "alpha" in its body so a search would have matched it.
const BROKEN = {
  FENCE001: ["---js", '{ "title": "fenced alpha" }', "---", "", "# fenced alpha", ""].join("\n"),
  YAMLBAD1: ["---", "title: bad alpha", "column: [todo", "---", "", "# bad alpha", ""].join("\n"),
  LISTTOP1: ["---", "- a", "- b", "---", "", "# list alpha", ""].join("\n"),
}
const fileOf = (id) => path.join(DD, "tasks", `TRDD-20261104_100000+0100-${id}-probe.md`)

function run(args) {
  const r = spawnSync(NODE, [path.join(ROOT, "bin", "lib", "trddgrep.mjs"), "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  assert.equal(r.error, undefined, `spawn failed: ${r.error}`)
  return r
}
/** stdout carries no row of a broken card; stderr names exactly `ids`, one line each, with the file and the error. */
function assertOmitted(r, what, ids = Object.keys(BROKEN)) {
  assert.equal(r.status, 3, `${what}: a partial answer must exit 3\n${r.stdout}${r.stderr}`)
  for (const id of Object.keys(BROKEN)) assert.ok(!r.stdout.includes(id), `${what}: a row of ${id} reached stdout\n${r.stdout}`)
  const lines = r.stderr.split("\n").filter((l) => l.includes("frontmatter does not parse"))
  assert.equal(lines.length, ids.length, `${what}: one stderr line per omitted card\n${r.stderr}`)
  for (const id of ids) {
    const line = lines.find((l) => l.includes(`trddgrep: ${id} omitted`))
    assert.ok(line && line.includes(fileOf(id)), `${what}: stderr does not name ${id} and its file\n${r.stderr}`)
  }
}

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "trddgrep-unparsed-")))
  DD = path.join(T, "proj", "design")
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, z), { recursive: true })
  fs.writeFileSync(fileOf("GOODTODO"), card("GOODTODO", "todo"))
  // Held by the bad-YAML card: makes it a root blocker for `roots` and a node of the `why` chain.
  fs.writeFileSync(fileOf("HELDBY01"), card("HELDBY01", "blocked", ["blocked-by: [YAMLBAD1]", "pre-block-column: todo"]))
  for (const [id, text] of Object.entries(BROKEN)) fs.writeFileSync(fileOf(id), text)
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

for (const [mode, extra] of [["with the index", []], ["--no-index", ["--no-index"]]]) {
  test(`board, --porcelain and next print every readable row, omit each broken card and exit 3 (${mode})`, () => {
    const board = run(["board", ...extra])
    assertOmitted(board, "board")
    assert.match(board.stdout, /GOODTODO/)
    assert.match(board.stdout, /2 open cards/, "the header counts only the readable cards")
    assert.doesNotMatch(board.stdout, /NO COLUMN/, board.stdout)
    const bare = run(["--porcelain", ...extra])
    assertOmitted(bare, "--porcelain")
    assert.deepEqual(bare.stdout.trim().split("\n").map((l) => l.split("\t")[1]).sort(), ["GOODTODO", "HELDBY01"])
    const col = run(["--porcelain", "--column", "todo", ...extra])
    assertOmitted(col, "--porcelain --column todo")
    assert.deepEqual(col.stdout.trim().split("\n").map((l) => l.split("\t")[1]), ["GOODTODO"])
    const next = run(["next", ...extra])
    assertOmitted(next, "next")
    assert.match(next.stdout, /GOODTODO/)
  })

  test(`search and search --porcelain omit each broken card and exit 3; 3 outranks a miss (${mode})`, () => {
    for (const args of [["alpha"], ["alpha", "--porcelain"]]) {
      const r = run([...args, ...extra])
      assertOmitted(r, args.join(" "))
      assert.match(r.stdout, /GOODTODO/)
    }
    const rows = run(["alpha", "--porcelain", ...extra]).stdout.trim().split("\n")
    assert.deepEqual(rows.map((l) => l.split("\t")[1]).sort(), ["GOODTODO", "HELDBY01"])
    const miss = run(["zzz-no-such-text", "--porcelain", ...extra])
    assertOmitted(miss, "search miss")
    assert.equal(miss.stdout, "")
  })

  test(`show, show --porcelain and show --json of a broken card: empty stdout, one stderr line, exit 3 (${mode})`, () => {
    for (const id of Object.keys(BROKEN)) {
      for (const args of [["show", id], ["show", id, "--porcelain"], ["show", id, "--json"]]) {
        const r = run([...args, ...extra])
        assertOmitted(r, args.join(" "), [id])
        assert.equal(r.stdout, "", `${args.join(" ")} printed to stdout`)
      }
    }
    // A readable card is a complete answer, whatever else in the corpus is broken.
    const ok = run(["show", "GOODTODO", "--porcelain", ...extra])
    assert.equal(ok.status, 0, ok.stdout + ok.stderr)
    assert.equal(ok.stderr, "")
  })

  // The typed parse accepts an explicit !!int tag, the untyped FAILSAFE read show --json uses refuses it: the board
  // serves the card, show --json cannot. Same answer as any unparseable card: empty stdout, the file on stderr, exit 3.
  test(`show --json of a card only the FAILSAFE read refuses: empty stdout, one stderr line, exit 3 (${mode})`, () => {
    fs.writeFileSync(fileOf("TAGGED01"), card("TAGGED01", "todo", ["priority: !!int 3"]))
    const r = run(["show", "TAGGED01", "--json", ...extra])
    assert.equal(r.status, 3, r.stdout + r.stderr)
    assert.equal(r.stdout, "")
    assert.ok(r.stderr.includes("trddgrep: TAGGED01 omitted") && r.stderr.includes(fileOf("TAGGED01")), r.stderr)
    assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr)
  })

  test(`why and roots omit a broken blocker's row and exit 3 (${mode})`, () => {
    const why = run(["why", "HELDBY01", ...extra])
    assertOmitted(why, "why", ["YAMLBAD1"])
    assert.match(why.stdout, /HELDBY01/)
    const roots = run(["roots", ...extra])
    assertOmitted(roots, "roots", ["YAMLBAD1"])
  })

  test(`control: with no broken card every verb exits as before, nothing on stderr; lint keeps exit 1 (${mode})`, () => {
    const lint = run(["lint", ...extra])
    assert.equal(lint.status, 1, lint.stdout + lint.stderr)
    // A defensive strip of colour codes; trddgrep prints no colour to a pipe since TRDD-YTMZIMXM.
    // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
    assert.match(lint.stdout.replace(/\x1b\[[0-9;]*m/g, ""), /UNPARSEABLE ×3/)
    for (const id of Object.keys(BROKEN)) fs.rmSync(fileOf(id))
    fs.writeFileSync(fileOf("HELDBY01"), card("HELDBY01", "todo"))
    for (const [args, code] of [[["board"], 0], [["--porcelain"], 0], [["next"], 0], [["alpha"], 0], [["zzz-no-such-text"], 1], [["show", "GOODTODO"], 0], [["roots"], 0]]) {
      const r = run([...args, ...extra])
      assert.equal(r.status, code, `${args.join(" ")}\n${r.stdout}${r.stderr}`)
      assert.doesNotMatch(r.stderr, /does not parse/, args.join(" "))
    }
  })
}
