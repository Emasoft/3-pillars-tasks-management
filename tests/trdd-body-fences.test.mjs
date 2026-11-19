// TRDD-CF4H6SBY: a fenced code block closes only on a line of the SAME marker character, at least as long as its
// opener (CommonMark). src/lib/trdd-body.ts bodyStateClaimLines and acceptanceBoxes used to toggle on any ``` or ~~~
// line, so a ``` line inside a ~~~~ block flipped the state: a box inside the code was counted and a Status line after
// the block was missed. Both functions are imported from SOURCE in a child process (the module imports nothing; Node
// strips its types), the same way tests/frontmatter-parse-contract.test.mjs does it.
import { test } from "node:test"
import assert from "node:assert/strict"
import path from "node:path"
import { spawnSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..")
const picked = spawnSync("bash", ["-c", `. "${ROOT}/scripts/find-node.sh"; pick_node`], { encoding: "utf8" })
const NODE = picked.stdout.trim()
const MOD = pathToFileURL(path.join(ROOT, "src", "lib", "trdd-body.ts")).href
const FRONT = ["---", "trdd-id: X", "---"]

/** Calls one exported function of the source module on `lines` in a child Node and returns its JSON result. */
function call(fn, lines) {
  assert.ok(NODE, "no Node 22-26 found: this test must not be skipped")
  const body = `const m = await import(${JSON.stringify(MOD)}); process.stdout.write(JSON.stringify(m.${fn}(${JSON.stringify(lines)})))`
  const r = spawnSync(NODE, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", body], { cwd: ROOT, encoding: "utf8" })
  assert.equal(r.status, 0, r.stdout + r.stderr)
  return JSON.parse(r.stdout)
}

test("bodyStateClaimLines: a Status line inside a ~~~~ block holding a ``` line is not a claim; the one after the block is", () => {
  const lines = [...FRONT, "~~~~", "```", "**Status:** inside", "~~~~", "**Status:** outside"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 7, claim: "outside" }])
})

test("bodyStateClaimLines: a Status line inside a normal ``` block is not a claim; the one after the block is", () => {
  const lines = [...FRONT, "```", "**Status:** inside", "```", "**Status:** after"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 6, claim: "after" }])
})

test("bodyStateClaimLines: a shorter same-character fence inside a ~~~~ block does not close it", () => {
  const lines = [...FRONT, "~~~~", "~~~", "**Status:** inside", "~~~~", "**Status:** outside"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 7, claim: "outside" }])
})

test("bodyStateClaimLines: a longer same-character closer closes a ~~~~ block, so the Status line after it is a claim", () => {
  const lines = [...FRONT, "~~~~", "**Status:** inside", "~~~~~", "**Status:** outside"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 6, claim: "outside" }])
})

test("bodyStateClaimLines: a closer with trailing text does not close a ``` block", () => {
  const lines = [...FRONT, "```", "**Status:** inside", "```js", "**Status:** still inside", "```", "**Status:** outside"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 8, claim: "outside" }])
})

test("bodyStateClaimLines: a four-backtick block holding ``` lines is closed only by a fence of four or more", () => {
  const lines = [...FRONT, "````", "```", "**Status:** inside", "````", "**Status:** outside"]
  assert.deepEqual(call("bodyStateClaimLines", lines), [{ index: 7, claim: "outside" }])
})

test("acceptanceBoxes: a box inside a ~~~~ block holding a ``` line is not counted; the one after the block is", () => {
  const lines = [...FRONT, "~~~~", "```", "- [ ] inside", "~~~~", "- [ ] outside"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [7])
})

test("acceptanceBoxes: a box inside a normal ``` block is not counted; the one after the block is", () => {
  const lines = [...FRONT, "```", "- [ ] inside", "```", "- [x] after"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [6])
})

test("acceptanceBoxes: a shorter same-character fence inside a ~~~~ block does not close it", () => {
  const lines = [...FRONT, "~~~~", "~~~", "- [ ] inside", "~~~~", "- [ ] outside"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [7])
})

test("acceptanceBoxes: a longer same-character closer closes a ~~~~ block, so the box after it is counted", () => {
  const lines = [...FRONT, "~~~~", "- [ ] inside", "~~~~~", "- [ ] outside"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [6])
})

test("acceptanceBoxes: a closer with trailing text does not close a ``` block", () => {
  const lines = [...FRONT, "```", "- [ ] inside", "```js", "- [ ] still inside", "```", "- [ ] outside"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [8])
})

test("acceptanceBoxes: a four-backtick block holding ``` lines is closed only by a fence of four or more", () => {
  const lines = [...FRONT, "````", "```", "- [ ] inside", "````", "- [ ] outside"]
  assert.deepEqual(call("acceptanceBoxes", lines).map((b) => b.index), [7])
})
