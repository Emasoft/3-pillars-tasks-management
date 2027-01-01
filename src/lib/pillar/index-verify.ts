/**
 * TRDD-C4YJAUD9 — give the index's expensive verify a caller that actually runs.
 *
 * `TRDD-4VCXRHAY` split validate by depth because running the FULL pass on every open
 * made the safety mechanism the scaling wall (an 11 ms graph query behind a 666 ms
 * open). The split was right and measured — warm `board` went 1.03 s → 0.37 s — but it
 * left the expensive half with no caller except a benchmark, and **a check nobody runs
 * is a check that does not exist.** `integrity_check` is the only check that detects a
 * genuinely damaged file rather than a wrong shape, so with no scheduled caller an
 * index created once and never migrated again was never fully checked for the rest of
 * its life.
 *
 * THIS FILE IS THE DETECTOR HALF, AND IT REPAIRS NOTHING. `3P-IDX-07`
 * (validate-never-heals) is not advice here, it is the whole design: *"an observer that
 * silently fixed things makes a recurring corruption invisible to the very tool asked
 * whether corruption recurs."* Three independent reasons land on the same shape:
 *
 *  1. **The spec forbids it.** A sweep IS the observer `3P-IDX-07` is about.
 *  2. **It COULD not rebuild even if allowed.** An index file does not record which
 *     corpus root it indexes (the USER file serves whichever root is current), so
 *     from an index FILE you cannot recover the corpus. A sweep can detect and it can delete — it can never rebuild.
 *     Deleting what only somebody else can restore is not a repair, it is a handoff of
 *     a bill.
 *  3. **Deleting under a waiting writer is the exact disaster `TRDD-YN8EQWYP`
 *     recorded.** POSIX `unlink` succeeds against an open file, so a writer blocked at
 *     our `BEGIN IMMEDIATE` would proceed on an unlinked inode, write its whole build
 *     into a doomed file, and report success. That is why `busy` is a NEVER_HEALED
 *     fault one layer down, and it is why the window is closed here by not opening it.
 *
 * The repair lives where the corpus path lives: `trddgrep index-verify --repair`, which
 * reuses the ALREADY-TESTED self-heal in `openIndex` rather than adding a second
 * "is this healable?" decision. Two such decisions had already drifted apart once
 * (see NEVER_HEALED in `index-db.ts`), and the drift cost a healthy index.
 */
import fs from 'fs'
import path from 'path'
import { loadSqlite, SqliteUnavailableError, type SqliteDb } from './sqlite-loader'
import { INDEX_FILE_SUFFIX } from './state-dir'
import {
  SCHEMA_VERSION,
  SCHEMA_DIGEST,
  foreignBuilderStamp,
  validateAt,
  isBusyError,
  recordHeal,
  readHealLedger,
  type HealEvent,
  type IndexFault,
} from './index-db'

/**
 * What one index file turned out to be. Seven states, because the six non-ok ones
 * have DIFFERENT repairs and collapsing any two of them is how a healthy index
 * gets deleted (`3P-IDX-05`, `3P-IDX-06`).
 */
export type IndexVerifyState =
  /** Full pass clean at the current schema version. */
  | 'ok'
  /** Another process holds the write lock. CONTENTION, NOT DAMAGE — skip, never judge. */
  | 'busy'
  /** Behind the ladder. The repair is to MIGRATE, which happens on that corpus's next open. */
  | 'behind'
  /** Written by a newer binary. The repair is the OPPOSITE one: upgrade the code. */
  | 'downgrade'
  /**
   * Built by ANOTHER binary: its `application_id` stamp is not this binary's SCHEMA_DIGEST, at our exact schema
   * version. Not damage — the file is healthy for its builder, and it is checked BEFORE the full pass because
   * `validateAt` judges shape by OUR ladder and would call the foreign DDL damaged. The repair is
   * `trddgrep index-verify --repair --take-over-foreign` in that corpus (a takeover); the sweep never records it in the ledger.
   */
  | 'foreign-builder'
  /** Real damage: corrupt pages, a lying migration, orphaned rows. Needs a rebuild. */
  | 'damaged'
  /** Could not be opened as a SQLite database at all — or not read. NEVER judged as damage. */
  | 'unreadable'
  /** node:sqlite itself could not load: ONE result for the whole sweep (file = the directory). Not a verdict on any index. */
  | 'unavailable'

