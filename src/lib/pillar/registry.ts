/**
 * The host corpus registry (TRDD-3Z8RW9PB, plan DD12 / 3P-CPY-05).
 *
 * <home>/.claude/3-pillars/corpora.json lists every corpus root the tools have opened, keyed by realpath.
 * It is a CACHE (deleting it loses only the copy-discovery list), so a failure to read or write it is a
 * warning, never a failed command.
 *
 * WRITE DISCIPLINE (supervisor rulings over the 'last-seen' wording of 3P-CPY-05 and over DD12's write-verb marking):
 *  - a corpus is APPENDED the first time a non-env verb sees it, only when it passes the corpus test (DD2/DD3), its
 *    realpath is outside realpath(os.tmpdir()) and realpath('/tmp'), and it is in no *_dev folder below a Git work tree;
 *    there is NO last-seen field;
 *  - ONLY `index-verify` marks a vanished corpus `missing` or clears the mark; it is never dropped, and the one
 *    warning is printed at the transition into missing. Every other verb, env included, writes nothing else.
 *
 * Every write goes through updateJson: cross-process lock, tmp + rename, and no write at all when nothing changed.
 * No @/ imports: plain Node scripts load this file.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'
import { readJson, updateJson } from '../json-io'
import { isCorpusRoot } from './index-decision'
import { scopeOfDesignDir, type CorpusScope } from './kinds'

export interface RegistryEntry {
  /** The corpus root as typed (resolved, not realpath'd): the LOCAL index slug derives from it (DD14). */
  path: string
  scope: CorpusScope
  firstSeen: string
  /** ISO time a write verb or index-verify found the root gone. Never cleared by a read; never dropped. */
  missing?: string
}

export type RegistryRead =
  | { ok: true; corpora: Record<string, RegistryEntry> }
  | { ok: false; error: string }

export function registryPath(home: string = os.homedir()): string {
  return path.join(home, '.claude', '3-pillars', 'corpora.json')
}

export async function readRegistry(home: string = os.homedir()): Promise<RegistryRead> {
  const r = await readJson(registryPath(home))
  if (r.ok) return { ok: true, corpora: (r.data.corpora ?? {}) as Record<string, RegistryEntry> }
  if (r.reason === 'missing') return { ok: true, corpora: {} }
  return { ok: false, error: r.error ?? 'unreadable' }
}

/** realpath of the temp roots; a corpus under one is a fixture or scratch copy, never a host corpus worth listing. */
function underTempRoot(key: string): boolean {
  return [os.tmpdir(), '/tmp'].some((t) => {
    let root = path.resolve(t)
    try {
      root = fs.realpathSync(root)
    } catch {
      /* an absent temp root cannot contain the corpus */
    }
    return key === root || key.startsWith(root.endsWith(path.sep) ? root : root + path.sep)
  })
}

/** Is the corpus inside a `*_dev` folder below a Git work tree? WHY (TRDD-44VKC4GW): those are the gitignored scratch
 *  folders where agents put probe corpora, and every verb run on one registered it for good. Exported for the readers of the
 *  list, which holds the entries of older versions until `index-verify --prune` (TRDD-16S4BFQT). A work tree that only has
 *  such a name itself does not count: the `.git` must be above the `*_dev` folder. */
export function inScratchDevFolder(key: string): boolean {
  let devBelow = false
  for (let dir = key; ; dir = path.dirname(dir)) {
    if (devBelow && fs.existsSync(path.join(dir, '.git'))) return true
    if (path.basename(dir).endsWith('_dev')) devBelow = true
    if (dir === path.dirname(dir)) return false
  }
}

/**
 * Called once per invocation of every verb except env and help, after the corpus at `designDir` is known to exist.
 * Throws only what updateJson throws (lock timeout, unwritable dir, corrupt file); the caller turns that into one warning.
 *  'first-sight' - append this corpus when it is new, passes the corpus test (DD2/DD3) and lies outside the temp roots and
 *                  the scratch *_dev folders.
 *                  Writes nothing otherwise: no missing mark, no clear, no output about vanished corpora.
 *  'verify'      - (index-verify only) first-sight, then mark vanished corpora `missing` and clear the mark of one whose root
 *                  returned. Returns ONE warning per corpus marked in this call (the transition into missing), so a
 *                  corpus that stays missing is never announced twice.
 */
