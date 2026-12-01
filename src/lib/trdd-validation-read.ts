import fs from "node:fs"
import path from "node:path"
import { PRRD_DOCUMENT_NAME, PRRD_KIND, TRDD_KIND, TRDD_ZONES } from "./pillar/kinds"
import { MAX_VALIDATION_SNAPSHOT_BYTES } from "./trdd-validation-evidence"

export type ValidationRead =
  | { kind: "read"; bytes: Buffer }
  | { kind: "missing" | "unavailable" | "oversize" }

const missing = { kind: "missing" } as const
const unavailable = { kind: "unavailable" } as const
const oversize = { kind: "oversize" } as const

function entry(file: string): fs.BigIntStats | null {
  try {
    return fs.lstatSync(file, { bigint: true })
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null
    throw error
  }
}

function sameEntry(a: fs.BigIntStats, b: fs.BigIntStats | null): boolean {
  return b !== null && a.dev === b.dev && a.ino === b.ino && a.mode === b.mode
}

function sameFile(a: fs.BigIntStats, b: fs.BigIntStats | null): boolean {
  return b !== null && sameEntry(a, b) && a.size === b.size && a.nlink === b.nlink &&
    a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs
}

/** Read one direct member of an already selected, canonical design corpus. */
export function readValidationFile(root: string, dir: string, name: string): ValidationRead {
  if (!path.isAbsolute(root) || path.resolve(root) !== root || name !== path.basename(name)) return unavailable
  const prrd = dir === PRRD_KIND.corpusSubdir && name === PRRD_DOCUMENT_NAME
  const card = TRDD_ZONES.some((zone) => dir === zone) && TRDD_KIND.isDocument(name)
  if (!prrd && !card) return unavailable
  try {
    const rootEntry = entry(root)
    if (!rootEntry?.isDirectory() || fs.realpathSync.native(root) !== root) return unavailable
    const rootStillSelected = () => sameEntry(rootEntry, entry(root)) && fs.realpathSync.native(root) === root
    const folder = path.join(root, dir)
    const folderEntry = entry(folder)
    if (!folderEntry) return rootStillSelected() && !entry(folder) ? missing : unavailable
    if (!folderEntry.isDirectory() || fs.realpathSync.native(folder) !== folder) return unavailable
    const folderStillSelected = () => rootStillSelected() && sameEntry(folderEntry, entry(folder)) &&
      fs.realpathSync.native(folder) === folder
    const file = path.join(folder, name)
    const observed = entry(file)
    if (!observed) return folderStillSelected() && !entry(file) ? missing : unavailable
    if (!observed.isFile() || observed.nlink !== 1n || fs.realpathSync.native(file) !== file) return unavailable
    if (observed.size > BigInt(MAX_VALIDATION_SNAPSHOT_BYTES)) return oversize

    // Bind checks to the open descriptor, not to a later open of the path.
    // Refuse a changed file or ancestor; never use a truncated prefix as evidence.
    const flags = fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0) | (fs.constants.O_NONBLOCK ?? 0)
    const fd = fs.openSync(file, flags)
    try {
      if (!sameFile(observed, fs.fstatSync(fd, { bigint: true })) || !folderStillSelected()) return unavailable
      const buffer = Buffer.alloc(Number(observed.size) + 1)
      let size = 0
      while (size < buffer.length) {
        const count = fs.readSync(fd, buffer, size, buffer.length - size, null)
        if (count === 0) break
        size += count
      }
      if (size !== Number(observed.size) || !sameFile(observed, fs.fstatSync(fd, { bigint: true })) ||
          !folderStillSelected() || !sameFile(observed, entry(file))) return unavailable
      return { kind: "read", bytes: buffer.subarray(0, size) }
    } finally {
      fs.closeSync(fd)
    }
  } catch {
    // Filesystem errors and unsafe paths are not proof that rules are absent.
    return unavailable
  }
}
