import { constants, type BigIntStats } from "node:fs"
import { lstat, open, readdir, realpath } from "node:fs/promises"
import path from "node:path"
import { TextDecoder } from "node:util"
import { refuseLanguageFence } from "../gray-matter-nocache"
import { classedError } from "./finish"
import { SPEC_KIND, type PillarKind } from "./kinds"

const MAX_SPEC_SOURCE_BYTES = 4 * 1024 * 1024
const NON_PRINTING = /[\p{Cc}\p{Bidi_Control}]/u

function sameEntry(a: BigIntStats, b: BigIntStats): boolean {
  return a.dev === b.dev && a.ino === b.ino
}

function sameFile(a: BigIntStats, b: BigIntStats): boolean {
  return b.isFile() && b.nlink === 1n && sameEntry(a, b) && a.size === b.size &&
    a.mtimeNs === b.mtimeNs && a.ctimeNs === b.ctimeNs
}

/** Read only a named document of the pillar kind (a spec by default, the PRRD for prrdgrep), whole, frontmatter and prose included. Record walks read siblings and drop source lines. */
export async function readSpecSourceLines(root: string, given: string, kind: PillarKind = SPEC_KIND): Promise<string[]> {
  const noun = kind.name === "prrd" ? "PRRD" : "spec"
  if (!given.trim() || NON_PRINTING.test(given) || NON_PRINTING.test(root)) {
    throw classedError("USAGE", `--path requires a printable ${noun} path`)
  }
  const selectedRoot = path.resolve(root)
  const requested = path.resolve(given)
  const parent = path.dirname(requested)
  const name = path.basename(requested)
  try {
    const rootEntry = await lstat(selectedRoot, { bigint: true })
    if (!rootEntry.isDirectory()) throw classedError("NOT-FOUND", `${noun} corpus root must be a regular directory`)
    const physicalRoot = await realpath(selectedRoot)
    const below = [selectedRoot, physicalRoot].map((r) => path.relative(r, parent))
      .find((rel) => rel.split(path.sep)[0] !== ".." && !path.isAbsolute(rel))
    // The check of the real path below keeps a linked folder out, as in every walk of the corpus.
    if (below === undefined || !(kind.subfolders || kind.zones.includes(below)) || !kind.isDocument(name)) {
      throw classedError("NOT-FOUND", `--path is not a ${noun} document in the selected corpus`)
    }
    const folder = path.join(physicalRoot, below)
    const folderEntry = await lstat(folder, { bigint: true })
    if (!folderEntry.isDirectory() || await realpath(parent) !== folder) {
      throw classedError("NOT-FOUND", `${noun} zone must be a regular directory inside the corpus`)
    }
    // Use the spelling on disk so the spec filter also holds on case-insensitive filesystems.
    if (!(await readdir(folder)).includes(name)) {
      throw classedError("NOT-FOUND", `--path does not name an exact ${noun} directory entry`)
    }
    const target = path.join(folder, name)
    const before = await lstat(target, { bigint: true })
    if (!before.isFile() || before.nlink !== 1n) throw classedError("RULE", `--path must name a regular, unlinked ${noun} file`)
    if (before.size > BigInt(MAX_SPEC_SOURCE_BYTES)) throw classedError("RULE", `--path ${noun} exceeds the 4 MiB read limit`)
    const selected = async () => sameEntry(rootEntry, await lstat(selectedRoot, { bigint: true })) &&
      await realpath(selectedRoot) === physicalRoot &&
      sameEntry(folderEntry, await lstat(folder, { bigint: true })) && await realpath(parent) === folder
    // Check an opened descriptor before exposing data. Do not follow a replaced link or block on a FIFO.
    const flags = constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    const fd = await open(target, flags)
    let raw: string
    try {
      if (!sameFile(before, await fd.stat({ bigint: true })) || !(await selected())) {
        throw classedError("STALE", `${noun} changed while it was opened`)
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
        throw classedError("STALE", `${noun} changed while it was read`)
      }
      raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes.subarray(0, length))
    } finally {
      await fd.close()
    }
    refuseLanguageFence(raw, target)
    const lines = raw.split(/\r?\n/)
    if (raw === "" || raw.endsWith("\n")) lines.pop()
    if (lines.some((line) => NON_PRINTING.test(line.replace(/\t/g, "")))) {
      throw classedError("RULE", `${noun} source contains unsafe control characters`)
    }
    return lines
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code
    if (code === "ERR_ENCODING_INVALID_ENCODED_DATA") throw classedError("RULE", `${noun} source is not valid UTF-8`)
    if (typeof code === "string") throw new Error(`cannot read selected ${noun} (${code})`)
    throw error
  }
}
