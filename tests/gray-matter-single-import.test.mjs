// TRDD-7UVVT1Q8: src/lib/gray-matter-nocache.ts is the ONE module that may load the gray-matter or the js-yaml package.
// Every other parse would bypass its options object (the cache bypass), its refusal of non-YAML frontmatter fences, and
// its FAILSAFE-only use of js-yaml (js-yaml 3 `load` runs !!js/function). This is a TRIPWIRE, not a proof: it fails on
// ANY quoted literal naming either package (single, double or backtick quotes, subpaths too) in a src file other than
// the wrapper, which catches every static import, dynamic import and require spelled with a literal, and also a mention
// in a string. It cannot see a name built at run time. A path import of the wrapper (../gray-matter-nocache) is fine.
// The allowed file must itself load both, or a rename passes vacuously.
import { test } from "node:test"
import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const SRC = path.join(ROOT, "src")
const ALLOWED = path.join(SRC, "lib", "gray-matter-nocache.ts")
// "gray-matter" | 'js-yaml' | `js-yaml/lib/x` — the quoted package name, any of the three quotes, subpaths too.
const PACKAGES = ["gray-matter", "js-yaml"]
const named = (pkg) => new RegExp(`["\x27\x60]${pkg}(?:/[^"\x27\x60]*)?["\x27\x60]`)

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name)
    return e.isDirectory() ? walk(p) : /\.(?:[cm]?[jt]s|tsx|jsx)$/.test(e.name) ? [p] : []
  })
}

test("only src/lib/gray-matter-nocache.ts names the gray-matter or js-yaml package", () => {
  const files = walk(SRC)
  assert.ok(files.includes(ALLOWED), `${ALLOWED} is missing`)
  for (const pkg of PACKAGES) {
    const offenders = files.filter((f) => f !== ALLOWED && named(pkg).test(fs.readFileSync(f, "utf8")))
    assert.deepEqual(offenders.map((f) => path.relative(ROOT, f)), [], pkg)
    assert.ok(named(pkg).test(fs.readFileSync(ALLOWED, "utf8")), `the wrapper no longer names ${pkg}: this test would pass vacuously`)
  }
})
