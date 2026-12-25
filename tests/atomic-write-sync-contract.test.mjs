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
// "test timed out after 10000ms" and their names appear in the TAP output, instead of an
// infrastructure timeout naming nothing. The bound does NOT make the process exit — the abandoned
// loop keeps the event loop alive, so an outer kill is still needed. It turns a silent hang into a
// named red, which is the whole claim; do not read it as a hang guard.
const TIMEOUT = 60_000

function withWriter(check) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "atomic-write-sync-"))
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
    return import(pathToFileURL(out).href).then(({ atomicWriteSync }) => check(dir, atomicWriteSync)).finally(() => fs.rmSync(dir, { recursive: true, force: true }))
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true })
    throw error
  }
}

// Replacement produces a regular file containing exactly the new content.
test("replaces content with a regular file", { timeout: TIMEOUT }, () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old content")
  atomicWriteSync(file, "new content\n")
  assert.ok(fs.lstatSync(file).isFile())
  assert.equal(fs.readFileSync(file, "utf8"), "new content\n")
}))

// Replacement preserves the existing POSIX permission bits.
test("preserves existing POSIX mode", { skip: process.platform === "win32", timeout: TIMEOUT }, (t) => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "document")
  // MODE ONLY, not inode fidelity: temp+rename replaces the target inode, so owner, ACLs and
  // extended attributes on the target are replaced by the temp us. Only the permission bits
  // are carried across, which is all this feature claims.
  //
  // 0o4755 / 0o2755 guard the setuid/setgid bits: writing through a descriptor CLEARS
  // S_ISUID/S_ISGID, so an fchmod applied BEFORE the write silently strips them (measured:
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
    atomicWriteSync(file, "new")
    assert.equal(fs.statSync(file).mode & 0o7777, mode, `mode 0${mode.toString(8)} was not preserved`)
  }
}))

// A missing parent causes an error without creating the destination.
test("rejects a missing destination parent", { timeout: TIMEOUT }, () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "missing", "document")
  assert.throws(() => atomicWriteSync(file, "new"), { code: "ENOENT" })
  assert.equal(fs.existsSync(file), false)
}))

// T1 — the pid-sentinel discriminator: a stale `${target}.tmp.<other-pid>` file that a
// colliding process left behind must SURVIVE this write (the old catch-path unlinkSync
// deleted exactly such a file), and the new write must leave no `.tmp-` residue of its own.
test("leaves a stale pid-shaped temp of another process alone", { timeout: TIMEOUT }, () => withWriter(async (dir) => {
  const { spawn } = await import("node:child_process")
  const file = path.join(dir, "document")
  fs.writeFileSync(file, "old")
  const bundlePath = path.join(dir, "edit.mjs")
  const childScript = path.join(dir, "child.mjs")
  fs.writeFileSync(childScript, [
    "const mod = await import(process.argv[2]);",
    "const chunks = [];",
    "process.stdin.on('data', c => chunks.push(c));",
    "process.stdin.on('end', () => {",
    "  mod.atomicWriteSync(process.argv[3], 'new content');",
    "  process.stdout.write(\"done\");",
    // exitCode, not process.exit(): an explicit exit does NOT flush a pending async
    // pipe write, so `done` could be truncated and the assertion below would flake.
    "  process.exitCode = 0;",
    "});",
  ].join("\n"))
  const child = spawn(process.execPath, [childScript, pathToFileURL(bundlePath).href, file], {
    stdio: ["pipe", "pipe", "pipe"],
  })
  try {
    // The sentinel imitates another live writer's in-flight temp, named the OLD way.
    const sentinel = `${file}.tmp.${child.pid}`
    fs.writeFileSync(sentinel, "SENTINEL")
    child.stdin.write("go")
    child.stdin.end()
    const [code, stdout, stderr] = await new Promise((resolve) => {
      let out = "", err = ""
      child.stdout.on("data", c => { out += c })
      child.stderr.on("data", c => { err += c })
      child.on("close", (c) => resolve([c, out, err]))
    })
    assert.equal(code, 0, `child exited ${code}: ${stderr}`)
    assert.match(stdout, /done/)
    assert.equal(fs.readFileSync(file, "utf8"), "new content")
    assert.equal(fs.readFileSync(sentinel, "utf8"), "SENTINEL")
    // Any temp residue OTHER THAN the sentinel this test planted: the pre-repair writer left `name.tmp.<pid>`,
    // so a filter matching only the new `name.tmp-<hex>` spelling cannot see the old bug — and the sentinel is
    // itself one of those names, so it must be excluded by identity rather than by spelling.
    assert.deepEqual(
      fs.readdirSync(dir).filter(n => n.includes(".tmp") && n !== path.basename(sentinel)),
      [],
    )
  } finally {
    if (child.exitCode === null && !child.killed) child.kill()
  }
}))

// T2 — a directory-shaped target must fail with a platform-tolerant errno and leave no
// temp residue in the parent (the temp this call created sits in dirname(target)).
test("fails on a directory-shaped target without residue", { skip: process.platform === "win32", timeout: TIMEOUT }, () => withWriter((dir, atomicWriteSync) => {
  const sub = path.join(dir, "subdir")
  fs.mkdirSync(sub)
  assert.throws(() => atomicWriteSync(sub, "x"), (err) =>
    ["EISDIR", "ENOTDIR", "EPERM"].includes(err.code))
  // Any temp spelling, not only `subdir.tmp-<hex>`: the old writer's residue was `subdir.tmp.<pid>`.
  assert.deepEqual(fs.readdirSync(dir).filter(n => n.includes(".tmp")), [])
  assert.ok(fs.statSync(sub).isDirectory())
}))

// T4 — the ACCEPTED created-target decision, pinned on the writer it was made FOR. The card records that a
// MISSING target is created at exactly 0o644, umask-BLIND (the pre-repair code got 0o666 & ~umask, i.e. 0o600
// under umask 0o077) and that the async twin mirrors it; pinning it only on the mirror leaves the original free
// to drift back. Not on Windows, which has no POSIX mode bits.
test("a created target is exactly 0o644 even under a restrictive umask", { skip: process.platform === "win32", timeout: TIMEOUT }, () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "created")
  // process.umask is PROCESS-WIDE, so this must not run concurrently with another test that creates a file and
  // asserts its mode (T1's child writer). node --test runs one file's tests serially by default — that is what
  // keeps this sound; do not add `concurrency` to this file without replacing the umask trick.
  const previous = process.umask(0o077)
  try {
    atomicWriteSync(file, "fresh")
  } finally {
    process.umask(previous)
  }
  assert.equal(fs.statSync(file).mode & 0o7777, 0o644)
}))

// T3 — an absent target is CREATED (the old semantics this repair preserves).
test("creates a missing target", { timeout: TIMEOUT }, () => withWriter((dir, atomicWriteSync) => {
  const file = path.join(dir, "fresh")
  atomicWriteSync(file, "seed")
  assert.equal(fs.readFileSync(file, "utf8"), "seed")
}))
