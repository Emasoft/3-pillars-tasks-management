import assert from "node:assert/strict"
import { test } from "node:test"
import { fileURLToPath } from "node:url"
import { build } from "esbuild"

const source = fileURLToPath(new URL("../src/lib/trdd-validation.ts", import.meta.url))
const { outputFiles } = await build({
  entryPoints: [source],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  write: false,
})
assert.equal(outputFiles.length, 1)
const bundled = Buffer.from(outputFiles[0].contents).toString("base64")
const { assessRequirementTiers, routeRequirementReview } = await import(`data:text/javascript;base64,${bundled}`)

const thresholds = { golden: { cutoff: 0.8, margin: 0.1 }, silver: { cutoff: 0.7, margin: 0.1 } }
const observe = (tier, score) => score === null
  ? { tier, kind: "unavailable", reason: "withheld-evidence" }
  : score === "empty"
    ? { tier, kind: "not-applicable", reason: "empty-tier" }
    : { tier, kind: "scored", score }
const assess = (golden, silver) => assessRequirementTiers([observe("golden", golden), observe("silver", silver)], thresholds)
const verified = (manager, chiefOfStaff) => ({ kind: "verified", manager, chiefOfStaff })
const unknown = { kind: "unknown" }
const absent = { kind: "absent" }
const appointed = verified("appointed", "appointed")
const goldenOnly = assess(0.9, 0.1)
const silverOnly = assess(0.1, 0.9)
const both = assess(0.9, 0.9)
const withheldGolden = assess(null, 0.9)

// A flag selects a reviewer; it cannot grant approval or prove a role absent.
test("judge routing requires the right verified appointment", () => {
  const cases = [
    ["Golden only", goldenOnly, appointed, "manager-judge"],
    ["both tiers", both, appointed, "manager-judge"],
    ["Golden with COS alone", goldenOnly, verified("absent", "appointed"), "unresolved"],
    ["Golden with unappointed manager", goldenOnly, verified("registered", "appointed"), "unresolved"],
    ["Silver only", silverOnly, appointed, "chief-of-staff-judge"],
    ["Silver with empty Golden tier", assess("empty", 0.9), appointed, "chief-of-staff-judge"],
    ["Silver with COS absent", silverOnly, verified("appointed", "absent"), "manager-judge"],
    ["Silver with COS unknown", silverOnly, verified("appointed", "unknown"), "unresolved"],
    ["Silver with COS registered but not appointed", silverOnly, verified("appointed", "registered"), "unresolved"],
    ["Silver fallback lacks appointment", silverOnly, verified("registered", "absent"), "unresolved"],
    ["unknown roster", goldenOnly, unknown, "unresolved"],
  ]
  for (const [label, assessment, roster, expected] of cases) {
    assert.equal(routeRequirementReview(assessment, roster), expected, label)
  }
})

test("confirmed absence permits correction but does not clear a flag", () => {
  assert.equal(routeRequirementReview(assess(0.1, 0.1), unknown), "no-review")
  assert.equal(routeRequirementReview(assess("empty", "empty"), unknown), "no-review")
  assert.equal(routeRequirementReview(assess(null, 0.1), absent), "unresolved")
  assert.equal(routeRequirementReview(goldenOnly, absent), "standalone")
  assert.equal(routeRequirementReview(silverOnly, verified("absent", "absent")), "standalone")
  assert.equal(withheldGolden.golden.outcome, "indeterminate")
  assert.equal(withheldGolden.silver.outcome, "flagged")
  assert.equal(withheldGolden.exitCode, 1)
  assert.equal(routeRequirementReview(withheldGolden, appointed), "unresolved")
  assert.equal(routeRequirementReview(withheldGolden, verified("absent", "absent")), "standalone")
})
