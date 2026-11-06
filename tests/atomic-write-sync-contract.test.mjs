import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

function withWriter(check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atomic-write-sync-"))
  try {
    const out = path.join(dir, "edit.mjs")
    buildSync({
      entryPoints: [path.join(root, "src/lib/pillar/edit.ts")],
      outfile: out, tsconfig: path.join(root, "tsconfig.json"),
      bundle: true, format: "esm", platform: "node", target: "node22",
      external: ["better-sqlite3"], logLevel: "silent",
      banner: { js: "import{createRequire as __cr}from\"module\";const require=__cr(import.meta.url);" },
    })
    return import(pathToFileURL(out).href).then(({ atomicWriteSync }) => check(dir, atomicWriteSync)).finally(() => fs.rmSync(dir, { recursive: true, force: true }))
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}

// Replacement produces a regular file containing exactly the new content.
test("replaces content with a regular file", () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old content")
  atomicWriteSync(file, "new content\n")
  assert.ok(fs.lstatSync(file).isFile())
  assert.equal(fs.readFileSync(file, "utf8"), "new content\n")
}))

// Replacement preserves the existing POSIX permission bits.
test("preserves existing POSIX mode", { skip: process.platform === "win32" }, () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old")
  fs.chmodSync(file, 0o640)
  atomicWriteSync(file, "new")
  assert.equal(fs.statSync(file).mode & 0o7777, 0o640)
}))

// A missing parent causes an error without creating the destination.
test("rejects a missing destination parent", () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "missing", "document")
  assert.throws(() => atomicWriteSync(file, "new"), { code: "ENOENT" })
  assert.equal(fs.existsSync(file), false)
}))
