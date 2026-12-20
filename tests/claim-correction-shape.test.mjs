// TRDD-GJDICB30 gap 2: the one-line correction of a false state claim on a finished card. Library layer (archivedCorrectionVerdict), bundled with
// esbuild like tests/biark-header-guard.test.mjs. Probes what the replacement may look like and whether a claim-shaped line inside a fence counts.
import { test, after } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const { buildSync } = await import("esbuild")
const BUNDLE_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "claim-shape-bundle-"))
after(() => fs.rmSync(BUNDLE_DIR, { recursive: true, force: true }))
const out = path.join(BUNDLE_DIR, "trdd-candidate.mjs")
buildSync({
  entryPoints: [path.join(ROOT, "src/lib/pillar/trdd-candidate.ts")], outfile: out, tsconfig: path.join(ROOT, "tsconfig.json"),
  bundle: true, format: "esm", platform: "node", target: "node22", logLevel: "silent",
  banner: { js: "import{createRequire as __cr}from \"module\";const require=__cr(import.meta.url);" },
})
const { archivedCorrectionVerdict } = await import(pathToFileURL(out).href)

const verdict = (prevLines, lineNo, replacement, column = "complete") => {
  const next = prevLines.slice()
  next[lineNo - 1] = replacement
  return archivedCorrectionVerdict(prevLines, next, [lineNo], column)
}
const doc = ["# t", "", "Status: In progress", "", "text"]

test("control: a bare agreeing claim and a removal are permitted corrections", () => {
  assert.equal(verdict(doc, 3, "Status: complete").ok, true)
  assert.equal(verdict(doc, 3, "").ok, true)
  // A CRLF card keeps a trailing carriage return on every line; a true correction of it must still pass (issue 62 review, finding 6).
  assert.equal(verdict(doc.map((l) => `${l}\r`), 3, "Status: complete\r").ok, true)
})

test("a corrected claim followed by free prose is refused (gap 2a)", () => {
  const v = verdict(doc, 3, "Status: complete — and then any prose the author likes to add here")
  assert.equal(v.ok, false, "free prose after the corrected claim was accepted")
})

test("a claim-shaped line inside a code fence is not rewritten (gap 2b)", () => {
  const fenced = ["# t", "", "```", "Status: In progress", "```", "text"]
  const v = verdict(fenced, 4, "Status: complete")
  assert.equal(v.ok, false, "a line inside a fenced example was treated as a claim and rewritten")
})
