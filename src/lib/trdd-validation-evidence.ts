import { createHash } from "node:crypto"
import { basename } from "node:path"
import { parseFrontmatter } from "./gray-matter-nocache"
import { lintPillarLines } from "./pillar/edit-guard"
import { PRRD_DECLARATION_RE, PRRD_DOCUMENT_NAME, PRRD_EARLIER_TIER_HEADING, PRRD_KIND, PRRD_TIER_HEADING, trddIdFromFilename } from "./pillar/kinds"
import { ruleData } from "./pillar/prrd-meta"

export const MAX_VALIDATION_SNAPSHOT_BYTES = 64 * 1024

type SnapshotFailure = { kind: "malformed" | "oversize" }
type TextSnapshot = { kind: "present"; text: string; digest: string }
type Tier = "golden" | "silver"

function decodeSnapshot(bytes: Uint8Array): TextSnapshot | SnapshotFailure {
  if (bytes.byteLength > MAX_VALIDATION_SNAPSHOT_BYTES) return { kind: "oversize" }
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    if (!text.trim() || text.includes("\0")) return { kind: "malformed" }
    return { kind: "present", text, digest: createHash("sha256").update(bytes).digest("hex") }
  } catch {
    return { kind: "malformed" }
  }
}

function parseSnapshot(text: string, fileName: string) {
  const lines = text.split("\n")
  if (lines[0] !== "---" && lines[0] !== "---\r") return null
  const close = lines.findIndex((line, index) => index > 0 && (line === "---" || line === "---\r"))
  if (close < 0) return null
  // gray-matter accepts a closing fence prefix. A later horizontal rule must
  // not legitimize an earlier malformed fence; require the exact byte boundary.
  const body = lines.slice(close + 1).join("\n")
  try {
    const parsed = parseFrontmatter(text, fileName)
    return parsed.content === body ? parsed : null
  } catch {
    return null
  }
}

export function parseTrddValidationSnapshot(bytes: Uint8Array, fileName: string): (TextSnapshot & { id: string }) | SnapshotFailure {
  const snapshot = decodeSnapshot(bytes)
  if (snapshot.kind !== "present") return snapshot
  const name = basename(fileName)
  const id = trddIdFromFilename(name)
  const parsed = parseSnapshot(snapshot.text, name)
  if (!id || !parsed || !parsed.content.trim() || parsed.data["trdd-id"] !== id) return { kind: "malformed" }
  // Keep the entire card, including requirements-bearing frontmatter, and hash
  // the raw input rather than a reconstruction from parsed fields.
  return { ...snapshot, id }
}

export type PrrdValidationSnapshot =
  | { kind: "present"; digest: string; tiers: Readonly<Record<Tier, readonly string[]>> }
  | SnapshotFailure

// Absence is established by the scoped reader, never by this parser. Require
// both sections before declaring an empty tier. Reuse the production rule
// grammar and lint on these exact bytes, not a second read of the document.
export function parsePrrdValidationSnapshot(bytes: Uint8Array): PrrdValidationSnapshot {
  const snapshot = decodeSnapshot(bytes)
  if (snapshot.kind !== "present") return snapshot
  const invalid = { kind: "malformed" } as const
  const parsed = parseSnapshot(snapshot.text, PRRD_DOCUMENT_NAME)
  if (!parsed || lintPillarLines(PRRD_KIND, snapshot.text.split("\n"), { filePath: PRRD_DOCUMENT_NAME, corpusRecords: [] }).length) {
    return invalid
  }
  const tiers: Record<Tier, string[]> = { golden: [], silver: [] }
  const seen = new Set<Tier>()
  const numbers = new Set<number>()
  let tier: Tier | null = null
  let fence: { marker: string; width: number } | null = null
  for (const original of parsed.content.split(/\r?\n/)) {
    const line = original.trimEnd()
    // TRDD-IAS6HK53: the headings of both wordings, and only those; a hand-written heading stays no tier here.
    const written = [PRRD_TIER_HEADING, PRRD_EARLIER_TIER_HEADING]
    const heading = written.some((h) => line === h.golden) ? "golden" : written.some((h) => line === h.silver) ? "silver" : null
    const declaration = PRRD_DECLARATION_RE.test(line)
    const fenceLine = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line)
    if (fence) {
      if (heading || declaration) return invalid
      if (fenceLine && fenceLine[1][0] === fence.marker && fenceLine[1].length >= fence.width && !fenceLine[2].trim()) {
        fence = null
      }
      continue
    }
    if (fenceLine) {
      if (tier) return invalid
      fence = { marker: fenceLine[1][0], width: fenceLine[1].length }
      continue
    }
    if (heading) {
      if (seen.has(heading) || (heading === "silver" && !seen.has("golden"))) return invalid
      tier = heading
      seen.add(tier)
    } else if (/^#{1,6}\s/.test(line) || /^-{3,}$/.test(line)) {
      tier = null
    } else if (declaration) {
      const rule = ruleData(line)
      if (!tier || rule.tier !== tier || !rule.text || !Number.isSafeInteger(rule.number) || numbers.has(rule.number)) return invalid
      numbers.add(rule.number)
      // Preserve whole declarations, including refs, for the later evidence
      // vetting step. Never follow references or send anything from this layer.
      tiers[tier].push(original)
    } else if (tier && line.trim()) {
      // A damaged or multiline rule cannot be silently ignored as an empty list.
      return invalid
    }
  }
  return !fence && seen.size === 2 ? { kind: "present", digest: snapshot.digest, tiers } : invalid
}
