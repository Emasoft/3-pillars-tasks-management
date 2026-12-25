import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const bundle = fileURLToPath(new URL("../bin/lib/trddgrep.mjs", import.meta.url))
const id = "ARCV1234"
// The approver names the corpus folder (the identity check reads it when there is no PRRD), so both are
// derived from the same mkdtemp prefix; `root` is assigned in fixture() below.
let actor
const name = `TRDD-20260701_120000+0000-${id}-synthetic-archive.md`
const from = `design/tasks/${name}`
const to = `design/archived/${name}`
const marker = "staged-control.txt"

function fixture(t, { via = "none", mark = "x", rootName } = {}) {
  // "archive-index-fixture" is the corpus folder name the identity check reads when the corpus has no PRRD,
  // so the mkdtemp suffix must not end in a digit: normalizeProjectId would keep it and refuse the approver.
  // A named root nests under the unique mkdtemp parent: "true" normalizes to no project id, so the CLI
  // has no approver to derive; the parent keeps the path unique and the cleanup a single rm.
  const parent = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "archive-index-fixture-"))
  const root = rootName ? path.join(parent, rootName) : parent
  if (rootName) fs.mkdirSync(root)
  actor = `main-agent@${path.basename(root)}`
  t.after(() => fs.rmSync(parent, { recursive: true, force: true }))
  const design = path.join(root, "design")
  for (const zone of ["tasks", "archived"]) fs.mkdirSync(path.join(design, zone), { recursive: true })
  const source = path.join(root, from)
  const destination = path.join(root, to)
  const card = [
    "---", `trdd-id: ${id}`, "title: Synthetic archive", "column: ai_review", "status: tasked",
    "created: 2026-07-01T12:00:00+0000", "updated: 2026-07-01T12:00:00+0000",
    `current-owner: ${actor}`, `created-by: ${actor}`, `assignee: ${actor}`,
    "task-type: bugfix", "min-approval-requirement: none", `release-via: ${via}`,
    "npt: []", "eht: []", "blocked-by: []", "---", "", "# Synthetic archive", "",
    "## Acceptance", `- [${mark}] Preserve this body`, "",
  ].join("\n")
  fs.writeFileSync(source, card)
  fs.writeFileSync(path.join(root, marker), "unrelated staged content\n")
  // Keep the fixture out of the real Git config and corpus registry.
  const home = path.join(root, "home")
  fs.mkdirSync(home)
  const env = { PATH: process.env.PATH ?? "", HOME: home, XDG_CONFIG_HOME: home,
    TMPDIR: root, TMP: root, TEMP: root, GIT_CONFIG_NOSYSTEM: "1", NO_COLOR: "1" }
  const run = (bin, argv) => spawnSync(bin, argv, { cwd: root, env, encoding: "utf8", timeout: 60000, maxBuffer: 262144 })
  const git = (...argv) => {
    const r = run("git", argv)
    assert.ifError(r.error)
    assert.equal(r.status, 0, `git ${argv.join(" ")}: ${r.stderr}`)
    return r.stdout
  }
  git("init", "--quiet")
  git("add", "--", from, marker)
  const index = path.join(root, ".git", "index")
  const indexBefore = fs.readFileSync(index)
  const entriesBefore = git("ls-files", "--stage", "-z")
  const cli = (...argv) => {
    const r = run(process.execPath, [bundle, "--no-index", "--design-dir", design, ...argv, "--approver", actor])
    assert.ifError(r.error)
    return r
  }
  const cliRaw = (...argv) => run(process.execPath, [bundle, "--no-index", "--design-dir", design, ...argv])
  const unchangedIndex = () => {
    assert.deepEqual(fs.readFileSync(index), indexBefore, "actual index bytes changed")
    assert.equal(git("ls-files", "--stage", "-z"), entriesBefore, "staged entries changed")
  }
  const unchangedCard = () => {
    assert.equal(fs.readFileSync(source, "utf8"), card)
    assert.ok(!fs.existsSync(destination))
  }
  const archived = column => {
    assert.ok(!fs.existsSync(source))
    const text = fs.readFileSync(destination, "utf8")
    assert.ok(text.split("\n").includes(`column: ${column}`))
    assert.match(text, /^status: archived$/m)
    assert.match(text, /^- \[x\] Preserve this body$/m)
    assert.match(text, /^## Approval log$/m)
  }
  return { cli, cliRaw, git, unchangedIndex, unchangedCard, archived, root, source }
}

const routes = [
  ["move", ["move", id, "complete"], "complete"],
  ["archive", ["archive", id, "--as", "completed"], "completed"],
]
for (const [verb, argv, column] of routes) {
  test(`${verb} no-stage archives without touching pre-existing staging`, t => {
    const f = fixture(t)
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 0, r.stdout + r.stderr)
    f.unchangedIndex()
    f.archived(column)
  })
  test(`${verb} no-stage preserves index and card when checklist is open`, t => {
    const f = fixture(t, { mark: " " })
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /checklist|acceptance/i)
    f.unchangedIndex()
    f.unchangedCard()
  })
  test(`${verb} default stages the archived file and its final content`, t => {
    const f = fixture(t)
    const markerBefore = f.git("rev-parse", `:${marker}`)
    const r = f.cli(...argv)
    assert.equal(r.status, 0, r.stdout + r.stderr)
    f.archived(column)
    assert.equal(f.git("ls-files", "--", from, to), `${to}\n`)
    assert.equal(f.git("rev-parse", `:${to}`), f.git("hash-object", "--no-filters", to))
    assert.equal(f.git("rev-parse", `:${marker}`), markerBefore)
  })
}

