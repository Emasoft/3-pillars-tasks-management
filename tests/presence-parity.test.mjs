// Presence-parity test: runs this plugin presence check (presenceGate in scripts/install-rules.mjs) against every case
// dir under tests/fixtures/presence-parity and compares its verdict with the case expected.txt, byte for byte (verdict plus one LF).
// Also checks MANIFEST.sha256: every listed file hashes to its digest, sorted by path in C byte order, and every file under the root is listed.
// WHY three runs per case: configDir() reads CLAUDE_CONFIG_DIR. Run A sets it to the staged dir; run B sets it empty, so
// configDir() falls back to <home>/.claude, which holds the same staged files. Run C leaves it unset, which falls back the same way. All three runs must give the expected verdict.
// The PRESENT and ABSENT cases prove the config-dir routing (run A by a mutation that ignored CLAUDE_CONFIG_DIR; runs B and C by construction).
// The CANNOT TELL cases pin the refusals (a missing or malformed list or settings file, or an enabled value other than true or false); a missing list also gives CANNOT TELL, so they cannot tell the config-dir paths apart.
// WHY copies, not symlinks: the check must read the bytes the case holds.
import { test } from "node:test"
import assert from "node:assert/strict"
import crypto from "node:crypto"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { configDir, presenceGate, readInstalledPlugins } from "../scripts/install-rules.mjs"

const FIXTURE = path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "presence-parity")
const MANIFEST = "MANIFEST.sha256"
// The verdict word per state the check returns. CANNOT TELL is the agreed spelling (with a space).
const WORD = { present: "PRESENT", absent: "ABSENT", cannotTell: "CANNOT TELL" }

// Copies the case installed_plugins.json into <cfg>/plugins and its settings.json into <cfg>; a missing source stays missing.
function stage(caseDir, cfg) {
  fs.mkdirSync(path.join(cfg, "plugins"), { recursive: true })
  const list = path.join(caseDir, "installed_plugins.json")
  if (fs.existsSync(list)) fs.cpSync(list, path.join(cfg, "plugins", "installed_plugins.json"))
  const settings = path.join(caseDir, "settings.json")
  if (fs.existsSync(settings)) fs.cpSync(settings, path.join(cfg, "settings.json"))
}

// The verdict word for the config dir that configDir(env, home) selects.
function verdictFor(env, home) {
  const cfg = configDir(env, home)
  return WORD[presenceGate(cfg, readInstalledPlugins(cfg)).state]
}

// Every file under dir as a path relative to dir, with "/" separators.
function listFiles(dir, prefix = "") {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const rel = prefix + d.name
    return d.isDirectory() ? listFiles(path.join(dir, d.name), rel + "/") : [rel]
  })
}

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex")

const caseIds = fs.readdirSync(FIXTURE, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()

// One test per case: the verdict under all three config-dir selections must equal the case expected.txt exactly.
for (const id of caseIds) {
  test(id, () => {
    const caseDir = path.join(FIXTURE, id)
    const expected = fs.readFileSync(path.join(caseDir, "expected.txt"), "utf8")
    const made = []
    try {
      const cfgA = fs.mkdtempSync(path.join(os.tmpdir(), "3p-parity-a-"))
      made.push(cfgA)
      stage(caseDir, cfgA)
      // WHY an empty home: with an empty home, a configDir that ignored CLAUDE_CONFIG_DIR would read a missing list and fail every PRESENT and ABSENT case.
      const emptyHome = fs.mkdtempSync(path.join(os.tmpdir(), "3p-parity-e-"))
      made.push(emptyHome)
      assert.equal(verdictFor({ CLAUDE_CONFIG_DIR: cfgA }, emptyHome) + "\n", expected, "CLAUDE_CONFIG_DIR set to the staged dir")
      const home = fs.mkdtempSync(path.join(os.tmpdir(), "3p-parity-h-"))
      made.push(home)
      stage(caseDir, path.join(home, ".claude"))
      assert.equal(verdictFor({ CLAUDE_CONFIG_DIR: "" }, home) + "\n", expected, "CLAUDE_CONFIG_DIR empty, so <home>/.claude is read")
      assert.equal(verdictFor({}, home) + "\n", expected, "CLAUDE_CONFIG_DIR unset, so <home>/.claude is read")
    } finally {
      for (const dir of made) fs.rmSync(dir, { recursive: true, force: true })
    }
  })
}

// MANIFEST.sha256 lines read "<sha256>  <path>", sorted by path in C byte order, and name exactly the files under the fixture root.
test("MANIFEST.sha256 covers every file under the fixture root, sorted by path in C byte order, with each file sha256", () => {
  const text = fs.readFileSync(path.join(FIXTURE, MANIFEST), "utf8")
  assert.ok(text.endsWith("\n"), "manifest ends with a newline")
  const entries = text.slice(0, -1).split("\n").map((line) => {
    const m = /^([0-9a-f]{64})  (.+)$/.exec(line)
    assert.ok(m, "malformed manifest line: " + line)
    return { digest: m[1], rel: m[2] }
  })
  const rels = entries.map((e) => e.rel)
  // WHY: JS sort compares UTF-16 code units, which equals C byte order only for ASCII names.
  assert.ok(rels.every((r) => Buffer.byteLength(r) === r.length), "every path is ASCII, so the JS sort below equals C byte order")
  assert.deepEqual(rels, [...rels].sort(), "manifest is sorted by path")
  for (const { digest, rel } of entries) assert.equal(sha256(path.join(FIXTURE, rel)), digest, "digest of " + rel)
  const onDisk = listFiles(FIXTURE).filter((rel) => rel !== MANIFEST).sort()
  assert.deepEqual(rels, onDisk, "manifest lists every file under the root")
})
