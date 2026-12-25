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
/** A repository that pins `named` and has `locked` in its lock file. */
function pins(dir, named, locked = named) {
  const at = path.join(dir, ".github", "claude-code")
  fs.mkdirSync(at, { recursive: true })
  fs.writeFileSync(path.join(at, "package.json"), JSON.stringify({ dependencies: { "@anthropic-ai/claude-code": named } }))
  fs.writeFileSync(path.join(at, "package-lock.json"), JSON.stringify({ packages: { "node_modules/@anthropic-ai/claude-code": { version: locked } } }))
  return dir
}

test("this repository pins one exact version, with a checksum for each of its packages", () => {
  assert.match(pinnedVersion(ROOT), /^\d+\.\d+\.\d+$/)
  const { packages } = JSON.parse(fs.readFileSync(path.join(ROOT, ".github", "claude-code", "package-lock.json"), "utf8"))
  const locked = Object.entries(packages).filter(([name]) => name !== "")
  assert.ok(locked.length > 1)
  for (const [name, { integrity, resolved }] of locked) {
    assert.match(integrity ?? "", /^sha512-/, name)
    assert.match(resolved, /^https:\/\/registry\.npmjs\.org\//, name)
  }
})

test("both workflows install that one, and no Claude Code of their own", () => {
  for (const name of ["ci.yml", "release.yml"]) {
    const text = fs.readFileSync(path.join(ROOT, ".github", "workflows", name), "utf8")
    assert.match(text, /^ +run: node scripts\/pinned-claude\.mjs >> "\$GITHUB_PATH"$/m, name)
    assert.doesNotMatch(text, /@anthropic-ai\/claude-code/, name)
  }
})

test("a tag, a range, and a lock file that holds another version are refused", (t) => {
  assert.equal(pinnedVersion(pins(folder(t), "1.2.3")), "1.2.3")
  assert.throws(() => pinnedVersion(pins(folder(t), "latest")), /names no exact version of Claude Code, but latest/)
  assert.throws(() => pinnedVersion(pins(folder(t), "^1.2.3")), /names no exact version/)
  assert.throws(() => pinnedVersion(pins(folder(t), "1.2.4", "1.2.3")), /holds Claude Code 1\.2\.3, and package\.json 1\.2\.4/)
})

test("a version that was fetched before is used without npm, a package that does not run here is passed over", { skip: process.platform === "win32" }, (t) => {
  const cache = folder(t)
  const put = (system, text) => {
    const file = path.join(cache, "1.2.3", "node_modules", "@anthropic-ai", `claude-code-${system}`, "claude")
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, text, { mode: 0o755 })
    return file
  }
  put("a-system", "#!/bin/sh\nexit 1\n")
  const program = put("this-system", "#!/bin/sh\necho '1.2.3 (Claude Code)'\n")
  assert.equal(claudeOf(pins(folder(t), "1.2.3"), cache), program)
  assert.equal(versionOf(path.join(cache, "nothing")), null)
})