export interface IndexVerdict {
  file: string
  state: IndexVerifyState
  faults: IndexFault[]
  /** Present when the state came from a thrown error rather than a fault list. */
  detail?: string
}

/** The ledger that belongs to an index file — the same path `openIndex` defaults to. */
export function ledgerFileFor(indexFile: string): string {
  return `${indexFile}.heal.json`
}

/**
 * How long to wait for another process's write lock before calling it `busy`.
 *
 * DELIBERATELY SHORT, and shorter than `DEFAULT_BUSY_TIMEOUT_MS` (5 s). A writer is
 * the point of the index and a background check is not: skipping this file costs
 * nothing (the next sweep looks again), while waiting out a cold build would hold a
 * lock a real query wants. "Come back later" is always the right answer here.
 */
export const VERIFY_BUSY_TIMEOUT_MS = 250

export interface VerifyFileOptions {
  readonly busyTimeoutMs?: number
}

/**
 * Verify ONE index file with the FULL pass, repairing nothing.
 *
 * Two properties make this safe to point at a file belonging to a corpus this process
 * knows nothing about:
 *
 *  · `fileMustExist: true` — so an observer can never CREATE an index. Without it,
 *    `new Database(p)` would materialize an empty database at any typo'd path, and a
 *    sweep would leave litter shaped exactly like the thing it is auditing.
 *  · `busy_timeout` is the ONLY pragma set. `applyPragmas` would also set
 *    `journal_mode = WAL`, which is a WRITE — a persistent change to a file we are
 *    only supposed to be looking at, and on a rollback-journal index it would silently
 *    convert it.
 *
 * `BEGIN IMMEDIATE` comes BEFORE the validate on purpose. It is not a transaction we
 * need — nothing here writes — it is the CONTENTION PROBE: taking the write lock is
 * the only way to know that what we are about to call damage is not simply a file
 * another process is mid-build on. A deferred `BEGIN` would read first and could then
 * fail `SQLITE_BUSY_SNAPSHOT` unretried, so the shape matters as much as the intent
 * (same reason `syncIndex` begins immediate).
 */
