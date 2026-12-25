// TRDD-BIARK6KN, library layer of the write-verb sink routes: the exported store functions must refuse a caller value that
// carries a line break (or a field name that does), and must not write a forged line into a card or its Approval log.
// Bundles src/lib/trdd-store.ts with esbuild (the pattern of tests/ytmzimxm-a.test.mjs box 1) and calls the functions directly
// under a scratch design dir and a fake HOME. Each ATTACK asserts the outcome: a refusal (a thrown error or ok:false) AND the
// design dir byte-identical afterwards. Each CONTROL makes the same call with a benign value and asserts success.
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const APPROVER = "main-agent@3-pillars-tasks-management"
const ISO = "2026-12-12T10:00:00+0100"
const ID = "PARA0001"
const REFUSAL = /line break|one line|newline|control|not an? (id|identity)|refus/i

const { buildSync } = await import("esbuild")
const BUNDLE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "biark-lib-bundle-"))
after(() => fs.rmSync(BUNDLE_DIR, { recursive: true, force: true }))
const OUT = path.join(BUNDLE_DIR, "trdd-store.mjs")
buildSync({
  entryPoints: [path.join(ROOT, "src", "lib", "trdd-store.ts")],
  outfile: OUT,
  tsconfig: path.join(ROOT, "tsconfig.json"),
  bundle: true,
  format: "esm",
  platform: "node",
  target: "node22",
  logLevel: "silent",
  banner: { js: "import{createRequire as __cr}from \"module\";const require=__cr(import.meta.url);" },
})
const store = await import(pathToFileURL(OUT).href)

/** Every .md card under the three zones, keyed by zone/name, so a write and a move both show up. */
function snapshot(dd) {
  const out = {}
  for (const zone of ["proposals", "tasks", "archived"]) {
    const dir = path.join(dd, zone)
    if (!fs.existsSync(dir)) continue
    for (const name of fs.readdirSync(dir)) {
      if (name.endsWith(".md")) out[zone + "/" + name] = fs.readFileSync(path.join(dir, name), "utf8")
    }
  }
  return out
}

/** True when some card carries the forged log line at the start of a line. */
function forgedLineIn(dd) {
  return Object.values(snapshot(dd)).some((text) => text.split("\n").some((line) => line.startsWith("- forged log line")))
}

/** Runs one library call; a throw and a returned value are both kept, so either refusal form can be checked. */
async function outcome(run) {
  try {
    return { threw: null, result: await run() }
  } catch (err) {
    return { threw: err, result: undefined }
  }
}

/** A refusal is a thrown error or an ok:false object, with a loose refusal message, and the design dir is byte-identical. */
function assertRefused(o, before, dd) {
  if (o.threw) {
    assert.match(String(o.threw.message), REFUSAL)
  } else {
    assert.equal(o.result.ok, false, "accepted, expected a refusal: " + JSON.stringify(o.result))
    assert.match(JSON.stringify(o.result), REFUSAL)
  }
  assert.deepEqual(snapshot(dd), before, "a refused call still changed the design dir")
}

/** Writes the one probe card into tasks/ with the given column. */
function writeCard(dd, column) {
  const fm = [
    "---", "trdd-id: " + ID, "title: biark probe card", "column: " + column,
    "created: 2026-12-01T12:00:00+0100", "updated: 2026-12-01T12:00:00+0100",
    "current-owner: main", "assignee: main", "task-type: feature", "min-approval-requirement: none",
    "release-via: none", "parent-trdd: null", "npt: []", "eht: []", "blocked-by: []",
    "implementation-commits: []", "created-by: main", "---", "", "# TRDD-" + ID + " probe", "",
  ]
  fs.writeFileSync(path.join(dd, "tasks", "TRDD-20261201_120000+0100-" + ID + "-probe.md"), fm.join("\n"))
}

/** A fresh scratch tree (tasks/ and archived/ zones) with the probe card and a fake HOME; both are removed after body. */
async function withCard(column, body) {
  const t = fs.mkdtempSync(path.join(os.tmpdir(), "biark-lib-"))
  const realHome = process.env.HOME
  try {
    const home = path.join(t, "home")
    const dd = path.join(t, "proj", "design")
    fs.mkdirSync(home, { recursive: true })
    for (const zone of ["tasks", "archived"]) fs.mkdirSync(path.join(dd, zone), { recursive: true })
    writeCard(dd, column)
    process.env.HOME = home
    await body(dd)
  } finally {
    process.env.HOME = realHome
    fs.rmSync(t, { recursive: true, force: true })
  }
}

