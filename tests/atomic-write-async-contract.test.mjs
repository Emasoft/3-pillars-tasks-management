import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { pathToFileURL, fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")

// WHY every test carries it: node --test has no default timeout. A regression that turns the
// EEXIST-only retry into an unconditional one spins, and without a bound it hangs with NO named
// culprit. MEASURED against that mutant: the two tests that hit the spin report
// "test timed out after <the bound>ms" and their names appear in the TAP output, instead of an
// infrastructure timeout naming nothing. The bound does NOT make the process exit — the abandoned
// loop keeps the event loop alive, so an outer kill is still needed. It turns a silent hang into a
// named red, which is the whole claim; do not read it as a hang guard.
// 60 s and not 10: on a loaded machine a test that does almost no work took 31 s (2026-12-25). The bound only names a loop without end.
const TIMEOUT = 60_000

function withWriter(check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atomic-write-async-"))
  // A folder under /tmp takes group wheel, and chmod drops setgid for a group the user is not in (TRDD-MGRMNDCX).
  if (process.getgid) fs.chownSync(dir, -1, process.getgid())
  try {
    const out = path.join(dir, "edit.mjs")
    buildSync({
      entryPoints: [path.join(root, "src/lib/pillar/edit.ts")],
      outfile: out, tsconfig: path.join(root, "tsconfig.json"),
      bundle: true, format: "esm", platform: "node", target: "node22",
      logLevel: "silent",
      banner: { js: "import{createRequire as __cr}from\"module\";const require=__cr(import.meta.url);" },
    })
    return import(pathToFileURL(out).href).then((writer) => check(dir, writer.atomicWrite, writer)).finally(() => fs.rmSync(dir, { recursive: true, force: true }))
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}
test("TRDD-Z5EVXV2O: reports an edit write independently of requested lines", { timeout: TIMEOUT }, async () => withWriter(async (dir, _atomicWrite, { replaceAtLines, insertLines }) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old\n")
  fs.utimesSync(file, 1600000000, 1600000000)
  const mtime = fs.statSync(file).mtimeMs
  // cea3860 (TRDD-BBWS28YG): an identity edit is REFUSED, so there is no successful no-write edit left to
  // report; what stays true is that the refusal leaves the file byte-identical, mtime included.
  await assert.rejects(replaceAtLines(file, [{ line: 1, expect: "old", replace: "old", wholeLine: true }]), /would change nothing/)
  assert.equal(fs.readFileSync(file, "utf8"), "old\n")
  assert.equal(fs.statSync(file).mtimeMs, mtime)
  const changed = await replaceAtLines(file, [{ line: 1, expect: "old", replace: "new", wholeLine: true }])
  assert.equal(changed.didWrite, true)
  assert.equal(fs.readFileSync(file, "utf8"), "new\n")
  const inserted = await insertLines(file, () => ({ index: 1, lines: ["tail"] }))
  assert.equal(inserted.didWrite, true)
  assert.equal(fs.readFileSync(file, "utf8"), "new\ntail\n")
}))

// Replacement produces a regular file containing exactly the new content.
test("replaces content with a regular file", { timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old content")
  await atomicWrite(file, "new content\n")
  assert.ok(fs.lstatSync(file).isFile())
  assert.equal(fs.readFileSync(file, "utf8"), "new content\n")
}))

// Replacement preserves the existing POSIX permission bits.
test("preserves existing POSIX mode", { skip: process.platform === "win32", timeout: TIMEOUT }, async (t) => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  // MODE ONLY, not inode fidelity: temp+rename replaces the target inode, so owner, ACLs and
  // extended attributes on the target are replaced by the temp us. Only the permission bits
  // are carried across, which is all this feature claims.
  //
  // 0o4755 / 0o2755 guard the setuid/setgid bits: writing through a descriptor CLEARS
  // S_ISUID/S_ISGID, so a chmod applied BEFORE the write silently strips them (measured:
  // 0o4755 -> 0o755). The final mode must therefore be applied AFTER the write, and this
  // loop is what makes that ordering non-negotiable. 0o444 is the case that motivated the
  // whole block: a write-protected governance document came back 0o644.
  //
  // The unlink is not decoration. Without it each iteration inherits the PREVIOUS mode, so a
  // 0o444 entry makes the next setup write fail EACCES — a confusing failure blamed on the writer.
  const cases = [0o640, 0o4755, 0o2755, 0o444]

  // Filesystem CAPABILITY probe, not a performance one: a volume can accept chmod(0o4755) and
  // still report 0o755 (nosuid mounts, exFAT, some FUSE). Without this, such a volume reds the
  // test and the first reaction is to delete the case — reinstating the blind spot this test
  // exists to close. Probe by setting and reading back, and name the volume in the skip note.
  const probe = path.join(dir, ".mode-probe")
  fs.writeFileSync(probe, "x")
  fs.chmodSync(probe, 0o4755)
  const honoursBits = (fs.statSync(probe).mode & 0o7777) === 0o4755
  fs.rmSync(probe, { force: true })
  if (!honoursBits) {
    t.skip("this filesystem drops S_ISUID/S_ISGID (probe: chmod 0o4755 read back as 0o755), so the setuid/setgid cases cannot be tested here")
  }

  for (const mode of cases) {
    fs.rmSync(file, { force: true })
    fs.writeFileSync(file, "old")
    fs.chmodSync(file, mode)
    await atomicWrite(file, "new")
    assert.equal(fs.statSync(file).mode & 0o7777, mode, `mode 0${mode.toString(8)} was not preserved`)
  }
}))