export function verifyIndexFile(file: string, opts: VerifyFileOptions = {}): IndexVerdict {
  const busyMs = opts.busyTimeoutMs ?? VERIFY_BUSY_TIMEOUT_MS
  // Outside the try: an unavailable sqlite is not a verdict about THIS file; reporting it as 'unreadable' per
  // file would be the false 'looked and failed'. It propagates as SqliteUnavailableError (CLI exits 2).
  const Sqlite = loadSqlite()
  let db: SqliteDb | null = null
  try {
    db = new Sqlite(file, { fileMustExist: true })
    db.pragma(`busy_timeout = ${Math.max(0, Math.floor(busyMs))}`)
    db.exec('BEGIN IMMEDIATE')
  } catch (err) {
    try {
      db?.close()
    } catch {
      /* the original error is the one that matters */
    }
    if (isBusyError(err)) {
      return {
        file,
        state: 'busy',
        faults: [],
        detail: `another process holds the write lock (waited ${busyMs}ms) — skipped; this is contention, NOT damage`,
      }
    }
    // Anything else — not a database, unreadable, gone between readdir and open. It is
    // NOT called damage: we never proved this file is our derived index, and "I could
    // not look" must never read as "I looked and it was broken" (the same trichotomy
    // the CLIs enforce with exit code 2).
    return { file, state: 'unreadable', faults: [], detail: (err as Error).message }
  }

  try {
    // AFTER the write-lock probe (so a file mid-build still reports `busy`) and BEFORE the full pass, which
    // would judge another builder's DDL by OUR ladder and call it damaged. Same predicate as `openIndex`;
    // two pragma READS, nothing persisted. The rollback in `finally` ends the probe transaction.
    const foreign = foreignBuilderStamp(db)
    if (foreign !== null) {
      return { file, state: 'foreign-builder', faults: [], detail: `stamp ${foreign}, ours ${SCHEMA_DIGEST}` }
    }
    const result = validateAt(db, SCHEMA_VERSION, 'full')
    if (result.ok) return { file, state: 'ok', faults: [] }
    // Classify by the fault whose repair is NOT a rebuild first — `validateAt` returns
    // `downgrade` and `behind` as single-fault results, so this is a discriminator and
    // not a priority ranking. Getting it backwards is janitor#123 exactly: treat a
    // behind-the-ladder index as damaged and the repair deletes a healthy file.
    const codes = new Set(result.faults.map((f) => f.code))
    const state: IndexVerifyState = codes.has('downgrade')
      ? 'downgrade'
      : codes.has('behind')
        ? 'behind'
        : 'damaged'
    return { file, state, faults: result.faults }
  } catch (err) {
    // `integrity_check` can THROW on badly damaged pages instead of returning a row —
    // `validateAt` already translates that, so reaching here means something else went
    // wrong mid-probe. Report it as unreadable rather than guessing.
    return { file, state: 'unreadable', faults: [], detail: (err as Error).message }
  } finally {
    try {
      // ROLLBACK, never COMMIT: there is nothing to commit, and rolling back is the
      // statement that says so.
      db.exec('ROLLBACK')
    } catch {
      /* the connection is closing anyway */
    }
    try {
      db.close()
    } catch {
      /* ditto */
    }
  }
}

/**
 * Every index file on this host, in one directory, no recursion.
 *
 * Files named `*_index_3ps.db` exactly — which also excludes the `-wal`/`-shm` sidecars and the
 * `.heal.json` ledgers by construction rather than by an exclusion list that could
 * fall behind. The directories are `design` folders, so every other file there is ignored.
 *
 * ENOENT is LEGAL ABSENCE: a host where no index has ever been built has no directory,
 * and that is not a fault to report. Every OTHER errno THROWS, because a reader that
 * returns `[]` on an I/O error turns its caller into a gate that passes because it read
 * nothing — the exact defect Phase 1 removed from the corpus reader one layer down.
 */
export function listIndexFiles(dir: string): string[] {
  let entries: string[]
  try {
    entries = fs.readdirSync(dir)
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw err
  }
  return entries
    .filter((e) => e.endsWith(INDEX_FILE_SUFFIX))
    .sort()
    .map((e) => path.join(dir, e))
}

export interface SweepOptions {
  /** The directory to sweep (the folder of the corpus's index file: `dirname(indexFileFor(corpus))`). */
  readonly dir: string
  readonly busyTimeoutMs?: number
  /** Injectable for tests. Defaults to `new Date().toISOString()`. */
  readonly now?: () => string
  /** Injectable for tests, so a sweep can be driven over synthetic verdicts. */
  readonly verify?: (file: string, opts: VerifyFileOptions) => IndexVerdict
}

export interface SweepResult {
  dir: string
  verdicts: IndexVerdict[]
  /** Files whose damage was newly appended to their ledger this sweep. */
  recorded: string[]
}

/** The `reason` written to the ledger. Stable, because the de-dup below matches on it. */
export const SWEEP_LEDGER_REASON = 'scheduled full verify found damage (NOT repaired — the sweep cannot rebuild)'

/**
 * The last time an index was healed and why, in one line; why its list cannot be read, where it cannot; null where it was never healed
 * (TRDD-PNZNDW7K). An entry of the sweep records damage that was not repaired, so it is no heal.
 */