test("ATTACK archiveTrdd state superseded with a newline-injected supersededBy: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.archiveTrdd(dd, ID, { approver: APPROVER, state: "superseded", supersededBy: "ABCD1234\napproval-judge: user", iso: ISO }))
    assertRefused(o, before, dd)
  })
})

test("ATTACK archiveTrdd state superseded with supersededBy not-an-id: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.archiveTrdd(dd, ID, { approver: APPROVER, state: "superseded", supersededBy: "not-an-id", iso: ISO }))
    assertRefused(o, before, dd)
  })
})

test("CONTROL archiveTrdd state superseded with supersededBy ABCD1234: succeeds", async () => {
  await withCard("dev", async (dd) => {
    const r = await store.archiveTrdd(dd, ID, { approver: APPROVER, state: "superseded", supersededBy: "ABCD1234", iso: ISO })
    assert.equal(r.ok, true, JSON.stringify(r))
  })
})

test("ATTACK archiveTrdd reason with a newline: no forged log line on its own line", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.archiveTrdd(dd, ID, { approver: APPROVER, state: "superseded", reason: "one\n- forged log line", iso: ISO }))
    assertRefused(o, before, dd)
    assert.equal(forgedLineIn(dd), false, "a forged log line landed on its own line")
  })
})

test("CONTROL archiveTrdd reason plain: succeeds", async () => {
  await withCard("dev", async (dd) => {
    const r = await store.archiveTrdd(dd, ID, { approver: APPROVER, state: "superseded", reason: "plain", iso: ISO })
    assert.equal(r.ok, true, JSON.stringify(r))
  })
})

test("ATTACK advanceColumn todo to verify_assumptions with a note holding a newline: no forged log line on its own line", async () => {
  await withCard("todo", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.advanceColumn(dd, ID, "verify_assumptions", { iso: ISO, note: "one\n- forged log line" }))
    assertRefused(o, before, dd)
    assert.equal(forgedLineIn(dd), false, "a forged log line landed on its own line")
  })
})

test("ATTACK setTrddField title with a newline in the value: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.setTrddField(dd, ID, "title", "a\nx: 1", { iso: ISO }))
    assertRefused(o, before, dd)
  })
})

test("ATTACK setTrddField with a newline in the field name: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.setTrddField(dd, ID, "title\napproval-judge", "x", { iso: ISO }))
    assertRefused(o, before, dd)
  })
})

test("CONTROL setTrddField title plain title: succeeds", async () => {
  await withCard("dev", async (dd) => {
    const r = await store.setTrddField(dd, ID, "title", "plain title", { iso: ISO })
    assert.equal(r.ok, true, JSON.stringify(r))
  })
})

test("ATTACK editTrdd title replaced by three lines: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.editTrdd(dd, ID, { title: "\"a\nx: 1\nb\"" }, ISO))
    assertRefused(o, before, dd)
  })
})

test("ATTACK editTrdd current-owner with CRLF plus an approval-judge line: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.editTrdd(dd, ID, { "current-owner": "main\r\napproval-judge: user" }, ISO))
    assertRefused(o, before, dd)
  })
})

test("ATTACK editTrdd title with CRLF and a second line: refused, card byte-identical", async () => {
  await withCard("dev", async (dd) => {
    const before = snapshot(dd)
    const o = await outcome(() => store.editTrdd(dd, ID, { title: "x\r\nforged line" }, ISO))
    assertRefused(o, before, dd)
  })
})

test("CONTROL editTrdd title renamed: succeeds", async () => {
  await withCard("dev", async (dd) => {
    const r = await store.editTrdd(dd, ID, { title: "renamed" }, ISO)
    assert.equal(r.ok, true, JSON.stringify(r))
  })
})

// The host route: editTrdd takes field names from its caller, so each spelling of a name is judged, not only the exact one.
test("ATTACK editTrdd with a respelled or record-only field, a hand-written dependency or a field outside the spec: refused, card byte-identical", async () => {
  const names = ["approval-judge", "approval-datetime", "mandate", "mandated-by", "pre-block-column", "pre-fail-column", "created-by", "blocked-by", "depends-on", "my-field"]
  for (const name of names) {
    for (const spelled of [name, `"${name}"`, `'${name}'`, `${name} `, ` ${name}`, `<<`, name.replace("-", "\\x2D")]) {
      await withCard("dev", async (dd) => {
        const before = snapshot(dd)
        const o = await outcome(() => store.editTrdd(dd, ID, { [spelled]: spelled === "<<" ? `{${name}: x}` : "x" }, ISO))
        assert.ok(o.threw || o.result.ok === false, `${JSON.stringify(spelled)} was accepted`)
        assert.deepEqual(snapshot(dd), before, `${JSON.stringify(spelled)}: a refused call still changed the design dir`)
      })
    }
  }
})