// A missing parent causes an error without creating the destination, and the
// temp this call opened in the MISSING directory dies with it (no residue elsewhere).
test("rejects a missing destination parent", { timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "missing", "document")
  await assert.rejects(() => atomicWrite(file, "new"), { code: "ENOENT" })
  assert.equal(fs.existsSync(file), false)
  // The failing open is aimed at `dir/missing/document.tmp-<hex>`, so it never reaches `dir`:
  // scanning `dir` alone is vacuous. Assert the thing that CAN be violated — the writer must not
  // create the absent parent — and keep the residue scan for the pre-repair `name.tmp.<pid>` spelling.
  assert.equal(fs.existsSync(path.join(dir, "missing")), false, "the writer created a missing parent directory")
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.includes(".tmp")), [])
}))

// T1 — the random-temp discriminator, adapted: two writers race the SAME target.
// With the old `${target}.tmp.<pid>` name two same-pid writers were impossible but
// two processes CLOBBERED each other's temp via non-exclusive writes (silent
// truncation). Now both must SUCCEED — the loser's 'wx' open retries on EEXIST with
// a fresh random name — and the final content must be ONE writer's full payload,
// never a truncation or interleave. No `.tmp-` residue either way.
test("two concurrent writers both succeed without truncation", { timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "start")
  const payloads = Array.from({ length: 8 }, (_, i) => `writer-${i}-${"x".repeat(200)}\n`)
  const results = await Promise.allSettled(payloads.map((p) => atomicWrite(file, p)))
  for (const r of results) assert.equal(r.status, "fulfilled")
  const final = fs.readFileSync(file, "utf8")
  assert.ok(payloads.includes(final), `final content is neither writer's full payload: ${final.slice(0, 40)}...`)
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.includes(".tmp")), [])
}))

// TRDD-16CBMUZU — the mode rule, checked directly.
//
// WHY a unit test and not another end-to-end case: a directory-shaped target fails EISDIR from rename
// whether or not the rule exists, so a suite over atomicWrite alone passes against a writer that still
// copies a directory's mode onto its temp. The rule is exported precisely so it can be checked here.
test("TRDD-16CBMUZU: the copied mode comes only from a regular file", { timeout: TIMEOUT }, async () => withWriter(async (dir, _atomicWrite, edit) => {
  assert.equal(typeof edit.resolveExistingMode, "function", "edit.ts must export resolveExistingMode")
  // A regular file keeps its exact mode, including the set-uid/set-gid bits the writers deliberately
  // preserve (TRDD-UJHD36GF: 0o4755 -> 0o755 is what a naive chmod-then-write would produce).
  assert.equal(edit.resolveExistingMode({ isFile: () => true, mode: 0o100755 }), 0o755)
  assert.equal(edit.resolveExistingMode({ isFile: () => true, mode: 0o104755 }), 0o4755)
  assert.equal(edit.resolveExistingMode({ isFile: () => true, mode: 0o100444 }), 0o444)
  // Anything that is not a regular file contributes the accepted created-target fallback, never its own
  // mode: a directory's 0o711 means nothing for the file that would replace it.
  assert.equal(edit.resolveExistingMode({ isFile: () => false, mode: 0o040711 }), 0o644)
  assert.equal(edit.resolveExistingMode({ isFile: () => false, mode: 0o010600 }), 0o644)
  // And against real objects, not only stand-ins.
  const regular = path.join(dir, "regular")
  fs.writeFileSync(regular, "x")
  fs.chmodSync(regular, 0o640)
  assert.equal(edit.resolveExistingMode(fs.statSync(regular)), 0o640)
  const sub = path.join(dir, "subdir")
  fs.mkdirSync(sub)
  fs.chmodSync(sub, 0o711)
  assert.equal(edit.resolveExistingMode(fs.statSync(sub)), 0o644, "a directory's mode must not be copied")
}))

