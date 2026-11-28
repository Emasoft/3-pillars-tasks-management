// TRDD-8ZVBIW66 (K94): scripts/kanbangrep-oracle.mjs, the in-process Node oracle of the kanbangrep plan. Its tests run on a fixture
// corpus this file writes (six cards, under 50 KB, in a temp folder with its own HOME and XDG folders). Grouped by mode and check:
// cards (1), next (1), blocked (2: open blockers, duplicate id), frontmatter (1), snapshot (2: the X2 snapshot and its scope),
// run (1: exit 3 for a card touched mid-run), arguments (1: exit 2 for bad arguments). Titles are in the test(...) calls.
//
// Runs the BUILT bundle through the oracle (bin/lib/card-graph.mjs must be current: scripts/check-bundles.mjs and build.mjs run before
// the tests in npm test). No Node 22-26 => FAIL loudly, never skip.
// KANBANGREP_ORACLE (read only here): the path of an oracle file to test instead of scripts/kanbangrep-oracle.mjs, so a mutated copy can be
// shown to fail this file (the mutation check of K94 step 2).
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const ORACLE = process.env.KANBANGREP_ORACLE ?? path.join(ROOT, "scripts", "kanbangrep-oracle.mjs")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()

const oracle = await import(pathToFileURL(ORACLE).href)

const STAMP = "2026-11-04T10:00:00+0100"
const card = ({ id, title, column, priority, blockedBy = [], npt = [], labels }) =>
  [
    "---", `trdd-id: ${id}`, `title: ${title}`, `column: ${column}`, `created: ${STAMP}`, `updated: ${STAMP}`,
    "current-owner: main", "assignee: main", "task-type: feature", "min-approval-requirement: none",
    "parent-trdd: null", `npt: [${npt.join(", ")}]`, "eht: []", `blocked-by: [${blockedBy.join(", ")}]`,
    "implementation-commits: []", "created-by: main",
    ...(priority === undefined ? [] : [`priority: ${priority}`]),
    ...(labels === undefined ? [] : [`labels: [${labels.join(", ")}]`]),
    "---", "", `# TRDD-${id}`, "", "## Done when", "- [ ] one", "",
  ].join("\n")

const BROKEN = ["---", "trdd-id: ORAAAA01", "title: [broken", "column: todo", "---", "", "# TRDD-ORAAAA01", ""].join("\n")

/** The six cards: [zone, id, slug, text]. 01 does not parse; 02 is open (dev); 03 waits on 02; 04 is complete; 05 waits only on 04 and on an id that is nowhere; 06 is archived. */
const CARDS = [
  ["proposals", "ORAAAA01", "broken", BROKEN],
  ["tasks", "ORAAAA02", "open-blocker", card({ id: "ORAAAA02", title: "open blocker", column: "dev", priority: 2 })],
  ["tasks", "ORAAAA03", "blocked-one", card({ id: "ORAAAA03", title: "blocked one", column: "todo", priority: 1, blockedBy: ["ORAAAA02"], labels: ["alpha", "beta"] })],
  ["tasks", "ORAAAA04", "done-four", card({ id: "ORAAAA04", title: "done four", column: "complete" })],
  ["tasks", "ORAAAA05", "ready-five", card({ id: "ORAAAA05", title: "ready five", column: "todo", priority: 3, blockedBy: ["ORAAAA99"], npt: ["ORAAAA04"] })],
  ["archived", "ORAAAA06", "archived-six", card({ id: "ORAAAA06", title: "archived six", column: "complete" })],
]
const fileName = (id, slug) => `TRDD-20261104_100000+0100-${id}-${slug}.md`
const rel = (zone, id, slug) => `${zone}/${fileName(id, slug)}`

