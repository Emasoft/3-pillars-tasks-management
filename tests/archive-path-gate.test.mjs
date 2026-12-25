// The archive path gate (issue 63, TRDD-QY0E2KQ8): a card holding a home folder path that names an account cannot be finished
// or archived while its body can still be edited. Runs the BUILT CLI under a fake HOME and a mktemp corpus.
// The paths are assembled at run time so this file holds none itself.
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

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "path-gate-"))
  DD = path.join(T, "design")
  for (const zone of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(DD, zone), { recursive: true })
})
afterEach(() => {
  fs.rmSync(T, { recursive: true, force: true })
})

function cli(args) {
  const r = spawnSync(NODE, [DIST, "--design-dir", DD, ...args], { encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1" } })
  return { ...r, out: `${r.stdout}${r.stderr}` }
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
/** A card at `column` whose body ends with one line naming `target`. */
function cardNaming(target, column = "ai_review") {
  const r = cli(["new", "--title", "path card", "--task-type", "feature", "--author", "user"])
  assert.equal(r.status, 0, r.out)
  const id = /created (\w{8})/.exec(r.stdout)[1]
  const { file } = locate(id)
  const text = fs.readFileSync(file, "utf8").replace(/^column: .*$/m, `column: ${column}`)
  // A ticked acceptance box, so the completion gate does not refuse first.
  fs.writeFileSync(file, `${text}\n## Done when\n\n- [x] done\n\nsee ${target} for details\n`)
  return id
}

const TARGETS = {
  macOS: ["", "Users", "alice", "file.txt"].join("/"),
  Linux: ["", "home", "alice", "file.txt"].join("/"),
  Windows: ["C:", "Users", "alice", "file.txt"].join("\\"),
  "Windows without a trailing separator": ["C:", "Users", "alice"].join("\\"),
  "lower case Windows": ["c:", "users", "alice", "file.txt"].join("\\"),
}
const ARCHIVE = (id) => ["archive", id, "--approver", "user", "--reason", "probe"]

/** The write is refused by this gate and the card neither moves nor changes. */
function assertGated(id, args) {
  const before = fs.readFileSync(locate(id).file)
  const r = cli(args)
  assert.equal(r.status, 2, r.out)
  assert.match(r.out, /line \d+ holds a home folder path/)
  assert.equal(locate(id).zone, "tasks")
  assert.deepEqual(fs.readFileSync(locate(id).file), before)
}

for (const [label, target] of Object.entries(TARGETS)) {
  test(`finishing or archiving a card with a ${label} home path is refused and writes nothing`, () => {
    for (const column of ["complete", "cancelled"]) {
      const id = cardNaming(target)
      assertGated(id, ["move", id, column, "--reason", "probe"])
    }
  })
}

test("a failed card with a home path cannot be archived as it is", () => {
  const id = cardNaming(TARGETS.macOS, "failed")
  assertGated(id, ARCHIVE(id))
})

test("a placeholder account name passes the gate", () => {
  for (const target of [["", "Users", "<name>", "file.txt"].join("/"), ["C:", "Users", "<name>", "file.txt"].join("\\")]) {
    const id = cardNaming(target)
    const r = cli(["move", id, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, r.out)
    assert.equal(locate(id).zone, "archived")
  }
})

test("system profiles pass the gate", () => {
  for (const target of [["", "Users", "Shared", "x"].join("/"), ["C:", "Users", "Public", "x"].join("\\")]) {
    const id = cardNaming(target)
    const r = cli(["move", id, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, `${target}: ${r.out}`)
  }
})

test("a home path in the reason is refused, because the reason is written into the card", () => {
  const id = cardNaming("docs/file.txt")
  for (const args of [["move", id, "cancelled", "--reason", TARGETS.macOS], ["archive", id, "--approver", "user", "--reason", TARGETS.macOS]]) {
    const before = fs.readFileSync(locate(id).file)
    const r = cli(args)
    assert.equal(r.status, 2, r.out)
    assert.match(r.out, /the reason holds a home folder path/)
    assert.deepEqual(fs.readFileSync(locate(id).file), before)
  }
})

test("a finished card with a home path is refused, and can be reopened, fixed and archived", () => {
  const id = cardNaming(TARGETS.macOS, "complete")
  assertGated(id, ARCHIVE(id))
  assert.equal(cli(["move", id, "ai_review", "--reason", "fix the path"]).status, 0)
  const { file } = locate(id)
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(TARGETS.macOS, "docs/file.txt"))
  const r = cli(["move", id, "complete", "--reason", "probe"])
  assert.equal(r.status, 0, r.out)
})

test("a publish card, finished in place in tasks/, is gated on its body and its reason", () => {
  for (const [target, reason] of [[TARGETS.macOS, "probe"], ["docs/file.txt", TARGETS.Linux]]) {
    const id = cardNaming(target)
    const { file } = locate(id)
    fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, (line) => `${line}\nrelease-via: publish`))
    const before = fs.readFileSync(file)
    const r = cli(["move", id, "complete", "--reason", reason])
    assert.equal(r.status, 2, r.out)
    assert.match(r.out, /holds a home folder path/)
    assert.deepEqual(fs.readFileSync(file), before)
  }
})

test("a clean publish card finishes in place and stays in tasks/", () => {
  const id = cardNaming("docs/file.txt")
  const { file } = locate(id)
  fs.writeFileSync(file, fs.readFileSync(file, "utf8").replace(/^column: .*$/m, (line) => `${line}\nrelease-via: publish`))
  const r = cli(["move", id, "complete", "--reason", "probe"])
  assert.equal(r.status, 0, r.out)
  assert.equal(locate(id).zone, "tasks")
})

// Refused wherever it stands: a refusal is undone by rewriting a line, a miss is permanent once the card is archived.
const CAUGHT = {
  "an account called all": ["", "home", "all", "x"].join("/"),
  "a path glued to -I": `-I${TARGETS.Linux}`,
  "a path glued to -isystem": `-isystem${TARGETS.Linux}`,
  "a path on a mounted volume": ["", "Volumes", "disk", "Users", "alice", "x"].join("/"),
  "a file URL": `file://${TARGETS.Linux}`,
  "a file URL with a host": `file://server.local${TARGETS.macOS}`,
  "a relative path": ["src", "home", "components", "a.ts"].join("/"),
  "a web address": `https://example.com${["", "home", "settings", "x"].join("/")}`,
  "a Git Bash path": ["", "c", "Users", "alice", "x"].join("/"),
  "a Cygwin path": ["", "cygdrive", "c", "Users", "alice", "x"].join("/"),
  "a path under another absolute folder": ["", "export", "home", "alice", "x"].join("/"),
  "a volume name with a space": ["", "Volumes", "Macintosh HD", "Users", "alice", "x"].join("/"),
  "a curly quoted path": `\u201c${TARGETS.macOS}`,
  "a path after a plus": `+${TARGETS.macOS}`,
  "a path after an underscore": `_${TARGETS.macOS}`,
  "a path in a sed expression": `s#${TARGETS.macOS}`,
}
for (const [label, target] of Object.entries(CAUGHT)) {
  test(`${label} is caught`, () => {
    const id = cardNaming(target)
    assertGated(id, ["move", id, "cancelled", "--reason", "probe"])
  })
}

test("the remedy the refusal names passes: <name> in a link, at any depth", () => {
  const id = cardNaming(TARGETS.Linux)
  const refusal = cli(["move", id, "cancelled", "--reason", "probe"]).out
  assert.match(refusal, /write the account segment as <name>/)
  assert.doesNotMatch(refusal, /drop the|give its host/)
  for (const route of [["", "home", "<name>", "x"], ["", "api", "Users", "<name>", "posts"]]) {
    const link = cardNaming(`https://example.com${route.join("/")}`)
    const r = cli(["move", link, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, `${route.join("/")}: ${r.out}`)
  }
})

// The remedy for a relative path: start it at the folder, without the leading slash.
test("a relative path that starts at the home or Users folder, and a placeholder account, pass", () => {
  for (const target of ["home/components/a.ts", "Users/Models/User.php", ["C:", "Users", "%USERNAME%", "x"].join("\\")]) {
    const id = cardNaming(target)
    const r = cli(["move", id, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, `${target}: ${r.out}`)
  }
})

test("the All Users profile and a placeholder segment in a route pass", () => {
  for (const target of [["C:", "Users", "All Users", "x"].join("\\"), ["", "Users", "{id}", "posts"].join("/")]) {
    const id = cardNaming(target)
    const r = cli(["move", id, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, `${target}: ${r.out}`)
  }
})

test("a path glued to a compiler flag is caught, made-up and elided accounts pass", () => {
  const glued = cardNaming(`-I${TARGETS.macOS}`)
  assertGated(glued, ["move", glued, "cancelled", "--reason", "probe"])
  const dev = cardNaming(["", "home", "dev", "x"].join("/"))
  assertGated(dev, ["move", dev, "cancelled", "--reason", "probe"])
  for (const target of [["", "home", "Tester", "x"].join("/"), ["", "Users", "u", "x"].join("/"), ["", "Users", "...", "x"].join("/")]) {
    const id = cardNaming(target)
    const r = cli(["move", id, "cancelled", "--reason", "probe"])
    assert.equal(r.status, 0, `${target}: ${r.out}`)
  }
})