export async function observeCorpus(
  designDir: string,
  mode: 'first-sight' | 'verify',
  env: Partial<NodeJS.ProcessEnv> = process.env,
  home: string = os.homedir(),
): Promise<string[]> {
  const key = corpusIdentity(designDir)
  const cur = await readRegistry(home)
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`)
  const append = !(key in cur.corpora) && isCorpusRoot(designDir) && !underTempRoot(key) && !inScratchDevFolder(key)
  const flips = (corpora: Record<string, RegistryEntry>) =>
    mode === 'verify' ? Object.entries(corpora).filter(([k, e]) => fs.existsSync(k) === Boolean(e.missing)) : []
  if (!append && flips(cur.corpora).length === 0) return []
  const scope = scopeOfDesignDir(designDir, env, home)
  const warnings: string[] = []
  await updateJson(registryPath(home), (data) => {
    warnings.length = 0
    const corpora = (data.corpora ??= {}) as Record<string, RegistryEntry>
    data.version = 1
    if (append) corpora[key] ??= { path: path.resolve(designDir), scope, firstSeen: new Date().toISOString() }
    for (const [k, e] of flips(corpora)) {
      if (e.missing) delete e.missing
      else {
        e.missing = new Date().toISOString()
        warnings.push(`registry corpus ${k} no longer exists; marked missing (it stays listed)`)
      }
    }
  }, { createIfMissing: true })
  return warnings
}

export function registrySummary(corpora: Record<string, RegistryEntry>): { total: number; missing: number } {
  const all = Object.values(corpora)
  return { total: all.length, missing: all.filter((e) => e.missing).length }
}

/**
 * Drop the registry entries that can never be a host corpus again, and clear a stale mark (#40, TRDD-CY4QWRLD).
 *
 * WHY: the registry keeps every corpus it has ever opened, and observeCorpus only MARKS a vanished one `missing`
 * (one warning at the transition) and clears the mark if it returns - nothing ever deletes an entry, so a temp
 * corpus made by a test run with a fake HOME stays listed forever (15 stale '3p-sqlite-pkg-*' entries on this
 * host). This is the one deletion path, and it is opt-in behind `index-verify --prune` so no verb drops an entry
 * behind the operator's back.
 *
 * Deletes an entry when its `missing` mark is set AND its path is still absent, or when it lives under a temp root or in a
 * scratch *_dev folder (a fixture or scratch copy is never a host corpus, marked or not - the rule observeCorpus appends by).
 * Clears the `missing` mark of an entry whose path exists again rather than deleting a corpus that came back.
 * Returns the pruned keys, sorted, so the caller can report a count.
 */
export async function pruneMissingFromRegistry(home: string = os.homedir()): Promise<string[]> {
  const cur = await readRegistry(home)
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`)
  const pruned: string[] = []
  const doomed = (k: string, e: RegistryEntry) => underTempRoot(k) || inScratchDevFolder(k) || (Boolean(e.missing) && !fs.existsSync(k))
  const clearable = (k: string, e: RegistryEntry) => Boolean(e.missing) && fs.existsSync(k)
  // Nothing to drop and nothing to clear: return BEFORE updateJson, so a prune on a clean or absent registry
  // writes nothing at all (updateJson would otherwise create the file, lock and backup included, for no change).
  if (Object.entries(cur.corpora).every(([k, e]) => !doomed(k, e) && !clearable(k, e))) return []
  await updateJson(registryPath(home), (data) => {
    pruned.length = 0
    const corpora = (data.corpora ??= {}) as Record<string, RegistryEntry>
    data.version = 1
    for (const [k, e] of Object.entries(corpora)) {
      if (doomed(k, e)) {
        delete corpora[k]
        pruned.push(k)
      } else if (clearable(k, e)) delete e.missing
    }
  }, { createIfMissing: true })
  return pruned.sort()
}
