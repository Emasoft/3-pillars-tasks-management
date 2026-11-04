// TRDD-7UVVT1Q8: src/lib/gray-matter-nocache.ts is the ONE module that may load the gray-matter package. Every other
// parse would bypass both its options object (the cache bypass) and its refusal of non-YAML frontmatter fences. Scans the
// SOURCE TEXT of every file under src/ for an import, a dynamic import or a require of the package; a path import of
// the wrapper (../gray-matter-nocache) is fine. The allowed file must itself import it, or a rename passes vacuously.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const SRC = path.join(ROOT, "src")
const ALLOWED = path.join(SRC, "lib", "gray-matter-nocache.ts")
// from "gray-matter" | import "gray-matter" | import("gray-matter") | require("gray-matter"), either quote, subpaths too.
const LOADS = /(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["\x27]gray-matter(?:\/[^"\x27]*)?["\x27]/

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : /\.(?:[cm]?[jt]s|tsx|jsx)$/.test(e.name) ? [p] : []
  })
}

test("only src/lib/gray-matter-nocache.ts loads the gray-matter package", () => {
  const files = walk(SRC)
  assert.ok(files.includes(ALLOWED), `${ALLOWED} is missing`)
  const offenders = files.filter((f) => f !== ALLOWED && LOADS.test(fs.readFileSync(f, "utf8")))
  assert.deepEqual(offenders.map((f) => path.relative(ROOT, f)), [])
  assert.ok(LOADS.test(fs.readFileSync(ALLOWED, "utf8")), "the wrapper no longer loads gray-matter: this test would pass vacuously")
})
