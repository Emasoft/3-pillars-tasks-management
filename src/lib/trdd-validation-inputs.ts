import { basename } from "node:path"
import { PRRD_DOCUMENT_NAME, PRRD_KIND, scopeOfDesignDir } from "./pillar/kinds"
import { parsePrrdValidationSnapshot, parseTrddValidationSnapshot } from "./trdd-validation-evidence"
import { readValidationFile } from "./trdd-validation-read"
import { resolveTrddValidationTarget, type ValidationTarget } from "./trdd-validation-target"

type BoundCard = Extract<ReturnType<typeof parseTrddValidationSnapshot>, { kind: "present" }>
type BoundPrrd = Extract<ReturnType<typeof parsePrrdValidationSnapshot>, { kind: "present" }>

type UnavailableReason = Exclude<ValidationTarget["kind"], "found"> | "scope-unresolved" | "unavailable-card" | "malformed-card" | "unavailable-prrd" | "malformed-prrd" | "oversize-evidence"

export type ValidationInputs =
  | { kind: "ready"; cardPath: string; card: BoundCard; prrd: BoundPrrd | null }
  | { kind: "unavailable"; id: string | null; reason: UnavailableReason }

export function readTrddValidationInputs(designDir: string, selector: string): ValidationInputs {
  const target = resolveTrddValidationTarget(designDir, selector)
  if (target.kind !== "found") return { kind: "unavailable", id: null, reason: target.kind }

  const unavailable = (reason: UnavailableReason): ValidationInputs => ({
    kind: "unavailable",
    id: target.id,
    reason,
  })

  try {
    // LOCAL/USER inheritance is not inferred from a missing file or a directory name; do not look up any ancestor.
    if (scopeOfDesignDir(target.designDir) !== "project" || scopeOfDesignDir(target.cardPath) !== "project") {
      return unavailable("scope-unresolved")
    }
  } catch {
    return unavailable("scope-unresolved")
  }

  const cardRead = readValidationFile(target.designDir, target.zone, basename(target.cardPath))
  if (cardRead.kind === "oversize") return unavailable("oversize-evidence")
  if (cardRead.kind !== "read") return unavailable("unavailable-card")

  const card = parseTrddValidationSnapshot(cardRead.bytes, basename(target.cardPath))
  if (card.kind === "oversize") return unavailable("oversize-evidence")
  if (card.kind !== "present" || card.id !== target.id) return unavailable("malformed-card")

  const prrdRead = readValidationFile(target.designDir, PRRD_KIND.corpusSubdir, PRRD_DOCUMENT_NAME)
  if (prrdRead.kind === "missing") return { kind: "ready", cardPath: target.cardPath, card, prrd: null }
  if (prrdRead.kind === "oversize") return unavailable("oversize-evidence")
  if (prrdRead.kind !== "read") return unavailable("unavailable-prrd")

  const prrd = parsePrrdValidationSnapshot(prrdRead.bytes)
  if (prrd.kind === "oversize") return unavailable("oversize-evidence")
  if (prrd.kind !== "present") return unavailable("malformed-prrd")

  // Ready is evidence, not clearance; callers must reread at action time.
  return { kind: "ready", cardPath: target.cardPath, card, prrd }
}

export function sameValidationInputs(
  a: Extract<ValidationInputs, { kind: "ready" }>,
  b: Extract<ValidationInputs, { kind: "ready" }>,
): boolean {
  return a.cardPath === b.cardPath && a.card.id === b.card.id && a.card.digest === b.card.digest &&
    (a.prrd?.digest ?? null) === (b.prrd?.digest ?? null)
}
