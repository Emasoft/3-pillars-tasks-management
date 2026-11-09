import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

function withWriter(check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atomic-write-async-"))
  try {
    const out = path.join(dir, "edit.mjs")
    buildSync({
      entryPoints: [path.join(root, "src/lib/pillar/edit.ts")],
      outfile: out, tsconfig: path.join(root, "tsconfig.json"),
      bundle: true, format: "esm", platform: "node", target: "node22",
      external: ["better-sqlite3"], logLevel: "silent",
      banner: { js: "import{createRequire as __cr}from\"module\";const require=__cr(import.meta.url);" },
    })
    return import(pathToFileURL(out).href).then(({ atomicWrite }) => check(dir, atomicWrite)).finally(() => fs.rmSync(dir, { recursive: true, force: true }))
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}

// Replacement produces a regular file containing exactly the new content.
test("replaces content with a regular file", async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old content")
  await atomicWrite(file, "new content\n")
  assert.ok(fs.lstatSync(file).isFile())
  assert.equal(fs.readFileSync(file, "utf8"), "new content\n")
}))

// Replacement preserves the existing POSIX permission bits.
test("preserves existing POSIX mode", { skip: process.platform === "win32" }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old")
  fs.chmodSync(file, 0o640)
  await atomicWrite(file, "new")
  assert.equal(fs.statSync(file).mode & 0o7777, 0o640)
}))

// A missing parent causes an error without creating the destination, and the
// temp this call opened in the MISSING directory dies with it (no residue elsewhere).
test("rejects a missing destination parent", async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "missing", "document")
  await assert.rejects(() => atomicWrite(file, "new"), { code: "ENOENT" })
  assert.equal(fs.existsSync(file), false)
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.includes(".tmp-")), [])
}))

// T1 — the random-temp discriminator, adapted: two writers race the SAME target.
// With the old `${target}.tmp.<pid>` name two same-pid writers were impossible but
// two processes CLOBBERED each other's temp via non-exclusive writes (silent
// truncation). Now both must SUCCEED — the loser's 'wx' open retries on EEXIST with
// a fresh random name — and the final content must be ONE writer's full payload,
// never a truncation or interleave. No `.tmp-` residue either way.
test("two concurrent writers both succeed without truncation", async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "start")
  const payloads = Array.from({ length: 8 }, (_, i) => `writer-${i}-${"x".repeat(200)}\n`)
  const results = await Promise.allSettled(payloads.map((p) => atomicWrite(file, p)))
  for (const r of results) assert.equal(r.status, "fulfilled")
  const final = fs.readFileSync(file, "utf8")
  assert.ok(payloads.includes(final), `final content is neither writer's full payload: ${final.slice(0, 40)}...`)
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.startsWith("document.tmp-")), [])
}))

// T2 — a directory-shaped target must fail with a platform-tolerant errno and leave no
// temp residue in the parent (the temp this call created sits in dirname(target)).
test("fails on a directory-shaped target without residue", { skip: process.platform === "win32" }, async () => withWriter(async (dir, atomicWrite) => {
  const sub = path.join(dir, "subdir")
  fs.mkdirSync(sub)
  await assert.rejects(() => atomicWrite(sub, "x"), (err) =>
    ["EISDIR", "ENOTDIR", "EPERM"].includes(err.code))
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.startsWith("subdir.tmp-")), [])
  assert.ok(fs.statSync(sub).isDirectory())
}))

// T3 — an absent target is CREATED (the old semantics this repair preserves).
test("creates a missing target", async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "fresh")
  await atomicWrite(file, "seed")
  assert.equal(fs.readFileSync(file, "utf8"), "seed")
}))

// T4 — a mid-write failure (here: unwritable target directory so the rename
// cannot proceed) leaves no temp residue behind the error.
test("leaves no temp residue after a mid-write failure", { skip: process.platform === "win32" }, async () => withWriter(async (dir, atomicWrite) => {
  const sub = path.join(dir, "locked")
  fs.mkdirSync(sub)
  const file = path.join(sub, "document")
  fs.writeFileSync(file, "before")
  fs.chmodSync(sub, 0o500) // read-only directory: the final rename() fails
  try {
    await assert.rejects(() => atomicWrite(file, "after"))
    assert.deepEqual(fs.readdirSync(sub).filter(n => n.startsWith("document.tmp-")), [])
    assert.equal(fs.readFileSync(file, "utf8"), "before")
  } finally {
    fs.chmodSync(sub, 0o700)
  }
}))
