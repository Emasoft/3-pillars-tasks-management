import { constants, type BigIntStats } from "node:fs"
import fs from "node:fs/promises"
import path from "node:path"

const stat = (file: string) => fs.lstat(file, { bigint: true })
const sameEntry = (a: BigIntStats, b: BigIntStats) => a.dev === b.dev && a.ino === b.ino
const sameFile = (a: BigIntStats, b: BigIntStats) =>
  b.isFile() && sameEntry(a, b) && a.size === b.size && a.mode === b.mode && a.mtimeNs === b.mtimeNs
const sameSource = (a: BigIntStats, b: BigIntStats) => sameFile(a, b) && a.ctimeNs === b.ctimeNs && b.nlink === 1n
const message = (error: unknown) => error instanceof Error ? error.message : String(error)

async function directory(dir: string): Promise<BigIntStats> {
  const entry = await stat(dir)
  if (!entry.isDirectory()) throw new Error(`archive zone is not a physical directory: ${dir}`)
  return entry
}

/**
 * TRDD-90E6EL3J: archive without invoking Git. The caller holds the card lock.
 * Link is no-replace; two-path retirement is not crash-atomic. Ownership checks
 * coordinate cooperating writers, not concurrent manual edits to these paths.
 */
export async function archiveWorktreeOnly(
  designDir: string,
  filePath: string,
  render: (source: string) => string,
): Promise<{ filePath: string; cleanupWarning?: string }> {
  const relative = path.relative(designDir, filePath)
  const zone = path.dirname(relative)
  if (zone !== "tasks" && zone !== "proposals") throw new Error("archive source is not in a writable TRDD zone")
  const root = await fs.realpath(designDir)
  const fromDir = path.join(root, zone)
  const toDir = path.join(root, "archived")
  const from = path.join(fromDir, path.basename(relative))
  const to = path.join(toDir, path.basename(relative))
  const fromParent = await directory(fromDir)
  const original = await stat(from)
  if (!original.isFile() || original.nlink !== 1n) throw new Error("archive source must be a regular, single-link file")
  const source = await fs.open(from, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0))
  let content: string
  try {
    if (!sameSource(original, await source.stat({ bigint: true }))) throw new Error("archive source changed while opening")
    content = await source.readFile("utf8")
    if (!sameSource(original, await source.stat({ bigint: true }))) throw new Error("archive source changed while reading")
  } finally {
    await source.close()
  }
  const rendered = render(content)
  await fs.mkdir(toDir, { recursive: true })
  const toParent = await directory(toDir)
  const tempDir = await fs.mkdtemp(path.join(toDir, ".trdd-archive-"))
  const temp = path.join(tempDir, "card")
  let ownedDir: BigIntStats | undefined
  let ownedFile: BigIntStats | undefined
  let failure: Error | undefined
  let cleanupWarning: string | undefined
  const sourceStillCurrent = async () => sameEntry(fromParent, await directory(fromDir))
    && sameEntry(toParent, await directory(toDir)) && sameSource(original, await stat(from))
  try {
    ownedDir = await directory(tempDir)
    const staged = await fs.open(temp, "wx", 0o600)
    let finished: BigIntStats
    try {
      ownedFile = await staged.stat({ bigint: true })
      await staged.writeFile(rendered, "utf8")
      await staged.chmod(Number(original.mode & 0o7777n))
      finished = await staged.stat({ bigint: true })
      if (finished.mode !== original.mode) throw new Error("cannot preserve archive source mode")
    } finally {
      await staged.close()
    }
    if (!await sourceStillCurrent()) throw new Error("archive paths changed before publication")
    try {
      await fs.link(temp, to)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") {
        throw new Error(`archive destination already exists: ${to}`, { cause: error })
      }
      throw new Error(`cannot publish archive without replacement: ${message(error)}`, { cause: error })
    }
    const pairStillOwned = async () => sameFile(finished, await stat(to)) && await sourceStillCurrent()
    try {
      if (!await pairStillOwned()) throw new Error("archive paths changed before source removal")
      await fs.unlink(from)
    } catch (error) {
      let recovered = false
      let detail = "paths no longer match their snapshots"
      try {
        if (await pairStillOwned()) {
          await fs.unlink(to)
          recovered = true
        }
      } catch (rollbackError) {
        detail = message(rollbackError)
      }
      if (recovered) throw new Error(`archive not completed; original retained: ${message(error)}`, { cause: error })
      throw new Error(
        `ARCHIVE_PARTIAL: ${message(error)}; recovery stopped: ${detail}. Inspect ${JSON.stringify(from)} and ${JSON.stringify(to)}. `
        + "Verify the card ID and contents. If both exist, move only the verified non-authoritative copy aside to an unused path before retrying or staging. Do not overwrite either copy.",
        { cause: error },
      )
    }
  } catch (error) {
    failure = error instanceof Error ? error : new Error(message(error))
  } finally {
    try {
      if (!ownedDir || !sameEntry(ownedDir, await directory(tempDir))) throw new Error("temporary directory changed")
      if (ownedFile) {
        if (!sameEntry(ownedFile, await stat(temp))) throw new Error("temporary file changed")
        await fs.unlink(temp)
      }
      await fs.rmdir(tempDir)
    } catch (error) {
      cleanupWarning = `archive temporary directory requires inspection: ${tempDir}: ${message(error)}`
    }
  }
  if (failure) {
    if (cleanupWarning) throw new Error(`${failure.message}; ${cleanupWarning}`, { cause: failure })
    throw failure
  }
  return { filePath: to, cleanupWarning }
}