/** Runs fn(T, dd, env) with a fresh temp folder holding the fixture corpus (T/proj/design), a HOME and the XDG folders, and removes the folder after. */
function withFixture(fn) {
  assert.ok(NODE, "no Node 22-26 found: this test must not be skipped")
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "kanbangrep-oracle-"))
  try {
    const env = { PATH: process.env.PATH, NO_COLOR: "1", HOME: path.join(T, "home"), TMPDIR: path.join(T, "tmp") }
    for (const name of ["home", "tmp", "xdg-config", "xdg-cache", "xdg-data", "xdg-state"]) fs.mkdirSync(path.join(T, name))
    Object.assign(env, { XDG_CONFIG_HOME: path.join(T, "xdg-config"), XDG_CACHE_HOME: path.join(T, "xdg-cache"), XDG_DATA_HOME: path.join(T, "xdg-data"), XDG_STATE_HOME: path.join(T, "xdg-state") })
    const dd = path.join(T, "proj", "design")
    for (const [zone, id, slug, text] of CARDS) {
      fs.mkdirSync(path.join(dd, zone), { recursive: true })
      fs.writeFileSync(path.join(dd, rel(zone, id, slug)), text)
    }
    fn(T, dd, env)
  } finally {
    // The temp folder is this test own scratch in the system temp folder.
    fs.rmSync(T, { recursive: true, force: true })
  }
}

const runOracle = (args, env) => spawnSync(NODE, [ORACLE, ...args], { encoding: "utf8", env })
const lines = (...objects) => objects.map((o) => JSON.stringify(o)).join("\n") + "\n"

/** cards mode: one exact line per card in the walk order (proposals, tasks, archived; names sorted), then the vanished line. */
test("oracle cards: every card in the walk order with its typed fields and open blockers", () => {
  withFixture((T, dd, env) => {
    const r = runOracle(["cards", "--design-dir", dd], env)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(r.stderr, "")
    const out = r.stdout.trim().split("\n").map((l) => JSON.parse(l))
    // The broken card carries the YAML error text, which belongs to js-yaml: only its shape is pinned, the rest of its line exactly.
    const broken = out[0]
    assert.match(broken.parseError, /line \d+, column \d+/)
    delete broken.parseError
    const expectedLines = [
      { blockerRefs: [], column: "(none)", file: rel("proposals", "ORAAAA01", "broken"), id: "ORAAAA01", labels: "", openBlockers: [], priority: null, title: "", zone: "proposals" },
      { blockerRefs: [], column: "dev", file: rel("tasks", "ORAAAA02", "open-blocker"), id: "ORAAAA02", labels: "", openBlockers: [], priority: "2", title: "open blocker", zone: "tasks" },
      { blockerRefs: ["ORAAAA02"], column: "todo", file: rel("tasks", "ORAAAA03", "blocked-one"), id: "ORAAAA03", labels: "alpha,beta", openBlockers: ["ORAAAA02"], priority: "1", title: "blocked one", zone: "tasks" },
      { blockerRefs: [], column: "complete", file: rel("tasks", "ORAAAA04", "done-four"), id: "ORAAAA04", labels: "", openBlockers: [], priority: null, title: "done four", zone: "tasks" },
      { blockerRefs: ["ORAAAA99", "ORAAAA04"], column: "todo", file: rel("tasks", "ORAAAA05", "ready-five"), id: "ORAAAA05", labels: "", openBlockers: [], priority: "3", title: "ready five", zone: "tasks" },
      { blockerRefs: [], column: "complete", file: rel("archived", "ORAAAA06", "archived-six"), id: "ORAAAA06", labels: "", openBlockers: [], priority: null, title: "archived six", zone: "archived" },
      { vanished: [] },
    ]
    assert.deepEqual(out.map((o) => JSON.stringify(o)), expectedLines.map((o) => JSON.stringify(o)))
    assert.ok(r.stdout.includes("\"openBlockers\":[\"ORAAAA02\"],\"priority\":\"1\""), "keys are not written sorted")
  })
})

/** next mode: the ranking of the one ranker trddgrep uses, then the open cards that do not parse. */
test("oracle next: ready cards ranked by what they unblock, the unparsed open card named", () => {
  withFixture((T, dd, env) => {
    const r = runOracle(["next", "--design-dir", dd], env)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(
      r.stdout,
      lines(
        { column: "dev", id: "ORAAAA02", priority: "2", rank: 1, title: "open blocker", unblocks: 1 },
        { column: "todo", id: "ORAAAA05", priority: "3", rank: 2, title: "ready five", unblocks: 0 },
        { unparsedOpen: ["ORAAAA01"] },
      ),
    )
  })
})

