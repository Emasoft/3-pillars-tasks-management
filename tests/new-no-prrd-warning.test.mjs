// `new` warns about a missing project-id only when a PRRD exists to carry one: a repo with no PRRD file gets no nag.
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
  T = fs.mkdtempSync(path.join(os.tmpdir(), "new-no-prrd-warning-"))
  fs.mkdirSync(path.join(T, "home"))
})
afterEach(() => {
  if (T) fs.rmSync(T, { recursive: true, force: true })
  T = undefined
})

/** A corpus folder with the lifecycle folders; prrd is the PRRD text, or null for no PRRD file. */
function corpus(dir, prrd) {
  for (const z of ["proposals", "tasks", "archived"]) fs.mkdirSync(path.join(dir, z), { recursive: true })
  if (prrd !== null) {
    fs.mkdirSync(path.join(dir, "requirements"), { recursive: true })
    fs.writeFileSync(path.join(dir, "requirements", "PRRD.md"), prrd)
  }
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

const NEW = ["new", "--title", "probe prrd warning", "--task-type", "bugfix", "--author", "user", "--body", "b"]

test("new with no PRRD file does not warn about a missing project-id", () => {
  const dd = corpus(path.join(T, "proj", "design"), null)
  const r = cli(["--design-dir", dd, ...NEW])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.doesNotMatch(r.stderr, /no project-id/)
})

test("new with a PRRD that has no project-id still warns about the missing project-id", () => {
  const dd = corpus(path.join(T, "proj", "design"), "---\ntitle: probe\n---\n\n# PRRD probe\n")
  const r = cli(["--design-dir", dd, ...NEW])
  assert.equal(r.status, 0, r.stdout + r.stderr)
  assert.match(r.stderr, /no project-id/)
})
