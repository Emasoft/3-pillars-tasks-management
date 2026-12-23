// `--limit N` caps the search rows (issue 60): --limit 1 prints one row, --limit 0 prints every row, and the default stays 25.
// `--version` answers with `--design-dir` on either side and in both spellings (issue 61), with the same line as the bare `--version`.
// Runs the BUILT bundle (bin/lib/trddgrep.mjs) under a fake HOME and a temp corpus. Nothing here skips.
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
let T

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: the built CLI cannot run, this test must not be skipped")
  assert.ok(fs.existsSync(DIST), `bin/lib/trddgrep.mjs is missing: run npm run build (looked at ${DIST})`)
  T = fs.mkdtempSync(path.join(os.tmpdir(), "search-limit-"))
  fs.mkdirSync(path.join(T, "home"))
})
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

/** A corpus folder with the lifecycle folders and no PRRD. */
function corpus(dir) {
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(dir, z), { recursive: true })
  return dir
}

function cli(args) {
  const env = {
    ...process.env, HOME: path.join(T, "home"), USERPROFILE: path.join(T, "home"), TMPDIR: T, TEMP: T, TMP: T,
    NO_COLOR: "1", XDG_CACHE_HOME: path.join(T, "home", ".cache"),
  }
  const r = spawnSync(NODE, [DIST, ...args], { cwd: T, env, encoding: "utf8" })
  return { status: r.status, stdout: r.stdout ?? "", stderr: r.stderr ?? "" }
}

/** The non-empty lines of a porcelain answer: one per hit. */
function rows(stdout) {
  return stdout.split("\n").filter((l) => l.length > 0).length
}

test("--version refuses a --design-dir with no value, or --version used as that value, exit 2, and prints no version line", () => {
  const dd = corpus(path.join(T, "proj", "design"))
  for (const args of [["--version", "--design-dir"], ["--design-dir", "--version"], ["--design-dir", "--version", dd], ["--version", "--design-dir="]]) {
    const r = cli(args)
    assert.equal(r.status, 2, `${args.join(" ")}: ${r.stdout}${r.stderr}`)
    assert.doesNotMatch(r.stdout, /^3-pillars-tasks-management /m, args.join(" "))
  }
})

test("the default search cap is 25: 26 matches print 25 rows and a note of the one dropped", () => {
  const dd = corpus(path.join(T, "proj", "design"))
  for (let n = 1; n <= 26; n++) {
    const made = cli(["--design-dir", dd, "new", "--title", `zyxdefaultcap card ${n}`, "--task-type", "bugfix", "--author", "user", "--body", "b"])
    assert.equal(made.status, 0, made.stdout + made.stderr)
  }
  const dflt = cli(["--design-dir", dd, "zyxdefaultcap", "--porcelain"])
  assert.equal(dflt.status, 0, dflt.stdout + dflt.stderr)
  assert.equal(rows(dflt.stdout), 25, dflt.stdout)
  assert.match(dflt.stderr, /… and 1 more/)
  const prose = cli(["--design-dir", dd, "zyxdefaultcap"])
  assert.equal(prose.status, 0, prose.stdout + prose.stderr)
  assert.match(prose.stdout, /26 match\(es\)/)
  assert.match(prose.stdout, /… and 1 more/)
})

test("search --limit 1 prints one row, --limit 0 prints all three matches, and the default prints all three too", () => {
  const dd = corpus(path.join(T, "proj", "design"))
  for (const n of [1, 2, 3]) {
    const made = cli(["--design-dir", dd, "new", "--title", `zyxlimitprobe card ${n}`, "--task-type", "bugfix", "--author", "user", "--body", "b"])
    assert.equal(made.status, 0, made.stdout + made.stderr)
  }
  const one = cli(["--design-dir", dd, "zyxlimitprobe", "--porcelain", "--limit", "1"])
  assert.equal(one.status, 0, one.stdout + one.stderr)
  assert.equal(rows(one.stdout), 1, one.stdout)
  const all = cli(["--design-dir", dd, "zyxlimitprobe", "--porcelain", "--limit", "0"])
  assert.equal(all.status, 0, all.stdout + all.stderr)
  assert.equal(rows(all.stdout), 3, all.stdout)
  const dflt = cli(["--design-dir", dd, "zyxlimitprobe", "--porcelain"])
  assert.equal(dflt.status, 0, dflt.stdout + dflt.stderr)
  assert.equal(rows(dflt.stdout), 3, dflt.stdout)
  const prose = cli(["--design-dir", dd, "zyxlimitprobe", "--limit", "1"])
  assert.equal(prose.status, 0, prose.stdout + prose.stderr)
  assert.match(prose.stdout, /3 match\(es\)/)
  assert.match(prose.stdout, /… and 2 more/)
})

test("--version with --design-dir on either side, in both spellings, prints the same line as bare --version and exits 0", () => {
  const dd = corpus(path.join(T, "proj", "design"))
  const bare = cli(["--version"])
  assert.equal(bare.status, 0, bare.stdout + bare.stderr)
  assert.match(bare.stdout, /^3-pillars-tasks-management /)
  for (const args of [["--design-dir", dd, "--version"], ["--version", "--design-dir", dd], [`--design-dir=${dd}`, "--version"], ["--version", `--design-dir=${dd}`]]) {
    const r = cli(args)
    assert.equal(r.status, 0, `${args.join(" ")}: ${r.stdout}${r.stderr}`)
    assert.equal(r.stdout, bare.stdout, args.join(" "))
  }
})