/** blocked mode: every card id with its open blockers, in the walk order; a ref to an id that is nowhere and a ref to a complete card are not open. */
test("oracle blocked: the open blockers of every card id", () => {
  withFixture((T, dd, env) => {
    const r = runOracle(["blocked", "--design-dir", dd], env)
    assert.equal(r.status, 0, r.stderr)
    assert.equal(
      r.stdout,
      lines(
        { id: "ORAAAA01", openBlockers: [] },
        { id: "ORAAAA02", openBlockers: [] },
        { id: "ORAAAA03", openBlockers: ["ORAAAA02"] },
        { id: "ORAAAA04", openBlockers: [] },
        { id: "ORAAAA05", openBlockers: [] },
        { id: "ORAAAA06", openBlockers: [] },
      ),
    )
  })
})

/** blocked mode: a duplicate id (a live copy in tasks/, an archived copy last in the walk) gives ONE row, built from the last copy: its openBlockers, not the first copy's. */
test("oracle blocked: a duplicate id gives one row, from its last copy", () => {
  withFixture((T, dd, env) => {
    fs.writeFileSync(path.join(dd, rel("tasks", "OPEN0002", "open-two")), card({ id: "OPEN0002", title: "open two", column: "dev" }))
    fs.writeFileSync(path.join(dd, rel("tasks", "DUPB0002", "dup-live")), card({ id: "DUPB0002", title: "dup live", column: "todo", blockedBy: ["OPEN0002"] }))
    fs.writeFileSync(path.join(dd, rel("archived", "DUPB0002", "dup-old")), card({ id: "DUPB0002", title: "dup old", column: "complete" }))
    const r = runOracle(["blocked", "--design-dir", dd], env)
    assert.equal(r.status, 0, r.stderr)
    const rows = r.stdout.trim().split("\n").map((l) => JSON.parse(l))
    // The walk gives the first DUPB0002 copy (tasks/) the place between ORAAAA01 and OPEN0002; the one row keeps that place and the last copy's data.
    assert.deepEqual(rows.map((o) => o.id), ["ORAAAA01", "DUPB0002", "OPEN0002", "ORAAAA02", "ORAAAA03", "ORAAAA04", "ORAAAA05", "ORAAAA06"])
    assert.deepEqual(rows.find((o) => o.id === "DUPB0002"), { id: "DUPB0002", openBlockers: [] })
  })
})

/** frontmatter mode: {data, error, file} per file through parseFrontmatter of the bundle; a bad block, a language fence and a non-mapping give data null and trddgrep own error text. */
test("oracle frontmatter: parsed data exactly, an error for a broken block, a js fence and a non-mapping top level", () => {
  withFixture((T, dd, env) => {
    const extra = path.join(T, "extra")
    fs.mkdirSync(extra)
    const jsFence = path.join(extra, "js-fence.md")
    const scalar = path.join(extra, "scalar.md")
fs.writeFileSync(jsFence, "---js\nconsole.log(1)\n---\nbody\n")
    const yamlFence = path.join(extra, "yaml-fence.md")
    fs.writeFileSync(yamlFence, "---yaml\na: 1\n---\nbody\n")
    fs.writeFileSync(scalar, "---\nfoo\n---\nbody\n")
    const good = path.join(dd, rel("tasks", "ORAAAA02", "open-blocker"))
    const broken = path.join(dd, rel("proposals", "ORAAAA01", "broken"))
    const r = runOracle(["frontmatter", good, broken, jsFence, scalar, yamlFence], env)
    assert.equal(r.status, 0, r.stderr)
    const out = r.stdout.trim().split("\n")
    assert.equal(
      out[0],
      JSON.stringify({
        data: {
          assignee: "main", "blocked-by": [], column: "dev", created: STAMP, "created-by": "main", "current-owner": "main", eht: [],
          "implementation-commits": [], "min-approval-requirement": "none", npt: [], "parent-trdd": null, priority: 2, "task-type": "feature",
          title: "open blocker", "trdd-id": "ORAAAA02", updated: STAMP,
        },
        error: null,
        file: good,
      }),
    )
    const rest = out.slice(1).map((l) => JSON.parse(l))
    assert.deepEqual(rest.map((o) => [o.file, o.data]), [[broken, null], [jsFence, null], [scalar, null], [yamlFence, null]])
    assert.match(rest[0].error, /line \d+, column \d+/)
// The messages are trddgrep own (parseFrontmatter of the bundle): ---js is refused by the fence rule first (it names a language); ---yaml too, which gray-matter alone would parse.
    assert.equal(rest[1].error, `frontmatter fence names a language (js); only a bare --- is allowed — ${jsFence}`)
    assert.equal(rest[3].error, `frontmatter fence names a language (yaml); only a bare --- is allowed — ${yamlFence}`)
    assert.equal(rest[2].error, `frontmatter is not a mapping — ${scalar}`)
  })
})

