// TRDD-RJS52J9V: golden rules come from the USER, so the golden refusals name that, and no longer say "USER-only", "the user at the keyboard"
// or "an agent files a proposal". WHY one test per refusal: each refusal is the sentence an agent acts on, so each test pins the full new
// sentence and the absence of the old words. The bundle test pins the whole shipped surface, so no copy of an old phrase can return in any bundle.
// Runs the BUILT CLIs (bin/lib/*.mjs) under a fake HOME and a mktemp corpus. No Node 22-26 => FAIL loudly.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const DIST = path.join(ROOT, "bin", "lib")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const GOLDEN_H = "## 🥇 GOLDEN — set by the USER (immutable to any agent)"
const SILVER_H = "## 🥈 SILVER — revisable without USER approval"
// TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the fixture carries both.
const PRRD_FIXTURE = `---\nprrd-version: 0.1\nupdated: 2026-11-04T10:00:00+0100\nproject: probe\n---\n\n# Project Requirements & Rules\n\n${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`
// The phrases the old golden wording used; none may appear in any refusal, help text or shipped bundle.
const OLD_WORDING = ["USER-only", "user at the keyboard", "files a proposal instead"]
const BANNED = /USER-only|user at the keyboard|files a proposal/
let T, DD

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "rjs52j9v-"))
  DD = path.join(T, "proj", "design")
  fs.mkdirSync(path.join(DD, "tasks"), { recursive: true })
  fs.mkdirSync(path.join(DD, "requirements"), { recursive: true })
  fs.writeFileSync(path.join(DD, "requirements", "PRRD.md"), PRRD_FIXTURE)
})
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// Runs one BUILT CLI bundle against the scratch corpus; stdout and stderr together, colour codes stripped.
// WHY the strip: the help banner prints ANSI styling even under NO_COLOR, so a styled word would not match.
function cli(bundle, args) {
  const r = spawnSync(NODE, [path.join(DIST, bundle), "--design-dir", DD, ...args], {
    encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1", NODE_PATH: path.join(ROOT, "node_modules") },
  })
  // eslint-disable-next-line no-control-regex -- strips the ANSI colour codes the CLI prints, on purpose
  const strip = (s) => s.replace(/\x1b\[[0-9;]*m/g, "")
  return { status: r.status, out: strip(`${r.stdout}${r.stderr}`) }
}
// Collapses every run of whitespace, so a message wrapped over two lines still matches.
const flat = (s) => s.replace(/\s+/g, " ")

// Edit of a golden rule without --user: the refusal says golden rules come from the USER and names the --user cases.
test("edit of a golden rule without --user says golden rules come from the USER", () => {
  const r = cli("prrdgrep.mjs", ["edit", "G1.1", "--expect", "- **G1.1** — golden one", "--replace", "- **G1.1** — golden one, revised"])
  assert.equal(r.status, 2, r.out)
  const text = flat(r.out)
  assert.match(text, /line \d+: rule G1\.1 is GOLDEN — golden rules come from the USER \(edit, promote, demote\)\. Re-run with --user if you are the USER, or if the USER asked you to make this change; otherwise ask the USER\./)
  assert.doesNotMatch(text, BANNED)
})

// Promote of a silver rule without --user: the refusal says golden rules come from the USER and names the --user cases.
test("promote of a silver rule without --user says golden rules come from the USER", () => {
  const r = cli("prrdgrep.mjs", ["promote", "2"])
  assert.equal(r.status, 2, r.out)
  const text = flat(r.out)
  assert.match(text, /promote touches a GOLDEN rule, and golden rules come from the USER — re-run with `--user` if you are the USER, or if the USER asked you to make this change; otherwise ask the USER\./)
  assert.doesNotMatch(text, BANNED)
})

// Demote of a golden rule without --user: the refusal says golden rules come from the USER and names the --user cases.
test("demote of a golden rule without --user says golden rules come from the USER", () => {
  const r = cli("prrdgrep.mjs", ["demote", "1"])
  assert.equal(r.status, 2, r.out)
  const text = flat(r.out)
  assert.match(text, /demote touches a GOLDEN rule, and golden rules come from the USER — re-run with `--user` if you are the USER, or if the USER asked you to make this change; otherwise ask the USER\./)
  assert.doesNotMatch(text, BANNED)
})

// The prrdgrep help: the add line and the promote/demote line both say golden rules come from the USER.
test("prrdgrep help says golden rules come from the USER on the add line and on the promote and demote line", () => {
  const text = flat(cli("prrdgrep.mjs", ["help"]).out)
  assert.match(text, /GOLDEN rules come from the USER: add golden needs --user \(you are the USER, or the USER asked for this rule\), and so does/)
  assert.match(text, /Golden rules come from the USER, so both need --user/)
  assert.match(text, /SILVER rules are the ones an agent derives on its own: the rules and safeguards a golden rule needs to work\./)
  assert.match(text, /In a project where the requirements-drafts mod converts saved drafts, the mod also adds, updates or removes golden rules from a draft of the USER\./)
  assert.doesNotMatch(text, BANNED)
})

// The shipped surface: no prrdgrep, specgrep or trddgrep bundle carries the old golden wording, so a copy cannot come back in any build.
test("no shipped prrdgrep, specgrep or trddgrep bundle carries the old golden wording", () => {
  for (const bundle of ["prrdgrep.mjs", "specgrep.mjs", "trddgrep.mjs"]) {
    const text = fs.readFileSync(path.join(DIST, bundle), "utf8")
    assert.deepEqual(OLD_WORDING.filter((p) => text.includes(p)), [], bundle)
  }
})