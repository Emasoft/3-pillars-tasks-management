// Test the local transport contract without submitting card text to a provider.
import { test } from "node:test"
import assert from "node:assert/strict"
import { fileURLToPath } from "node:url"
import { buildSync } from "esbuild"

const source = fileURLToPath(new URL("../src/lib/trdd-validation-classifier.ts", import.meta.url))
const { outputFiles } = buildSync({ entryPoints: [source], bundle: true, write: false, format: "esm", platform: "node", target: "node22" })
const { encodeTrddTierRequest, parseTrddTierScore, TRDD_TIER_CHECK_QUESTION } = await import(
  "data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64")
)
const SNAPSHOT = "fixture/decision-v1"
const BUDGET = 0.0002
function reply() {
  return {
    schema: 1,
    stopped: null,
    snapshots: [SNAPSHOT],
    warnings: [],
    degraded: [],
    cost: { usd: 0.0001, cost_estimated: false },
    decision: {
      invalid: [],
      rows: [{ id: "tier_violation", text: TRDD_TIER_CHECK_QUESTION, p: 0.91, threshold: 0.15 }],
    },
  }
}

test("tier request contains one complete UTF-8 evidence snapshot", () => {
  const card = "# Café plan\n\nUse the public fixture."
  const rules = ["Keep the source.", "Do not edit other records."]
  const wire = encodeTrddTierRequest(card, rules, 4096)
  assert.ok(wire)
  let request
  let context
  try {
    request = JSON.parse(wire)
    context = JSON.parse(request.context)
  } catch (error) {
    throw new Error("Cannot decode the tier request and its context", { cause: error })
  }
  assert.deepEqual(request.propositions, [{ id: "tier_violation", text: TRDD_TIER_CHECK_QUESTION }])
  assert.deepEqual(context, { RULES: rules, CARD: card })
  const bytes = Buffer.byteLength(wire, "utf8")
  assert.equal(encodeTrddTierRequest(card, rules, bytes), wire)
  assert.equal(encodeTrddTierRequest(card, rules, bytes - 1), null)
  assert.equal(encodeTrddTierRequest(card, [], bytes), null)
})

test("tier reply returns the raw probability, not the CLI threshold", () => {
  assert.equal(parseTrddTierScore(JSON.stringify(reply()), SNAPSHOT, BUDGET), 0.91)
})

test("tier reply refuses incomplete, substituted, oversized, and over-budget answers", () => {
  for (const [label, mutate] of [
    ["stopped", (r) => { r.stopped = "budget" }],
    ["fallback marker", (r) => { r.answered_by = {} }],
    ["wrong snapshot", (r) => { r.snapshots = ["fixture/another-model"] }],
    ["warning", (r) => { r.warnings = ["incomplete"] }],
    ["degraded reply", (r) => { r.degraded = ["tier_violation"] }],
    ["estimated cost", (r) => { r.cost.cost_estimated = true }],
    ["over budget", (r) => { r.cost.usd = BUDGET + 0.0001 }],
    ["invalid row", (r) => { r.decision.invalid = ["tier_violation"] }],
    ["extra row", (r) => { r.decision.rows.push(r.decision.rows[0]) }],
    ["changed question", (r) => { r.decision.rows[0].text = "Another question" }],
    ["bad probability", (r) => { r.decision.rows[0].p = 1.01 }],
  ]) {
    const r = reply()
    mutate(r)
    assert.equal(parseTrddTierScore(JSON.stringify(r), SNAPSHOT, BUDGET), null, label)
  }
  assert.equal(parseTrddTierScore("{", SNAPSHOT, BUDGET), null)
  assert.equal(parseTrddTierScore(JSON.stringify(reply()) + " ".repeat(64 * 1024), SNAPSHOT, BUDGET), null)
})
