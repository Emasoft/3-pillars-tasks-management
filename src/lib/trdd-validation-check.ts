import { createHash } from "node:crypto"
import { encodeTrddTierRequest, parseTrddTierScore, TRDD_TIER_CHECK_QUESTION } from "./trdd-validation-classifier"
import { readTrddValidationInputs, sameValidationInputs, type ValidationInputs } from "./trdd-validation-inputs"
import { assessRequirementTiers, type RequirementTierAssessment, type Tier, type TierObservation, type TierThresholds } from "./trdd-validation"

// Trusted in-process adapter. It owns transport, authorization, deadlines,
// output bounds and aggregate spend; parsing a reply cannot undo disclosure.
export interface TierScorer {
  readonly policyId: string
  readonly expectedSnapshot: string
  readonly maxRequestBytes: number
  readonly maxCostUsdPerTier: number
  allowsEvidence(tier: Tier, card: string, rules: readonly string[]): boolean
  runTier(request: string): Promise<string | null>
}

type InputError = Extract<ValidationInputs, { kind: "unavailable" }>["reason"] | "stale-inputs"
export interface ValidationBasis {
  readonly cardPath: string
  readonly cardDigest: string
  readonly prrdDigest: string | null
  readonly policyDigest: string
}
export interface RequirementValidationResult extends RequirementTierAssessment {
  readonly id: string | null
  readonly inputError: InputError | null
  // Evidence identity for internal freshness checks, not a grant of authority.
  readonly basis: ValidationBasis | null
}
const tiers = ["golden", "silver"] as const
const unavailable = (tier: Tier, reason: Extract<TierObservation, { kind: "unavailable" }>["reason"]): TierObservation =>
  ({ tier, kind: "unavailable", reason })

async function observeTier(tier: Tier, card: string, rules: readonly string[], scorer: TierScorer | undefined): Promise<TierObservation> {
  if (!rules.length) return { tier, kind: "not-applicable", reason: "empty-tier" }
  if (!scorer) return unavailable(tier, "unavailable-classifier")
  // Withhold the tier if sending complete evidence is not authorized.
  try {
    if (scorer.allowsEvidence(tier, card, rules) !== true) return unavailable(tier, "withheld-evidence")
  } catch {
    return unavailable(tier, "withheld-evidence")
  }
  const request = encodeTrddTierRequest(card, rules, scorer.maxRequestBytes)
  if (request === null) return unavailable(tier, "oversize-evidence")
  let reply: string | null
  try {
    reply = await scorer.runTier(request)
  } catch {
    return unavailable(tier, "unavailable-classifier")
  }
  if (reply === null) return unavailable(tier, "unavailable-classifier")
  const score = typeof reply === "string" ? parseTrddTierScore(reply, scorer.expectedSnapshot, scorer.maxCostUsdPerTier) : null
  return score === null ? unavailable(tier, "invalid-classifier-response") : { tier, kind: "scored", score }
}

export async function validateTrddRequirements(
  designDir: string,
  selector: string,
  options?: { thresholds: TierThresholds; scorer?: TierScorer },
): Promise<RequirementValidationResult> {
  const thresholds: TierThresholds = {
    golden: options?.thresholds.golden ? { ...options.thresholds.golden } : null,
    silver: options?.thresholds.silver ? { ...options.thresholds.silver } : null,
  }
  const fail = (id: string | null, inputError: InputError): RequirementValidationResult => {
    const reason = inputError === "malformed-prrd" || inputError === "oversize-evidence" ? inputError : "withheld-evidence"
    return { ...assessRequirementTiers(tiers.map((tier) => unavailable(tier, reason)), thresholds), id, inputError, basis: null }
  }
  const inputs = readTrddValidationInputs(designDir, selector)
  if (inputs.kind !== "ready") return fail(inputs.id, inputs.reason)

  const adapter = options?.scorer
  const scorer: TierScorer | undefined = adapter && {
    policyId: adapter.policyId,
    expectedSnapshot: adapter.expectedSnapshot,
    maxRequestBytes: adapter.maxRequestBytes,
    maxCostUsdPerTier: adapter.maxCostUsdPerTier,
    allowsEvidence: adapter.allowsEvidence.bind(adapter),
    runTier: adapter.runTier.bind(adapter),
  }
  const usable = scorer && scorer.policyId.trim() && scorer.expectedSnapshot.trim() &&
    Number.isSafeInteger(scorer.maxRequestBytes) && scorer.maxRequestBytes > 0 &&
    Number.isFinite(scorer.maxCostUsdPerTier) && scorer.maxCostUsdPerTier >= 0 ? scorer : undefined
  const policyDigest = createHash("sha256").update(JSON.stringify([
    1, TRDD_TIER_CHECK_QUESTION,
    ...tiers.map((tier) => { const t = thresholds[tier]; return t ? [t.cutoff, t.margin] : null }),
    usable ? [usable.policyId, usable.expectedSnapshot, usable.maxRequestBytes, usable.maxCostUsdPerTier] : null,
  ])).digest("hex")
  const observations: TierObservation[] = []
  for (const tier of tiers) {
    observations.push(inputs.prrd === null
      ? { tier, kind: "not-applicable", reason: "missing-prrd" }
      : await observeTier(tier, inputs.card.text, Object.freeze([...inputs.prrd.tiers[tier]]), usable))
  }
  // A concurrent edit can make even a correct score inapplicable. Recheck
  // after inference; an action must also independently verify its own basis.
  const current = readTrddValidationInputs(designDir, selector)
  if (current.kind !== "ready" || !sameValidationInputs(inputs, current)) return fail(inputs.card.id, "stale-inputs")
  return {
    ...assessRequirementTiers(observations, thresholds),
    id: inputs.card.id,
    inputError: null,
    basis: { cardPath: inputs.cardPath, cardDigest: inputs.card.digest, prrdDigest: inputs.prrd?.digest ?? null, policyDigest },
  }
}
