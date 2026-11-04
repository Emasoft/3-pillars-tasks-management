// TRDD-7UVVT1Q8 round 2 (S3, S10): two contracts of src/lib/gray-matter-nocache.ts, imported from SOURCE (Node strips
// its types; it imports only packages) in a child process so the gray-matter instance the test inspects is the very one
// the wrapper calls — a bundled dist could inline its own copy and the cache seen here would be a different object.
// S3: gray-matter keeps a module-level, never-evicted cache of every file parsed WITHOUT options (the leak the wrapper
//     header measures); both parse functions must leave matter.cache empty. A control call with no options proves the
//     observation can see the cache fill, so the empty result is not vacuous.
// S10: a frontmatter whose top level is not a mapping (a bare scalar, a list) is refused by the typed parse exactly as
//     by the untyped one, with the path in the message — never passed through cast as a Record.
import { test } from "node:test"
import assert from "node:assert/strict"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const MOD = path.join(ROOT, "src", "lib", "gray-matter-nocache.ts")

/** Runs `body` as an ES module in a child Node from the repo root (so `gray-matter` resolves to node_modules); returns its JSON. */
function probe(body) {
  assert.ok(NODE, "no Node 22-26 found: this test must not be skipped")
  const r = spawnSync(NODE, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", body], { cwd: ROOT, encoding: "utf8" })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return JSON.parse(r.stdout)
}

test("S3: parseFrontmatter and parseFrontmatterUntyped leave gray-matter cache empty; a call without options fills it (control)", () => {
  const out = probe(`import matter from "gray-matter"; const m = await import(${JSON.stringify(MOD)})
const docs = ["---\\na: 1\\n---\\nbody one", "---\\nb: two\\n---\\nbody two", "\\uFEFF---\\nc: 3\\n---\\n"]
for (const d of docs) { m.parseFrontmatter(d, "/p/f.md"); m.parseFrontmatterUntyped(d, "/p/f.md") }
const afterWrapper = Object.keys(matter.cache).length
matter("---\\ncontrol: 1\\n---\\nbody")
console.log(JSON.stringify({ afterWrapper, afterControl: Object.keys(matter.cache).length }))`)
  assert.equal(out.afterWrapper, 0, "a wrapper parse populated matter.cache: the options object (the cache bypass) is gone")
  assert.equal(out.afterControl, 1, "the control call did not fill matter.cache: this test can no longer see the leak")
})

test("S10: the typed and the untyped parse both refuse a scalar or list top level, naming the path; a mapping and an empty block still parse", () => {
  const out = probe(`const m = await import(${JSON.stringify(MOD)}); const out = {}
for (const [k, raw] of [["scalar", "---\\nfoo\\n---\\nbody"], ["list", "---\\n- a\\n- b\\n---\\nbody"]]) {
  for (const f of ["parseFrontmatter", "parseFrontmatterUntyped"]) {
    try { m[f](raw, "/p/f\\u0007.md"); out[k + ":" + f] = "parsed" } catch (e) { out[k + ":" + f] = e.message } } }
out.mapping = m.parseFrontmatter("---\\na: 1\\n---\\nbody", "f").data
out.empty = m.parseFrontmatter("---\\n---\\nbody", "f").data
console.log(JSON.stringify(out))`)
  for (const k of ["scalar", "list"]) {
    for (const f of ["parseFrontmatter", "parseFrontmatterUntyped"]) assert.equal(out[`${k}:${f}`], "frontmatter is not a mapping — /p/f.md", `${f} on a ${k} top level`)
  }
  assert.deepEqual(out.mapping, { a: 1 })
  assert.deepEqual(out.empty, {})
})
