/**
 * Lazy loader for the built-in `node:sqlite`, behind a thin better-sqlite3-shaped adapter.
 *
 * WHY (TRDD-65ECACCW, TRDD-XIVKGKWM): the engine must load lazily, because a load failure is not index damage.
 * Loaded inside `openIndex`'s self-heal `try`, a missing engine was read as damage: it logged a heal and
 * DELETED a healthy index. One probe here (a construction plus an FTS5 table) detects an engine that cannot
 * serve the index, and it fails as `SqliteUnavailableError`, which no heal path catches.
 */
// Default import + member access, NOT `import { createRequire }`: the standard esbuild banner for the pillar bundles
// declares `const require = createRequire(...)` itself, and a named `createRequire` binding collides with it
// (SyntaxError: Identifier 'createRequire' has already been declared).
import nodeFs from 'node:fs'
import nodeModule from 'node:module'
import nodeOs from 'node:os'
import nodePath from 'node:path'
import nodeUrl from 'node:url'

const MAX_REASON = 300

/**
 * Collapse a load-failure message to ONE line with the reason intact and absolute paths reduced to a basename.
 * WHY lines are JOINED, not cut to the first: an ABI-mismatch error spreads its reason over lines 2-4
 * ("was compiled against a different Node.js version… NODE_MODULE_VERSION 127 … requires 147"), so a
 * first-line cut kept the module path and dropped the version numbers. List lines (a require stack, the
 * bindings "Tried:" list) are the noise and are dropped.
 * REDACTION COVERS: POSIX absolute paths at a token start (start of text, or after whitespace, a quote, `(`, `=`
 * or `:` — the `:` catches file: URLs and `C:/` forward-slash paths), and backslash Windows paths (`C:\...`).
 * "22/25" and "and/or" survive because a slash inside a word is not a token start.
 * REDACTION DOES NOT COVER: paths containing spaces (the token stops at the first space and keeps its last segment,
 * so `C:\Users\<first> <last>\x.node` prints as `…\<first> <last>\x.node` and the folder name leaks) and UNC paths.
 * Only `.message` is redacted: `{ cause }` still carries the UNREDACTED
 * error, so any caller that prints the error object (console.error(err), util.inspect) prints the full path.
 */
