import { constants, type BigIntStats } from "node:fs"
import { lstat, open, readdir, realpath } from "node:fs/promises"
import path from "node:path"
import { TextDecoder } from "node:util"
import { refuseLanguageFence } from "../gray-matter-nocache"
import { SPEC_KIND } from "./kinds"

const MAX_SPEC_SOURCE_BYTES = 4 * 1024 * 1024
const NON_PRINTING = /[\p{Cc}\p{Bidi_Control}]/u

function sameEntry(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return b.isFile() && b.nlink === 1n && sameEntry(a, b) && a.size === b.size &&
    a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs
}

/** Read only a named spec, including its frontmatter. Record walks read siblings and drop source lines. */
export async function readSpecSourceLines(root: string, given: string): Promise<string[]> {
  if (!given.trim() || NON_PRINTING.test(given) || NON_PRINTING.test(root)) {
    throw new Error("--path requires a printable spec path")
  }
  const selectedRoot = path.resolve(root)
  const requested = path.resolve(given)
  const parent = path.dirname(requested)
  const name = path.basename(requested)
  try {
    const rootEntry = await lstat(selectedRoot, { bigint: true })
    if (!rootEntry.isDirectory()) throw new Error("spec corpus root must be a regular directory")
    const physicalRoot = await realpath(selectedRoot)
    const zone = SPEC_KIND.zones.find((z) =>
      parent === path.join(selectedRoot, z) || parent === path.join(physicalRoot, z))
    if (zone === undefined || !SPEC_KIND.isDocument(name)) {
      throw new Error("--path is not a spec document in the selected corpus")
    }
    const folder = path.join(physicalRoot, zone)
    const folderEntry = await lstat(folder, { bigint: true })
    if (!folderEntry.isDirectory() || await realpath(parent) !== folder) {
      throw new Error("spec zone must be a regular directory inside the corpus")
    }
    // Use the spelling on disk so the spec filter also holds on case-insensitive filesystems.
    if (!(await readdir(folder)).includes(name)) {
      throw new Error("--path does not name an exact spec directory entry")
    }
    const target = path.join(folder, name)
    const before = await lstat(target, { bigint: true })
    if (!before.isFile() || before.nlink !== 1n) throw new Error("--path must name a regular, unlinked spec file")
    if (before.size > BigInt(MAX_SPEC_SOURCE_BYTES)) throw new Error("--path spec exceeds the 4 MiB read limit")
    const selected = async () => sameEntry(rootEntry, await lstat(selectedRoot, { bigint: true })) &&
      await realpath(selectedRoot) === physicalRoot &&
      sameEntry(folderEntry, await lstat(folder, { bigint: true })) && await realpath(parent) === folder
    // Check an opened descriptor before exposing data. Do not follow a replaced link or block on a FIFO.
    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    const fd = await open(target, flags)
    let raw: string
    try {
      if (!sameFile(before, await fd.stat({ bigint: true })) || !(await selected())) {
        throw new Error("spec changed while it was opened")
      }
      const bytes = Buffer.alloc(Number(before.size) + 1)
      let length = 0
      while (length < bytes.length) {
        const { bytesRead } = await fd.read(bytes, length, bytes.length - length, length)
        if (bytesRead === 0) break
        length += bytesRead
      }
      if (BigInt(length) !== before.size || !sameFile(before, await fd.stat({ bigint: true })) ||
          !sameFile(before, await lstat(target, { bigint: true })) || !(await selected())) {
        throw new Error("spec changed while it was read")
      }
      raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, length))
    } finally {
      await fd.close()
    }
    refuseLanguageFence(raw, target)
    const lines = raw.split(/\r?\n/)
    if (raw === "" || raw.endsWith("\n")) lines.pop()
    if (lines.some((line) => NON_PRINTING.test(line.replace(/\t/g, "")))) {
      throw new Error("spec source contains unsafe control characters")
    }
    return lines
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === "ERR_ENCODING_INVALID_ENCODED_DATA") throw new Error("spec source is not valid UTF-8")
    if (typeof code === "string") throw new Error(`cannot read selected spec (${code})`)
    throw error
  }
}