export function lastHeal(indexFile: string): string | null {
  const ledger = ledgerFileFor(indexFile)
  const unread = (why: string): string => `the list of past heals cannot be read (${ledger}: ${why})`
  let events: unknown
  try {
    events = JSON.parse(fs.readFileSync(ledger, 'utf-8'))
  } catch (err) {
    return (err as NodeJS.ErrnoException).code === 'ENOENT' ? null : unread((err as Error).message)
  }
  if (!Array.isArray(events)) return unread('it is not a list')
  const last = (events as Array<Partial<HealEvent> | null>).filter((e) => e !== null && e.reason !== SWEEP_LEDGER_REASON).at(-1)
  if (!last) return null
  const faults = Array.isArray(last.faults) && last.faults.length > 0 ? ` (${last.faults.join('; ')})` : ''
  return `last healed ${last.at}: ${last.reason}${faults}`
}

/**
 * Record damage in the index's own heal ledger — but only on a TRANSITION.
 *
 * `3P-IDX-09` makes the ledger the thing that keeps a recurring corruption visible, and
 * a POLLING writer would destroy exactly that. The ledger holds 50 entries; a 6-hourly
 * sweep over one damaged index nobody has repaired yet would append the same event ~4
 * times a day until all 50 slots were copies of it and every real heal had been evicted.
 * The signal would be gone, and the file would still look busy with history.
 *
 * So: append only when this damage is not already the ledger's newest entry. A heal that
 * happens in between separates the two records, which is precisely how a RECURRENCE
 * stays legible.
 *
 * Nothing else is ever recorded. `busy` in particular writes NOTHING — a contention
 * logged as a heal is worse than an unlogged one, because it is a FALSE alarm in the one
 * place an operator looks for true ones (pinned by `pillar-index-db.test.ts`, and the
 * reason `busy` is in NEVER_HEALED at all).
 */
function recordDamageIfNew(v: IndexVerdict, now: () => string): boolean {
  const ledger = ledgerFileFor(v.file)
  const faults = v.faults.map((f) => `${f.code}: ${f.detail}`)
  const prior = readHealLedger(ledger)
  const last = prior[prior.length - 1]
  if (
    last &&
    last.reason === SWEEP_LEDGER_REASON &&
    last.faults.length === faults.length &&
    last.faults.every((f, i) => f === faults[i])
  ) {
    return false
  }
  recordHeal(ledger, { at: now(), reason: SWEEP_LEDGER_REASON, faults })
  return true
}

/**
 * One sweep of every index on this host. Synchronous — `node:sqlite`'s DatabaseSync is.
 *
 * Never throws for a per-file fault: one unreadable index must not stop the check on
 * the other N. A failure to LIST the directory does propagate, because that is the
 * sweep itself being unable to run.
 */
export function runIndexVerifySweep(opts: SweepOptions): SweepResult {
  const dir = opts.dir
  const now = opts.now ?? (() => new Date().toISOString())
  const verify = opts.verify ?? verifyIndexFile
  const verdicts: IndexVerdict[] = []
  const recorded: string[] = []
  for (const file of listIndexFiles(dir)) {
    let v: IndexVerdict
    try {
      v = verify(file, { busyTimeoutMs: opts.busyTimeoutMs })
    } catch (err) {
      // An unavailable sqlite is a property of the HOST, not of any index: abort the sweep once with ONE
      // 'unavailable' result and record NOTHING in any ledger (no per-file 'unreadable' findings, no false alarms).
      if (!(err instanceof SqliteUnavailableError)) throw err
      return { dir, verdicts: [{ file: dir, state: 'unavailable', faults: [], detail: err.message }], recorded: [] }
    }
    verdicts.push(v)
    // Only `damaged` is ever recorded. `foreign-builder` is excluded ON PURPOSE: it is not damage, and a
    // ledger entry would invite a heal of a file that is healthy for the binary that built it.
    if (v.state === 'damaged' && recordDamageIfNew(v, now)) recorded.push(file)
  }
  return { dir, verdicts, recorded }
}
