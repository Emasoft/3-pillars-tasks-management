// TRDD-DZRRWNRH follow-up F4: rules/prrd-design-rules.md claims prrdgrep enforces the golden half of the PRRD authority
// table: `add golden`, and every edit, promote or demote touching a golden rule, is refused without --user. WHY a test:
// that sentence is a security claim an agent relies on to know it cannot change a USER rule by accident; an unproven
// claim of enforcement stops the reader from checking. Each case runs the BUILT CLI (bin/lib/prrdgrep.mjs, or
// $PRRDGREP_BIN for a mutation run) under a fake HOME, and every refusal must leave PRRD.md byte-identical.
import { test, beforeEach, afterEach } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const BIN = process.env.PRRDGREP_BIN || path.join(ROOT, "bin", "lib", "prrdgrep.mjs")
const GOLDEN_H = "## 🥇 GOLDEN — set by the USER (immutable to any agent)"
const SILVER_H = "## 🥈 SILVER — revisable without USER approval"
// TRDD-4ITW1FQL: a PRRD write refuses a document without prrd-version and updated:, so the fixture carries both.
const FIXTURE = `---\nprrd-version: 0.1\nupdated: 2026-11-04T10:00:00+0100\nproject: probe\n---\n\n# Project Requirements & Rules\n\n${GOLDEN_H}\n\n- **G1.1** — golden one\n\n---\n\n${SILVER_H}\n\n- **S2.1** — silver two\n`
const GUARD = /golden rules come from the USER/
const ADD_GUARD = /golden rules come from the USER — re-run with `--user`/
let T, DD

const PRRD = () => path.join(DD, "requirements", "PRRD.md")
const read = () => fs.readFileSync(PRRD(), "utf8")
// TRDD-4JWNJQEE increment D (D5): `add` ends every new rule line with a block {created:T, updated:T}. The helper checks the stamp (exactly
// one stamped line, both dates in the ISO shape, created equal to updated) and returns the file with the stamp cut, so the `add golden`
// case below still asserts every byte it asserted before.
const STAMPED = /^(- \*\*[GS]\d+\.\d+\*\*.*) \{created:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4}), updated:(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{4})\}$/gm
function unstamp(text) {
  let stamped = 0
  const plain = text.replace(STAMPED, (_, line, created, updated) => {
    stamped++
    assert.equal(created, updated, "created and updated of a new rule must be equal")
    return line
  })
  assert.equal(stamped, 1, `expected exactly one stamped rule line, found ${stamped}`)
  return plain
}
function unbump(text) {
  const v = /^prrd-version: ([^\r\n]*)/m.exec(text)
  const u = /^updated: ([^\r\n]*)/m.exec(text)
  assert.ok(v && v[1] !== "0.1", `prrd-version was not raised: ${v && v[1]}`)
  assert.ok(u && u[1] !== "2026-11-04T10:00:00+0100", "the file-level updated: was not stamped")
  return text.replace(/^prrd-version: [^\r\n]*/m, "prrd-version: 0.1").replace(/^updated: [^\r\n]*/m, "updated: 2026-11-04T10:00:00+0100")
}
function prrd(...args) {
  return spawnSync(NODE, [BIN, "--design-dir", DD, ...args], {
    encoding: "utf8", env: { ...process.env, HOME: T, NO_COLOR: "1", NODE_PATH: path.join(ROOT, "node_modules") },
  })
}

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "prrd-golden-guard-"))
  DD = path.join(T, "proj", "design")
  fs.mkdirSync(path.join(DD, "requirements"), { recursive: true })
  fs.writeFileSync(PRRD(), FIXTURE)
})
// WHY the guard: when beforeEach fails T is unset, and rmSync(undefined) would mask the real failure.
afterEach(() => { if (T) fs.rmSync(T, { recursive: true, force: true }); T = undefined })

// [label, argv without --user, the file expected after the --user run]
const CASES = [
  ["add golden", ["add", "golden", "golden three"], FIXTURE.replace("- **G1.1** — golden one\n", "- **G1.1** — golden one\n- **G3.1** — golden three\n")],
  ["edit S->G (promote a silver rule)", ["edit", "S2.1", "--expect", "- **S2.1**", "--replace", "- **G2.1**"], FIXTURE.replace("- **S2.1**", "- **G2.1**")],
  ["edit G->S (demote a golden rule)", ["edit", "G1.1", "--expect", "- **G1.1**", "--replace", "- **S1.1**"], FIXTURE.replace("- **G1.1**", "- **S1.1**")],
  ["edit of a golden rule text", ["edit", "G1.1", "--expect", "- **G1.1** — golden one", "--replace", "- **G1.2** — golden one, revised"], FIXTURE.replace("- **G1.1** — golden one", "- **G1.2** — golden one, revised")],
]

for (const [label, argv, after] of CASES) {
  test(`${label} without --user is refused by the golden guard (exit 2, file byte-identical)`, () => {
    const r = prrd(...argv)
    assert.equal(r.status, 2, r.stdout + r.stderr)
    assert.match(r.stderr, argv[0] === "add" ? ADD_GUARD : GUARD)
    assert.equal(read(), FIXTURE)
  })
  test(`${label} with --user is written`, () => {
    const r = prrd(...argv, "--user")
    assert.equal(r.status, 0, r.stdout + r.stderr)
    // Only `add` stamps a block; an edit writes exactly the bytes it was given.
    // TRDD-4ITW1FQL: a written PRRD also gets a raised prrd-version and a new file-level updated:; unbump checks both moved and puts
    // the fixture values back, so the rest of the file is compared byte for byte.
    assert.equal(unbump(argv[0] === "add" ? unstamp(read()) : read()), after)
  })
}