for (const [verb, argv] of routes) {
  test(`${verb} no-stage refuses a linked source without changing either copy or the index`, t => {
    const f = fixture(t)
    // A linked source is not owned exclusively by the card path; do not retire it.
    const alias = path.join(f.root, "source-alias.md")
    const before = fs.readFileSync(f.source)
    fs.linkSync(f.source, alias)
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, "")
    assert.match(r.stderr, /regular, single-link file/)
    f.unchangedIndex()
    f.unchangedCard()
    assert.deepEqual(fs.readFileSync(alias), before)
    assert.deepEqual(fs.readdirSync(path.join(f.root, "design", "archived")), [])
  })
}
for (const [verb, argv] of routes) {
  test(`TRDD-90E6EL3J: ${verb} no-stage refuses an unresolved blocker`, t => {
    const f = fixture(t)
    const blocked = fs.readFileSync(f.source, "utf8")
      .replace("column: ai_review\n", "column: blocked\n")
      .replace("blocked-by: []\n", "blocked-by: [GATE0001]\npre-block-column: ai_review\n")
    assert.match(blocked, /^column: blocked$/m)
    assert.match(blocked, /^blocked-by: \[GATE0001\]$/m)
    fs.writeFileSync(f.source, blocked)
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, "")
    assert.match(r.stderr, /still open or unresolvable: GATE0001/)
    f.unchangedIndex()
    assert.equal(fs.readFileSync(f.source, "utf8"), blocked)
    assert.deepEqual(fs.readdirSync(path.join(f.root, "design", "archived")), [])
  })
  test(`TRDD-90E6EL3J: ${verb} no-stage preserves an existing destination`, t => {
    const f = fixture(t)
    const destination = path.join(f.root, to)
    const retained = "Existing archive bytes\n"
    const before = fs.readFileSync(f.source)
    fs.writeFileSync(destination, retained, { flag: "wx" })
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.equal(r.stdout, "")
    assert.match(r.stderr, /ambiguous TRDD id|more than one file carries id/)
    f.unchangedIndex()
    assert.deepEqual(fs.readFileSync(f.source), before)
    assert.equal(fs.readFileSync(destination, "utf8"), retained)
    assert.deepEqual(fs.readdirSync(path.dirname(destination)), [name])
  })
}
test("move no-stage refuses an in-place completion", t => {
  const f = fixture(t, { via: "publish" })
  const r = f.cli("move", id, "complete", "--no-stage")
  assert.equal(r.status, 2, r.stdout + r.stderr)
  assert.match(r.stderr, /--no-stage applies only to moves into archived\//)
  f.unchangedIndex()
  f.unchangedCard()
})
// TRDD-90E6EL3J: --no-stage must refuse, roll back, and leave the index alone on every failure path.
for (const [verb, argv] of routes) {
  test(`TRDD-90E6EL3J: ${verb} no-stage refuses an explicit invalid approver`, t => {
    const f = fixture(t)
    const r = f.cliRaw(...argv, "--no-stage", "--approver", "not-an-identity")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.ok(r.stderr.length > 0)
    assert.match(r.stderr, /approver|identity|PRRD/i)
    f.unchangedIndex()
    f.unchangedCard()
  })
test(`TRDD-90E6EL3J: ${verb} no-stage refuses when no approver is derivable`, t => {
    const f = fixture(t, { rootName: "true" })
    const r = f.cliRaw(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.ok(r.stderr.length > 0)
    assert.match(r.stderr, /approver|identity|PRRD/i)
    f.unchangedIndex()
    f.unchangedCard()
  })
  test(`TRDD-90E6EL3J: ${verb} no-stage rolls back when the source cannot be removed`, t => {
    const f = fixture(t)
    const before = fs.readFileSync(f.source, "utf8")
    try {
      fs.chmodSync(path.join(f.root, "design", "tasks"), 0o555)
      const r = f.cli(...argv, "--no-stage")
      assert.equal(r.status, 2, r.stdout + r.stderr)
      assert.match(r.stderr, /archive not completed; original retained/)
      assert.equal(fs.readFileSync(f.source, "utf8"), before)
      assert.deepEqual(fs.readdirSync(path.join(f.root, "design", "archived")), [])
      f.unchangedIndex()
    } finally {
      fs.chmodSync(path.join(f.root, "design", "tasks"), 0o755)
    }
  })
  test(`TRDD-90E6EL3J: ${verb} no-stage preserves a dangling destination link`, t => {
    const f = fixture(t)
    const destination = path.join(f.root, to)
    fs.symlinkSync("nowhere", destination)
    const before = fs.readFileSync(f.source)
    const r = f.cli(...argv, "--no-stage")
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, /ambiguous TRDD id|more than one file carries id/)
    assert.ok(fs.lstatSync(destination).isSymbolicLink())
    assert.equal(fs.readlinkSync(destination), "nowhere")
    assert.deepEqual(fs.readFileSync(f.source), before)
    f.unchangedIndex()
  })
}