// T2 — a directory-shaped target must fail with a platform-tolerant errno and leave no
// temp residue in the parent (the temp this call created sits in dirname(target)).
test("fails on a directory-shaped target without residue", { skip: process.platform === "win32", timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const sub = path.join(dir, "subdir")
  fs.mkdirSync(sub)
  await assert.rejects(() => atomicWrite(sub, "x"), (err) =>
    ["EISDIR", "ENOTDIR", "EPERM"].includes(err.code))
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.includes(".tmp")), [])
  assert.ok(fs.statSync(sub).isDirectory())
}))

// T3 — an absent target is CREATED (the old semantics this repair preserves).
test("creates a missing target", { timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "fresh")
  await atomicWrite(file, "seed")
  assert.equal(fs.readFileSync(file, "utf8"), "seed")
}))

// T4 — a write into an unwritable directory FAILS LOUDLY and leaves the target
// byte-identical, with no temp residue.
//
// The mode below is the whole point, and it is NOT the rename that fails: measured
// EACCES on open("document.tmp-<hex>"), so the temp is never created, `created` stays
// false and the cleanup branch is never entered. A test that says "the rename fails"
// would be asserting a path it does not reach. What this DOES prove — and the reason
// it is kept rather than dropped — is that a mid-flight failure propagates instead of
// being swallowed, and that the target is untouched. Residue on the cleanup path is
// covered by `fails on a directory-shaped target without residue`, where the temp
// really exists.
test("rejects an unwritable directory and leaves the target byte-identical", { skip: process.platform === "win32", timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const sub = path.join(dir, "locked")
  fs.mkdirSync(sub)
  const file = path.join(sub, "document")
  fs.writeFileSync(file, "before")
  fs.chmodSync(sub, 0o500) // read-only directory: open() of the temp fails EACCES
  try {
    await assert.rejects(() => atomicWrite(file, "after"))
    assert.deepEqual(fs.readdirSync(sub).filter(n => n.includes(".tmp")), [])
    assert.equal(fs.readFileSync(file, "utf8"), "before")
  } finally {
    fs.chmodSync(sub, 0o700)
  }
}))

// T5 — the PREDICTABLE-TEMP discriminator. The pre-repair writer's temp was `<target>.tmp.<pid>` and it
// opened it with a plain writeFile, which TRUNCATES. A foreign file sitting at that predictable name was
// therefore silently overwritten and renamed onto the target. A random name cannot collide with it, so the
// squatter must survive with its content intact. This is the one property the old code cannot satisfy, which
// is why it is asserted directly instead of inferred from "the write succeeded".
test("a file at the legacy predictable temp name is neither truncated nor consumed", { timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "original")
  const squatter = `${file}.tmp.${process.pid}`
  fs.writeFileSync(squatter, "squatter-owned-by-someone-else")
  await atomicWrite(file, "rewritten")
  assert.equal(fs.readFileSync(file, "utf8"), "rewritten")
  assert.equal(fs.readFileSync(squatter, "utf8"), "squatter-owned-by-someone-else",
    "the write consumed a file at the legacy predictable temp name")
}))

// T6 — the ACCEPTED created-target decision, pinned so it stays a decision rather than an accident: a
// MISSING target is created at exactly 0o644, umask-BLIND (the pre-repair code got 0o666 & ~umask, i.e.
// 0o600 under umask 0o077). Does not run on Windows, which has no POSIX mode bits.
test("a created target is exactly 0o644 even under a restrictive umask", { skip: process.platform === "win32", timeout: TIMEOUT }, async () => withWriter(async (dir, atomicWrite) => {
  const file = path.join(dir, "created")
  // process.umask is PROCESS-WIDE. No other test in this file asserts a CREATED file's mode today (T2 and T4
  // assert content and residue only; "preserves existing POSIX mode" sets its mode explicitly), so this is safe
  // only because node --test runs one file's tests serially by default. Add `concurrency` here, or a test that
  // relies on the default creation mode, and this mutation starts poisoning that test in file order.
  const previous = process.umask(0o077)
  try {
    await atomicWrite(file, "fresh")
  } finally {
    process.umask(previous)
  }
  assert.equal(fs.statSync(file).mode & 0o7777, 0o644)
}))
