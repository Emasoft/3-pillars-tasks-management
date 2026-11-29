/**
 * Lazy loader for the native `better-sqlite3`.
 *
 * WHY (TRDD-65ECACCW): a static `import Database from 'better-sqlite3'` is hoisted by esbuild
 * (`--external:better-sqlite3`), so a MISSING PACKAGE crashed every entry point at load with no walk
 * fallback. And better-sqlite3 loads its native binding in the CONSTRUCTOR, not at require, so a missing
 * binary surfaced inside `openIndex`'s self-heal `try`, which read it as damage: it logged a heal and
 * DELETED a healthy index. A load failure is not damage. One probe construction here is what detects a
 * missing binary, and it fails as `SqliteUnavailableError`, which no heal path catches.
 */
// Default import + member access, NOT `import { createRequire }`: the standard esbuild banner for the pillar bundles
// declares `const require = createRequire(...)` itself, and a named `createRequire` binding collides with it
// (SyntaxError: Identifier 'createRequire' has already been declared).
import nodeFs from 'node:fs'
import nodeModule from 'node:module'
import nodePath from 'node:path'
import type Database from 'better-sqlite3'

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

/** Thrown when the native binding cannot load; never index damage, so no heal path catches it. */
export class SqliteUnavailableError extends Error {
  readonly code = 'sqlite-unavailable'
  constructor(cause: unknown) {
    // Message only is summarised/redacted (see summarizeLoadFailure); the full cause stays on `this.cause`.
    const why = summarizeLoadFailure(cause instanceof Error ? cause.message : String(cause))
    super(
      `better-sqlite3 is unavailable (${why}) — the index needs it: native build, Node 22-26; the corpus is unaffected`,
      { cause },
    )
    this.name = 'SqliteUnavailableError'
  }
}

type SqliteCtor = typeof Database

let cachedModule: SqliteCtor | null = null
let override: (() => SqliteCtor) | null | undefined

/** Test seam: make `loadSqlite` use `fn` (e.g. one that throws); `null` restores the real loader. */
export function _setSqliteLoaderForTesting(fn: (() => SqliteCtor) | null): void {
  override = fn
}

export function loadSqlite(): SqliteCtor {
  if (override) {
    try {
      return override()
    } catch (err) {
      throw err instanceof SqliteUnavailableError ? err : new SqliteUnavailableError(err)
    }
  }
  if (cachedModule) return cachedModule
  try {
    const ctor = requireSqlite()
    new ctor(':memory:').close()
    cachedModule = ctor
    return ctor
  } catch (err) {
    // SUCCESS-ONLY cache, by choice: only a working constructor is cached. Failure cases:
    //  - missing PACKAGE: createRequire throws and nothing is cached, so the next call retries; a later install is
    //    picked up without a restart.
    //  - missing BINARY: read from better-sqlite3 lib/database.js:48 (NOT reproduced): DEFAULT_ADDON is assigned only
    //    when require('bindings') succeeds (`DEFAULT_ADDON || (DEFAULT_ADDON = require('bindings')(...))`), so the probe
    //    retries the addon load on every call and a rebuilt binary is picked up without a restart.
    //  - ABI-MISMATCHED binary: whether a re-dlopen after a rebuild succeeds in the same process is unverified;
    //    restart the process after rebuilding.
    // requireSqlite throws SqliteUnavailableError itself for a data folder with no better-sqlite3; wrapping it again nested the message twice.
    throw err instanceof SqliteUnavailableError ? err : new SqliteUnavailableError(err)
  }
}

/**
 * Resolve the better-sqlite3 module (not yet probed).
 * WHY (TRDD-TC6JUP7D): Claude Code's automatic `npm` install of a marketplace plugin puts an UNBUILT better-sqlite3
 * (--ignore-scripts, no build/ folder) in `<cache>/<version>/node_modules`, and Node resolution searches parent
 * node_modules folders BEFORE NODE_PATH, so `createRequire(import.meta.url)` always found that copy and never the one the
 * setup mod builds in the plugin data folder. The docs (plugins/loading.md, "Node.js package dependencies") say the automatic
 * install cannot be turned off or moved. The launchers therefore export THREEP_DEPS_DIR (the plugin data folder) and
 * this resolves from THERE, accepting only a path inside `<dir>/node_modules/`: the copy next to the bundle can never load.
 * THREEP_DEPS_DIR unset or empty = dev checkout: resolve from the bundle, as before.
 */
function requireSqlite(): SqliteCtor {
  const dir = process.env.THREEP_DEPS_DIR
  if (typeof dir !== 'string' || dir === '') return nodeModule.createRequire(import.meta.url)('better-sqlite3') as SqliteCtor
  const req = nodeModule.createRequire(nodePath.join(dir, 'package.json'))
  // Node resolves symlinks, so a data folder reached through one resolves to its real path: compare against the real path too.
  const modules = [nodePath.join(dir, 'node_modules')]
  try {
    modules.push(nodeFs.realpathSync(modules[0]))
  } catch {
    // no node_modules folder at all: nothing can resolve inside it, the check below throws.
  }
  let resolved: string | null = null
  try {
    resolved = req.resolve('better-sqlite3')
  } catch {
    resolved = null
  }
  const found = resolved
  if (found === null || !modules.some((m) => found.startsWith(m + nodePath.sep))) {
    // The folder is the last path segment on purpose: summarizeLoadFailure keeps only the last segment of a path, and resolve() drops a trailing "/" that would leave it empty (TRDD-TC6JUP7D).
    throw new SqliteUnavailableError(
      new Error(`better-sqlite3 is not installed in the plugin data folder ${nodePath.resolve(dir)} (no node_modules/better-sqlite3 there); the next session start installs it`),
    )
  }
  return req(found) as SqliteCtor
}
