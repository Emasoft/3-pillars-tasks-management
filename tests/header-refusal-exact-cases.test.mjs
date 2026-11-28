import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = process.env.TRDDGREP_DIST ?? path.join(ROOT, "bin", "lib", "trddgrep.mjs")
// TRDD-P3A58658: the node that runs this test, not a fixed Homebrew path. The old
// /opt/homebrew/opt/node@22/bin/node exists only on the dev machine, so all four
// cases failed with spawnSync ENOENT on every CI runner (v0.2.2 CI, Test shard 2).
const NODE = process.execPath
const CARD = "TRDD-20261104_120000+0100-REPRO001-repro-card.md"
const malformed = ["---", "trdd-id: REPRO001", "title: a: b", "column: blocked", "created: 2026-11-04T12:00:00+0100", "updated: 2026-11-04T12:00:00+0100", "current-owner: user", "created-by: user", "task-type: bugfix", "blocked-by: [OPENKID1]", "---", "", "# repro card", ""].join("\n")
const noHeader = "# repro card\n\nNo frontmatter.\n"

function check(text, args) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "header-refusal-exact-"))
  try {
    const design = path.join(temp, "proj", "design")
    const tasks = path.join(design, "tasks")
    fs.mkdirSync(tasks, { recursive: true })
    const card = path.join(tasks, CARD)
    fs.writeFileSync(card, text)
    const before = fs.readFileSync(card)
    const result = spawnSync(NODE, [DIST, "--design-dir", design, "--no-index", ...args], {
      cwd: ROOT, encoding: "utf8", env: { ...process.env, HOME: temp, NO_COLOR: "1", NODE_PATH: path.join(ROOT, "node_modules") },
    })
    // A failed parse must never be treated as an empty, writable header.
    assert.equal(result.status, 2, `${result.error ?? ""}\n${result.stdout}\n${result.stderr}`)
    assert.deepEqual(fs.readFileSync(card), before, "card bytes must remain unchanged")
  } finally {
    fs.rmSync(temp, { recursive: true, force: true })
  }
}

test("move refuses a card without frontmatter", () => check(noHeader, ["move", "REPRO001", "todo"]))
test("set title refuses a card without frontmatter", () => check(noHeader, ["set", "REPRO001", "title", "renamed card"]))
test("move refuses the malformed YAML title a: b", () => check(malformed, ["move", "REPRO001", "todo"]))
test("set title refuses the malformed YAML title a: b", () => check(malformed, ["set", "REPRO001", "title", "renamed card"]))