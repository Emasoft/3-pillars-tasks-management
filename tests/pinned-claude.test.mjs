// TRDD-HNBZOTR4: the mod tests also run with the Claude Code that GitHub installs. Here: which version that is, and how its program is found.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { claudeOf, pinnedVersion, versionOf } from "../scripts/pinned-claude.mjs"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

function folder(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "3p-pinned-"))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  return dir
}
const workflows = (dir, ci, release) => {
  fs.mkdirSync(path.join(dir, ".github", "workflows"), { recursive: true })
  for (const [name, text] of [["ci.yml", ci], ["release.yml", release]]) fs.writeFileSync(path.join(dir, ".github", "workflows", name), text)
  return dir
}
const install = (version) => `      - run: npm install -g @anthropic-ai/claude-code@${version}\n`

test("both workflows of this repository install one exact version", () => {
  assert.match(pinnedVersion(ROOT), /^\d+\.\d+\.\d+$/)
})

test("different versions, a tag instead of a version, and a comment alone are refused", (t) => {
  assert.equal(pinnedVersion(workflows(folder(t), install("1.2.3"), install("1.2.3"))), "1.2.3")
  assert.throws(() => pinnedVersion(workflows(folder(t), install("1.2.3"), install("1.2.4"))), /different versions.*1\.2\.3, 1\.2\.4/)
  assert.throws(() => pinnedVersion(workflows(folder(t), install("1.2.3"), install("latest"))), /release\.yml installs no exact version/)
  assert.throws(() => pinnedVersion(workflows(folder(t), `# ${install("1.2.3")}`, install("1.2.3"))), /ci\.yml installs no exact version/)
})

test("a version that was fetched before is used without npm, and a command that does not run has no version", { skip: process.platform === "win32" }, (t) => {
  const cache = folder(t)
  const dir = path.join(cache, "1.2.3", "node_modules", "@anthropic-ai", "claude-code-any-system")
  fs.mkdirSync(dir, { recursive: true })
  const program = path.join(dir, "claude")
  fs.writeFileSync(program, "#!/bin/sh\necho '1.2.3 (Claude Code)'\n", { mode: 0o755 })
  assert.equal(claudeOf("1.2.3", cache), program)
  assert.equal(versionOf(path.join(cache, "nothing")), null)
})
