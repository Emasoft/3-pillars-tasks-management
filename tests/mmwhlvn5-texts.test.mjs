// TRDD-MMWHLVN5: user-facing texts of this plugin named ai-maestro (a server, pm2, yarn build, the MANAGER role,
// ai-maestro issue numbers), which a standalone user of this plugin does not have. WHY one test per message family:
// each reworded text is a claim the reader acts on, so each test asserts the old words are gone and the new words
// present. The bundle test pins the whole shipped surface, so no copy of a banned phrase can return in any bundle.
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
const CARD_ID = "AAAA1111"
const CARD_NAME = "TRDD-20261023_130000+0200-AAAA1111-probe.md"
// The phrases the bundle test forbids, exactly as the brief lists them.
const BANNED_IN_BUNDLES = ["pm2", "ai-maestro#", "ai-maestro-janitor#", "yarn build", "server sweeps", "not even the MANAGER"]
let T, DD

beforeEach(() => {
  assert.ok(NODE, "no Node 22-26 found: better-sqlite3 cannot load, this test must not be skipped")
  T = fs.mkdtempSync(path.join(os.tmpdir(), "mmwhlvn5-"))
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
// A minimal valid card; `extra` adds one frontmatter line.
function card(id, extra) {
  return [
    "---", `trdd-id: ${id}`, "title: probe", "column: backburner",
    "created: 2026-10-23T13:00:00+0200", "updated: 2026-10-23T13:00:00+0200",
    "current-owner: main", "assignee: main", "task-type: feature",
    "min-approval-requirement: none", "parent-trdd: null", "npt: []", "eht: []",
    "blocked-by: []", "implementation-commits: []", "created-by: main",
    ...(extra ? [extra] : []), "---", "", "# probe", "",
  ].join("\n")
}
// Collapses every run of whitespace, so a message wrapped over two lines still matches.
const flat = (s) => s.replace(/\s+/g, " ")

// index-verify help, HAZARD paragraph: the reader is told to stop every other process that has the index open, and no server is named.
test("index-verify help tells the reader to stop every other process that has the index open", () => {
  const text = flat(cli("trddgrep.mjs", ["help"]).out)
  assert.match(text, /Stop every other process that has this index open, then run the command again\./)
  assert.doesNotMatch(text, /pm2|yarn build|ai-maestro/i)
})

// index-verify --all help: the line names what it checks and no server sweep schedule.
test("index-verify --all help names no server sweep", () => {
  const text = flat(cli("trddgrep.mjs", ["help"]).out)
  assert.match(text, /--all the index files of this corpus/)
  assert.doesNotMatch(text, /server sweeps|6-hourly/)
})

// The two index takeover errors. No scratch corpus can reach them without a foreign index file, so this reads the
// built bundle as text: the new advice is pinned by its exact wording and the old advice is absent.
test("the index takeover errors tell the reader to stop every other process with the index open, and name no server", () => {
  const src = flat(fs.readFileSync(path.join(DIST, "trddgrep.mjs"), "utf8"))
  assert.match(src, /\(another process replaced or re-created it\)\. Stop every other process that has this index open, then run the command again\./)
  assert.match(src, /Stop every other process that has this index open, then run the command again with --repair --take-over-foreign to delete and rebuild it, or it can corrupt the rebuilt index/)
  assert.doesNotMatch(src, /stop a stale ai-maestro server|yarn build && pm2/)
})

// set refusal of an identity field: the refusal names the accepted forms and cites no issue.
test("set refuses a non-identity owner with the accepted forms and no issue citation", () => {
  fs.writeFileSync(path.join(DD, "tasks", CARD_NAME), card(CARD_ID))
  const r = cli("trddgrep.mjs", ["set", CARD_ID, "created-by", "not an identity"])
  assert.equal(r.status, 2, r.out)
  const text = flat(r.out)
  assert.match(text, /refusing to set created-by — "not an identity" is not an identity — use /)
  assert.doesNotMatch(text, /ai-maestro|#168/)
})

// LEGACY-REFUSED-FOLDER: the warning names the proposals column as the home of a refused card, and cites no owner ruling or issue.
test("lint warns about a card left in design/refused, names the proposals column, and cites no owner ruling", () => {
  fs.writeFileSync(path.join(DD, "tasks", "TRDD-20261023_130000+0200-BBBB2222-baseline.md"), card("BBBB2222"))
  fs.mkdirSync(path.join(DD, "refused"), { recursive: true })
  fs.writeFileSync(path.join(DD, "refused", CARD_NAME), card(CARD_ID))
  const text = flat(cli("trddgrep.mjs", ["lint"]).out)
  assert.match(text, /1 card\(s\) still sit in the legacy design\/refused\/ folder — there is no refused folder; a refused card is a column in proposals\/\. Move them\./)
  assert.doesNotMatch(text, /owner ruled|ai-maestro|#309/)
})

// SCOPE-CONTRADICTS-PATH: the finding states the path rule and cites no issue.
test("lint: a scope field contradicting the card path states the path rule and cites no issue", () => {
  fs.writeFileSync(path.join(DD, "tasks", CARD_NAME), card(CARD_ID, "scope: user"))
  const text = flat(cli("trddgrep.mjs", ["lint"]).out)
  assert.match(text, /The PATH is authoritative, so either the card moved/)
  // The lint output cuts a long message on screen, so the full sentence is pinned in the built bundle text.
  assert.match(fs.readFileSync(path.join(DIST, "trddgrep.mjs"), "utf8"), /The PATH is authoritative, so either the card moved and the field went stale, or the field was hand-written wrong\./)
  assert.doesNotMatch(text, /ai-maestro|#163/)
})

// The golden add refusal: a golden rule comes from the USER; --user covers the USER and an agent the USER asked; a derived rule is silver.
test("add golden without --user says golden comes from the USER and a derived rule is silver", () => {
  const r = cli("prrdgrep.mjs", ["add", "golden", "golden three"])
  assert.equal(r.status, 2, r.out)
  const text = flat(r.out)
  // TRDD-L75NW63W: the command names the launcher that is running, so the tool name is a path, not the bare name.
  const self = path.join(DIST, "prrdgrep.mjs")
  assert.ok(text.includes(`golden rules come from the USER — re-run with \`--user\` if you are the USER, or if the USER asked you to add this rule; a rule you derive on your own is silver: \`${self} add silver "<rule text>"\`.`), text)
  assert.doesNotMatch(text, /MANAGER|files a proposal|asks the USER instead/)
})

// The shipped surface: no bundle carries a banned phrase, so a copy of one cannot come back in any build.
test("no shipped bundle carries a banned phrase", () => {
  for (const bundle of ["trddgrep.mjs", "prrdgrep.mjs", "specgrep.mjs", "card-graph.mjs"]) {
    const text = fs.readFileSync(path.join(DIST, bundle), "utf8")
    assert.deepEqual(BANNED_IN_BUNDLES.filter((p) => text.includes(p)), [], bundle)
  }
})
