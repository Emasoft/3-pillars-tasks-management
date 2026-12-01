import fs from "node:fs"
import path from "node:path"
import { TRDD_KIND, TRDD_ZONES, trddIdFromFilename, type TrddZone } from "./pillar/kinds"

type ResolvedTarget = { kind: "found"; designDir: string; cardPath: string; zone: TrddZone; id: string }
type TargetFailure = { kind: "not-found" | "ambiguous" | "outside-corpus" | "unavailable" }
export type ValidationTarget = ResolvedTarget | TargetFailure

function statEntry(filePath: string): fs.Stats | null {
  try {
    return fs.lstatSync(filePath)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
    throw error
  }
}

function selectedFile(designDir: string, zone: TrddZone, name: string, id: string): ValidationTarget {
  const cardPath = path.join(designDir, zone, name)
  const entry = statEntry(cardPath)
  if (!entry) return { kind: "not-found" }
  if (!entry.isFile() || fs.realpathSync(cardPath) !== cardPath) return { kind: "outside-corpus" }
  return { kind: "found", designDir, cardPath, zone, id }
}

function zoneDirectory(designDir: string, zone: TrddZone): string | null {
  const dirPath = path.join(designDir, zone)
  const entry = statEntry(dirPath)
  if (!entry) return null
  if (!entry.isDirectory() || fs.realpathSync(dirPath) !== dirPath) throw new Error("Unsafe TRDD zone")
  return dirPath
}

export function resolveTrddValidationTarget(designDir: string, target: string, cwd = process.cwd()): ValidationTarget {
  if (!target.trim() || target.includes(String.fromCharCode(0))) return { kind: "outside-corpus" }
  try {
    const selected = path.resolve(cwd, designDir)
    if (!statEntry(selected)?.isDirectory()) return { kind: "unavailable" }
    const canonical = fs.realpathSync.native(selected)
    let id = /^(?:TRDD-)?([A-Z0-9]{8})$/i.exec(target.trim())?.[1].toUpperCase()
    let requestedFile: string | undefined
    if (!id) {
      const absolute = path.resolve(cwd, target)
      // Reject paths outside the selected root before touching the target.
      for (const root of new Set([selected, canonical])) {
        const parts = path.relative(root, absolute).split(path.sep)
        const zone = TRDD_ZONES.find((candidate) => candidate === parts[0])
        const name = parts[1]
        if (parts.length !== 2 || !zone || !TRDD_KIND.isDocument(name)) continue
        const fileId = trddIdFromFilename(name)
        if (!fileId || !zoneDirectory(canonical, zone)) return { kind: "not-found" }
        const candidate = selectedFile(canonical, zone, name, fileId)
        if (candidate.kind !== "found") return candidate
        id = fileId
        requestedFile = candidate.cardPath
        break
      }
      if (!id) return { kind: "outside-corpus" }
    }

    // A path identifies the intended file but cannot waive ID uniqueness.
    let match: ResolvedTarget | undefined
    for (const zone of TRDD_ZONES) {
      const folder = zoneDirectory(canonical, zone)
      if (!folder) continue
      const directory = fs.opendirSync(folder)
      try {
        for (let entry = directory.readSync(); entry; entry = directory.readSync()) {
          if (!TRDD_KIND.isDocument(entry.name) || trddIdFromFilename(entry.name) !== id) continue
          const result = selectedFile(canonical, zone, entry.name, id)
          // A disappearing or unsafe matching file makes uniqueness unprovable.
          if (result.kind !== "found") return { kind: "unavailable" }
          if (match) return { kind: "ambiguous" }
          match = result
        }
      } finally {
        directory.closeSync()
      }
    }
    if (requestedFile && match?.cardPath !== requestedFile) return { kind: "unavailable" }
    return match ?? { kind: "not-found" }
  } catch {
    // Do not leak absolute paths or filesystem exception text into diagnostics.
    return { kind: "unavailable" }
  }
}