export function summarizeLoadFailure(raw: string): string {
  const lines = raw.split('\n').map((l) => l.trim())
  const isItem = (l: string) => l.startsWith('- ') || l.startsWith('→')
  const kept: string[] = []
  lines.forEach((l, i) => {
    if (l === '' || isItem(l)) return
    // A bare list header ("Require stack:") is dropped; a sentence that merely ends in ":" is kept.
    if (/^[A-Za-z][\w ]*:$/.test(l) && i + 1 < lines.length && isItem(lines[i + 1])) return
    kept.push(l)
  })
  const redacted = kept
    .join(' ')
    .replace(/(^|[\s'"(=:])(\/[^\s'"]+)/g, (_m, pre: string, p: string) => `${pre}…/${p.slice(p.lastIndexOf('/') + 1)}`)
    .replace(/[A-Za-z]:\\[^\s'"]+/g, (p) => `…\\${p.slice(p.lastIndexOf('\\') + 1)}`)
  return redacted.length > MAX_REASON ? `${redacted.slice(0, MAX_REASON)}…` : redacted
}

/** Thrown when node:sqlite cannot load; never index damage, so no heal path catches it. */
export class SqliteUnavailableError extends Error {
  readonly code = 'sqlite-unavailable'
  // WHY check (TRDD-XIVKGKWM): the load runs four steps (import, in-memory open, FTS5, URL open); naming the one that failed tells the user what to fix.
  constructor(cause: unknown, check?: string) {
    // Message only is summarised/redacted (see summarizeLoadFailure); the full cause stays on `this.cause`.
    const why = summarizeLoadFailure(cause instanceof Error ? cause.message : String(cause))
    super(
      `node:sqlite with FTS5 is unavailable (${check ? `${check} check failed: ` : ''}${why}) — the index needs the built-in SQLite engine and its FTS5 module; the corpus is unaffected`,
      { cause },
    )
    this.name = 'SqliteUnavailableError'
  }
}

/** Options the callers pass to the constructor (better-sqlite3 names, kept so no caller changes). */
export interface SqliteOpenOptions {
  /** Throw SQLITE_CANTOPEN instead of creating a missing file: an observer must never create an index. */
  readonly fileMustExist?: boolean
  /** Open read-only (node:sqlite spells it `readOnly`). */
  readonly readonly?: boolean
}

export interface SqliteRunResult {
  readonly changes: number | bigint
  readonly lastInsertRowid: number | bigint
}

export interface SqliteStatement {
  run(...params: unknown[]): SqliteRunResult
  get(...params: unknown[]): unknown
  all(...params: unknown[]): unknown[]
}

type Tx<A extends unknown[], R> = ((...args: A) => R) & { immediate: (...args: A) => R; deferred: (...args: A) => R }

/** The better-sqlite3 subset the pillar index uses, over node:sqlite's DatabaseSync. */
export interface SqliteDb {
  exec(sql: string): void
  prepare(sql: string): SqliteStatement
  close(): void
  pragma(sql: string, opts?: { simple?: boolean }): unknown
  transaction<A extends unknown[], R>(fn: (...args: A) => R): Tx<A, R>
}

export type SqliteCtor = new (file: string, opts?: SqliteOpenOptions) => SqliteDb

// The slice of node:sqlite this adapter touches (own types: no dependence on the installed @types/node version).
export interface RawStatement {
  run(...params: unknown[]): SqliteRunResult
  get(...params: unknown[]): unknown
  all(...params: unknown[]): unknown[]
}
export interface RawDb {
  exec(sql: string): void
  prepare(sql: string): RawStatement
  close(): void
}
export type RawCtor = new (file: string | URL, opts?: { readOnly?: boolean }) => RawDb

/**
 * Map node:sqlite's uniform `code: 'ERR_SQLITE_ERROR'` to the better-sqlite3 names the pillar code reads.
 * WHY: `isBusyError` (index-db.ts) tests code.startsWith('SQLITE_BUSY'|'SQLITE_LOCKED'). With node:sqlite's own
 * code a busy index would read as DAMAGE and be healed (deleted) while another process uses it: the
 * heal-a-healthy-index bug of TRDD-65ECACCW. `errcode & 0xff` strips the extended bits, so SQLITE_BUSY_SNAPSHOT (517)
 * and the other extended codes land on their primary name, which the prefix match accepts.
 * Only errors that carry a numeric `errcode` are touched; an argument error (ERR_INVALID_ARG_TYPE and the like)
 * is not a SQLite result and keeps its code. The error is changed in place: message, errcode and stack stay.
 */
const PRIMARY_CODES: Readonly<Record<number, string>> = {
  // Every code that says nothing about the file has a name of its own, so that none reads as SQLITE_ERROR, which is taken for a damaged file
  // (TRDD-0R9VX2LS). 15 is a lost race for the lock of a WAL index, 22 a system without large files (TRDD-8M9SFWTQ).
  3: 'SQLITE_PERM',
  4: 'SQLITE_ABORT',
  5: 'SQLITE_BUSY',
  6: 'SQLITE_LOCKED',
  7: 'SQLITE_NOMEM',
  8: 'SQLITE_READONLY',
  9: 'SQLITE_INTERRUPT',
  10: 'SQLITE_IOERR',
  11: 'SQLITE_CORRUPT',
  13: 'SQLITE_FULL',
  14: 'SQLITE_CANTOPEN',
  15: 'SQLITE_PROTOCOL',
  17: 'SQLITE_SCHEMA',
  21: 'SQLITE_MISUSE',
  22: 'SQLITE_NOLFS',
  23: 'SQLITE_AUTH',
  26: 'SQLITE_NOTADB',
}
function mapSqliteError(err: unknown): unknown {
  if (typeof err !== 'object' || err === null) return err
  const { code, errcode } = err as { code?: unknown; errcode?: unknown }
  // Only a real SQLite result: ERR_SQLITE_ERROR WITH a numeric errcode. Anything else (ERR_INVALID_STATE for an
  // unknown named parameter, ERR_INVALID_ARG_TYPE, ...) is a programming error and keeps its code, or it would read
  // as index damage.
  if (code !== 'ERR_SQLITE_ERROR' || typeof errcode !== 'number') return err
  Object.defineProperty(err, 'code', {
    value: PRIMARY_CODES[errcode & 0xff] ?? 'SQLITE_ERROR',
    writable: true,
    configurable: true,
    enumerable: true,
  })
  return err
}

/** Run `fn`; any SQLite error leaves with the mapped `code`. */
function withSqliteCode<T>(fn: () => T): T {
  try {
    return fn()
  } catch (err) {
    throw mapSqliteError(err)
  }
}

class Statement implements SqliteStatement {
  private readonly raw: RawStatement
  constructor(raw: RawStatement) {
    this.raw = raw
  }
  run(...params: unknown[]): SqliteRunResult {
    return withSqliteCode(() => this.raw.run(...params))
  }
  get(...params: unknown[]): unknown {
    return withSqliteCode(() => this.raw.get(...params))
  }
  all(...params: unknown[]): unknown[] {
    return withSqliteCode(() => this.raw.all(...params))
  }
}

/**
 * How long a connection waits for another process's write lock before giving up (better-sqlite3 waits 5000 ms by
 * default, node:sqlite 0; callers rely on the wait before they set their own). The ONE constant: index-db.ts
 * re-exports it as the policy default for the index, so the two can never disagree.
 */
export const DEFAULT_BUSY_TIMEOUT_MS = 5000
// A constant statement: the scanner flags a template string handed to exec(), and the value is a fixed number.
const BUSY_TIMEOUT_SQL = `PRAGMA busy_timeout = ${DEFAULT_BUSY_TIMEOUT_MS}`

/**
 * The filename that opens an EXISTING file read-write and never creates it: a file: URL with mode=rw.
 * WHY: DatabaseSync has no fileMustExist and a plain writable open CREATES the file. An observer (verifyIndexFile, the
 * takeover probe) must never leave an empty database at a mistyped path. SQLite opens `mode=rw` without the create flag,
 * so a missing file fails with errcode 14 and nothing is created, with no check-then-open race.
 * ONE builder, used by the constructor and by the load probe, so the probe exercises exactly the path the callers use.
 */
export function modeRwTarget(file: string): URL {
  const url = nodeUrl.pathToFileURL(file)
  url.searchParams.set('mode', 'rw')
  return url
}

export function makeAdapter(Raw: RawCtor): SqliteCtor {
  return class Db implements SqliteDb {
    private readonly raw: RawDb
    constructor(file: string, opts: SqliteOpenOptions = {}) {
      // Read-only opens use `readOnly`, which never creates either.
      const target: string | URL =
        opts.fileMustExist && !opts.readonly && file !== ':memory:' && file !== '' ? modeRwTarget(file) : file
      // The options argument is omitted, never passed as undefined: DatabaseSync throws "options must be an object" for undefined.
      this.raw = withSqliteCode(() => (opts.readonly ? new Raw(target, { readOnly: true }) : new Raw(target)))
      try {
        // Same default wait as better-sqlite3; the pragma is a connection setting and reads nothing from the file.
        this.exec(BUSY_TIMEOUT_SQL)
      } catch (err) {
        // Close the handle before rethrowing: a constructor that throws leaves the caller no object to close.
        try {
          this.raw.close()
        } catch {
          /* the original error is the one that matters */
        }
        throw err
      }
    }
    exec(sql: string): void {
      withSqliteCode(() => this.raw.exec(sql))
    }
    prepare(sql: string): SqliteStatement {
      return new Statement(withSqliteCode(() => this.raw.prepare(sql)))
    }
    close(): void {
      withSqliteCode(() => this.raw.close())
    }
    // WHY via prepare: DatabaseSync has no pragma(). Rows, or with `simple` the first column of the first row.
    pragma(sql: string, opts?: { simple?: boolean }): unknown {
      const rows = this.prepare(`PRAGMA ${sql}`).all() as Array<Record<string, unknown>>
      if (!opts?.simple) return rows
      return rows[0] === undefined ? undefined : Object.values(rows[0])[0]
    }
    // WHY an explicit BEGIN/COMMIT/ROLLBACK: DatabaseSync has no transaction(). `immediate` takes the write lock up
    // front (callers use it so a conflict surfaces at BEGIN, before any work, as BUSY).
    transaction<A extends unknown[], R>(fn: (...args: A) => R): Tx<A, R> {
      const wrap =
        (begin: string) =>
        (...args: A): R => {
          this.exec(begin) // a failing BEGIN (busy) throws here: nothing was begun, so nothing to roll back
          try {
            const out = fn(...args)
            this.exec('COMMIT')
            return out
          } catch (err) {
            try {
              this.exec('ROLLBACK')
            } catch {
              /* no transaction left to roll back (a failed COMMIT may already have ended it): the original error matters */
            }
            throw err
          }
        }
      return Object.assign(wrap('BEGIN'), { immediate: wrap('BEGIN IMMEDIATE'), deferred: wrap('BEGIN') })
    }
  }
}

/**
 * Prove that this Node's DatabaseSync accepts the mode=rw file: URL that fileMustExist relies on, WITHOUT writing anything.
 * WHY a probe: a Node whose DatabaseSync refuses a URL argument throws an error with NO errcode, which would surface
 * at index-verify and the takeover probe as an unmapped error. Here it is an unavailable engine instead (walk fallback).
 * The path does not exist and is never created: a Node that accepts URL filenames fails the open with errcode 14
 * (SQLITE_CANTOPEN), and that is the SUCCESS outcome. Any error without a numeric errcode, or an open that succeeds
 * (it would then be creating or opening something it should not), is a failure; a handle that opened is closed first.
 * `Raw` is injectable so a test can drive both branches.
 */
export function probeModeRwUrlOpen(Raw: RawCtor): void {
  const missing = nodePath.join(nodeOs.tmpdir(), `3p-sqlite-probe-${process.pid}-${Date.now()}-nonexistent.db`)
  let handle: RawDb
  try {
    handle = new Raw(modeRwTarget(missing))
  } catch (err) {
    const errcode = (err as { errcode?: unknown } | null)?.errcode
    if (typeof errcode === 'number' && (errcode & 0xff) === 14) return
    throw new SqliteUnavailableError(err, 'URL open')
  }
  try {
    handle.close()
  } catch {
    /* the failure below is the one that matters */
  }
  // WHY: a Node that ignored mode=rw just created this file; remove it so the probe leaves nothing behind.
  try {
    nodeFs.rmSync(missing, { force: true })
  } catch {
    /* best effort; the failure below is the one that matters */
  }
  throw new SqliteUnavailableError(new Error('a mode=rw open of a missing file succeeded, so fileMustExist cannot be honoured'), 'URL open')
}

/**
 * Require node:sqlite with the Node 22 ExperimentalWarning dropped.
 * WHY narrow: the CLIs' stderr is part of their output contract and Node 22 prints the warning on the first load.
 * Only an ExperimentalWarning that mentions SQLite is dropped, only while the require runs, and emitWarning is
 * restored in `finally`; every other warning passes through untouched.
 */
function requireNodeSqlite(): { DatabaseSync: RawCtor } {
  const original = process.emitWarning
  process.emitWarning = ((warning: string | Error, ...rest: unknown[]) => {
    const text = typeof warning === 'string' ? warning : (warning?.message ?? '')
    const typeArg = rest[0]
    const type =
      typeof typeArg === 'string'
        ? typeArg
        : typeof typeArg === 'object' && typeArg !== null
          ? (typeArg as { type?: string }).type
          : typeof warning === 'string'
            ? undefined
            : warning?.name
    if (type === 'ExperimentalWarning' && /sqlite/i.test(text)) return
    return (original as (...a: unknown[]) => void).call(process, warning, ...rest)
  }) as typeof process.emitWarning
  try {
    return nodeModule.createRequire(import.meta.url)('node:sqlite') as { DatabaseSync: RawCtor }
  } finally {
    process.emitWarning = original
  }
}

let cachedModule: SqliteCtor | null = null

export function loadSqlite(): SqliteCtor {
  if (cachedModule) return cachedModule
  let check = 'import'
  try {
    const raw = requireNodeSqlite().DatabaseSync
    const ctor = makeAdapter(raw)
    check = 'open'
    const probe = new ctor(':memory:')
    try {
      // WHY FTS5 here: the index schema has an fts5 table. A build of node:sqlite without FTS5 must be an unavailable
      // engine (walk fallback), never reach the index build, where the failed CREATE would read as damage.
      check = 'FTS5'
      probe.exec('CREATE VIRTUAL TABLE temp.fts5_probe USING fts5(a)')
    } finally {
      probe.close()
    }
    probeModeRwUrlOpen(raw)
    cachedModule = ctor
    return ctor
  } catch (err) {
    // SUCCESS-ONLY cache, by choice: only a working constructor is cached, so a failed load is retried on the next
    // call. The probes prove node:sqlite really works; a failure here is an unavailable engine, never index damage
    // (TRDD-65ECACCW), so it leaves as SqliteUnavailableError, which no heal path catches.
    throw err instanceof SqliteUnavailableError ? err : new SqliteUnavailableError(err, check)
  }
}