/** The X2 snapshot finds a touched mtime, a replaced inode and a new registry file, and finds nothing in an untouched tree. */
test("oracle snapshot: mtime, inode and a new registry file are each found, an untouched tree is not", () => {
  withFixture((T, dd) => {
    const registry = path.join(T, "home", ".claude", "3-pillars", "corpora.json")
    const target = path.join(dd, rel("tasks", "ORAAAA02", "open-blocker"))
    const sig = (line) => ({ ino: /ino=(\d+)/.exec(line)[1], mtime: /mtimeNs=(\d+)/.exec(line)[1] })
    const lineFor = (diff, file) => diff.find((l) => l.startsWith(`${file}: `))
    fs.utimesSync(target, 1_700_000_000, 1_700_000_000)
    const scope = { trees: [dd], entries: [registry] }

    const a = oracle.takeSnapshot(scope)
    assert.deepEqual(oracle.diffSnapshots(a, oracle.takeSnapshot(scope)), [], "an untouched tree must give no difference")

    // mtime only: same inode, another modification time.
    fs.utimesSync(target, 1_700_000_100, 1_700_000_100)
    const mtimeLine = lineFor(oracle.diffSnapshots(a, oracle.takeSnapshot(scope)), target)
    assert.ok(mtimeLine, "a changed mtime was not found")
    const [mb, ma] = mtimeLine.slice(target.length + 2).split(" -> ").map(sig)
    assert.equal(mb.ino, ma.ino)
    assert.notEqual(mb.mtime, ma.mtime)

    // inode only: the same content and the same mtime, written to another file and renamed over the first.
    fs.utimesSync(target, 1_700_000_000, 1_700_000_000)
    const b = oracle.takeSnapshot(scope)
    const replacement = `${target}.new`
    fs.writeFileSync(replacement, fs.readFileSync(target))
    fs.utimesSync(replacement, 1_700_000_000, 1_700_000_000)
    fs.renameSync(replacement, target)
    const inodeLine = lineFor(oracle.diffSnapshots(b, oracle.takeSnapshot(scope)), target)
    assert.ok(inodeLine, "a replaced inode was not found")
    const [ib, ia] = inodeLine.slice(target.length + 2).split(" -> ").map(sig)
    assert.equal(ib.mtime, ia.mtime)
    assert.notEqual(ib.ino, ia.ino)

    // the registry file: absent before, present after.
    const c = oracle.takeSnapshot(scope)
    fs.mkdirSync(path.dirname(registry), { recursive: true })
    fs.writeFileSync(registry, "{}")
    const regLine = lineFor(oracle.diffSnapshots(c, oracle.takeSnapshot(scope)), registry)
    assert.ok(regLine && regLine.includes(": absent -> file "), `a new registry file was not found: ${regLine}`)
  })
})

/**
 * The snapshot of a LOCAL corpus covers the PROJECT sibling design dir (projectDesignDirForLocal of the bundle): cardGraph outside() reads it beyond the root. The layout
 * <project>/.claude/local/design beside <project>/design makes the sibling a dir inside the temp folder, so the fixture layout alone is enough; a PROJECT corpus gets no extra tree.
 */
