export type Tier = "golden" | "silver";

export type NotApplicableReason = "empty-tier" | "missing-prrd";

export type UnavailableReason =
  | "malformed-prrd"
  | "withheld-evidence"
  | "unavailable-classifier"
  | "invalid-classifier-response"
  | "oversize-evidence";

export type TierObservation =
  | { readonly tier: Tier; readonly kind: "scored"; readonly score: number }
  | {
      readonly tier: Tier;
      readonly kind: "not-applicable";
      readonly reason: NotApplicableReason;
    }
  | {
      readonly tier: Tier;
      readonly kind: "unavailable";
      readonly reason: UnavailableReason;
    };

export interface TierThreshold {
  readonly cutoff: number;
  readonly margin: number;
}

export type TierThresholds = Readonly<Record<Tier, TierThreshold | null>>;

export type AssessmentOutcome =
  | "flagged"
  | "clear"
  | "indeterminate"
  | "not-applicable";

export type AssessmentReasonCode =
  | NotApplicableReason
  | UnavailableReason
  | "missing-observation"
  | "multiple-observations"
  | "invalid-score"
  | "uncalibrated"
  | "invalid-threshold"
  | "above-cutoff"
  | "below-margin"
  | "threshold-boundary";

export interface TierAssessment {
  readonly score: number | null;
  readonly cutoff: number | null;
  readonly outcome: AssessmentOutcome;
  readonly reason: AssessmentReasonCode | null;
}

export interface RequirementTierAssessment {
  readonly golden: TierAssessment;
  readonly silver: TierAssessment;
  readonly exitCode: 0 | 1 | 2;
}

export type VerifiedRoleStatus =
  | "unknown"
  | "absent"
  | "registered"
  | "appointed";

export type RequirementRoster =
  | { readonly kind: "unknown" }
  | { readonly kind: "absent" }
  | {
      readonly kind: "verified";
      readonly manager: VerifiedRoleStatus;
      readonly chiefOfStaff: VerifiedRoleStatus;
    };

export type ReviewRoute =
  | "no-review"
  | "unresolved"
  | "standalone"
  | "manager-judge"
  | "chief-of-staff-judge";

function isValidThreshold(threshold: TierThreshold): boolean {
  return (
    Number.isFinite(threshold.cutoff) &&
    threshold.cutoff >= 0 &&
    threshold.cutoff <= 1 &&
    Number.isFinite(threshold.margin) &&
    threshold.margin >= 0 &&
    threshold.margin <= 1
  );
}

function assessTier(
  tier: Tier,
  observations: readonly TierObservation[],
  threshold: TierThreshold | null,
): TierAssessment {
  const matching = observations.filter((observation) => observation.tier === tier);
  const validThreshold = threshold !== null && isValidThreshold(threshold);
  const cutoff = validThreshold ? threshold.cutoff : null;

  if (matching.length === 0) {
    // Missing evidence is not a zero score: zero could incorrectly clear this tier.
    return { score: null, cutoff, outcome: "indeterminate", reason: "missing-observation" };
  }
  if (matching.length > 1) {
    return { score: null, cutoff, outcome: "indeterminate", reason: "multiple-observations" };
  }

  const observation = matching[0];
  if (observation.kind === "not-applicable") {
    return {
      score: null,
      cutoff,
      outcome: "not-applicable",
      reason: observation.reason,
    };
  }
  if (observation.kind === "unavailable") {
    return {
      score: null,
      cutoff,
      outcome: "indeterminate",
      reason: observation.reason,
    };
  }

  const score = observation.score;
  if (!Number.isFinite(score) || score < 0 || score > 1) {
    return { score: null, cutoff, outcome: "indeterminate", reason: "invalid-score" };
  }
  if (threshold === null) {
    return { score, cutoff: null, outcome: "indeterminate", reason: "uncalibrated" };
  }
  if (!validThreshold) {
    return { score, cutoff: null, outcome: "indeterminate", reason: "invalid-threshold" };
  }
  if (score > threshold.cutoff) {
    return { score, cutoff, outcome: "flagged", reason: "above-cutoff" };
  }

  const lowerBoundary = threshold.cutoff - threshold.margin;
  // Keep the lower edge conservative so float rounding cannot turn boundary evidence into a clear.
  if (score < lowerBoundary - Number.EPSILON) {
    return { score, cutoff, outcome: "clear", reason: "below-margin" };
  }
  return { score, cutoff, outcome: "indeterminate", reason: "threshold-boundary" };
}

export function assessRequirementTiers(
  observations: readonly TierObservation[],
  thresholds: TierThresholds,
): RequirementTierAssessment {
  const golden = assessTier("golden", observations, thresholds.golden);
  const silver = assessTier("silver", observations, thresholds.silver);
  const outcomes = [golden.outcome, silver.outcome];
  const exitCode: 0 | 1 | 2 = outcomes.includes("flagged")
    ? 1
    : outcomes.includes("indeterminate")
      ? 2
      : 0;

  return { golden, silver, exitCode };
}

export function routeRequirementReview(
  result: RequirementTierAssessment,
  roster: RequirementRoster,
): ReviewRoute {
  const goldenFlagged = result.golden.outcome === "flagged";
  const silverFlagged = result.silver.outcome === "flagged";
  if (!goldenFlagged && !silverFlagged) {
    return result.golden.outcome === "indeterminate" || result.silver.outcome === "indeterminate"
      ? "unresolved"
      : "no-review";
  }
  if (roster.kind === "unknown") return "unresolved";
  // Confirmed absence permits correction, not clearance. Unknown Golden
  // evidence still bars routing the card to a judge on a Silver-only basis.
  if (roster.kind === "absent" || (roster.manager === "absent" && roster.chiefOfStaff === "absent")) {
    return "standalone";
  }
  if (goldenFlagged) return roster.manager === "appointed" ? "manager-judge" : "unresolved";
  if (result.golden.outcome === "indeterminate") return "unresolved";
  if (roster.chiefOfStaff === "appointed") return "chief-of-staff-judge";
  if (roster.chiefOfStaff === "absent" && roster.manager === "appointed") return "manager-judge";
  return "unresolved";
}