test("oracle snapshot scope: a LOCAL corpus adds its PROJECT sibling design dir, a PROJECT corpus does not", () => {
  withFixture((T, dd) => {
    const local = path.join(T, "proj", ".claude", "local", "design")
    fs.mkdirSync(path.join(local, "tasks"), { recursive: true })
    const scope = oracle.snapshotScope({ mode: "cards", designDir: local })
    assert.deepEqual(scope.trees, [local, dd])
    const keys = [...oracle.takeSnapshot(scope).keys()]
    for (const [zone, id, slug] of CARDS) assert.ok(keys.includes(path.join(dd, rel(zone, id, slug))), `the sibling card ${id} is not in the snapshot`)
    assert.deepEqual(oracle.snapshotScope({ mode: "cards", designDir: dd }).trees, [dd], "a PROJECT corpus has no sibling")
  })
})
/**
 * The exit-3 path through run() itself (X2): a preload, loaded with --import into the oracle process, touches the mtime of one card the moment the oracle first reads it, so the
 * corpus changes WHILE run() is between its two snapshots. run() must then print nothing on stdout, name the file on stderr and exit 3. Once for a PROJECT corpus (the card is in
 * the design dir) and once for a LOCAL corpus whose PROJECT sibling card is the one touched (reached only through cardGraph outside(), via a blocked-by ref of the local card), which
 * proves run() wires snapshotScope: a scope without the sibling tree would see no change and exit 0.
 */
test("oracle run: a card touched while the oracle runs gives exit 3, no stdout, the file named on stderr (project corpus and LOCAL sibling)", () => {
  withFixture((T, dd, env) => {
    const preload = path.join(T, "touch-while-reading.mjs")
    fs.writeFileSync(
      preload,
      [
        `import fs from "node:fs"`,
        `const read = fs.readFileSync`,
        `let touched = false`,
        `fs.readFileSync = function (file, ...rest) {`,
        `  const out = read.call(this, file, ...rest)`,
        `  if (!touched && typeof file === "string" && file.includes(process.env.TOUCH_ON_READ)) {`,
        `    touched = true`,
        `    const later = fs.statSync(file).mtimeMs / 1000 + 5`,
        `    fs.utimesSync(file, later, later)`,
        `  }`,
        `  return out`,
        `}`,
        ``,
      ].join("\n"),
    )
    const runTouching = (designDir, cardId) => spawnSync(NODE, ["--import", preload, ORACLE, "cards", "--design-dir", designDir], { encoding: "utf8", env: { ...env, TOUCH_ON_READ: cardId } })

    const projectRun = runTouching(dd, "ORAAAA02")
    assert.equal(projectRun.status, 3, projectRun.stdout + projectRun.stderr)
    assert.equal(projectRun.stdout, "")
    assert.match(projectRun.stderr, /the corpus changed while the oracle ran \(X2\)/)
    assert.ok(projectRun.stderr.includes(rel("tasks", "ORAAAA02", "open-blocker")), projectRun.stderr)

    const local = path.join(T, "proj", ".claude", "local", "design")
    fs.mkdirSync(path.join(local, "tasks"), { recursive: true })
    fs.writeFileSync(path.join(local, "tasks", fileName("ORALOC01", "local-one")), card({ id: "ORALOC01", title: "local one", column: "todo", npt: ["ORAAAA02"] }))
    const localRun = runTouching(local, "ORAAAA02")
    assert.equal(localRun.status, 3, localRun.stdout + localRun.stderr)
    assert.equal(localRun.stdout, "")
    assert.ok(localRun.stderr.includes(path.join(dd, rel("tasks", "ORAAAA02", "open-blocker"))), localRun.stderr)
  })
})
/** A missing --design-dir, an unknown mode and a design dir that is not there each exit 2 and print nothing on stdout. */
test("oracle arguments: bad arguments exit 2", () => {
  withFixture((T, dd, env) => {
    for (const args of [["cards"], ["bogus", "--design-dir", dd], ["next", "--design-dir", path.join(T, "nowhere")], ["frontmatter"]]) {
      const r = runOracle(args, env)
      assert.equal(r.status, 2, `${args.join(" ")}: ${r.stdout}${r.stderr}`)
      assert.equal(r.stdout, "")
    }
  })
})
