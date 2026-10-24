/**
 * The host corpus registry (TRDD-3Z8RW9PB, plan DD12 / 3P-CPY-05).
 *
 * <home>/.claude/3-pillars/corpora.json lists every corpus root the tools have opened, keyed by realpath.
 * It is a CACHE (deleting it loses only the copy-discovery list), so a failure to read or write it is a
 * warning, never a failed command.
 *
 * WRITE DISCIPLINE (DD12 wins over the 'appended on each invocation (last-seen)' wording of 3P-CPY-05):
 *  - the ONLY read-path write is the first-time append of a corpus; steady state is read-only, which is why
 *    there is NO last-seen field (it would turn every read into a write);
 *  - a corpus whose root vanished is marked `missing` lazily, ONLY by a write verb or index-verify, and is never
 *    dropped; a read verb reports it on stderr and writes nothing.
 * Every write goes through updateJson: cross-process lock, tmp + rename, and no write at all when nothing changed.
 * No @/ imports: plain Node scripts load this file.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'
import { corpusIdentity } from '../corpus-identity'
import { readJson, updateJson } from '../json-io'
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

/**
 * Called once per invocation, after the corpus at `designDir` is known to exist. Returns stderr warnings; throws
 * nothing a caller must handle except what updateJson throws (lock timeout, unwritable dir, corrupt file), which the
 * caller turns into a single warning.
 *  'read'  - append this corpus if new; report (never mark) registry corpora whose root is gone.
 *  'write' - append, then mark vanished corpora missing and clear the mark on one that came back.
 */
export async function observeCorpus(
  designDir: string,
  mode: 'read' | 'write',
  env: Partial<NodeJS.ProcessEnv> = process.env,
  home: string = os.homedir(),
): Promise<string[]> {
  const warnings: string[] = []
  const key = corpusIdentity(designDir)
  const cur = await readRegistry(home)
  if (!cur.ok) throw new Error(`${registryPath(home)} does not parse (${cur.error}); not touching it`)
  const isNew = !(key in cur.corpora)
  if (mode === 'read') {
    for (const [k, e] of Object.entries(cur.corpora)) {
      if (!e.missing && !fs.existsSync(k)) warnings.push(`registry corpus ${k} no longer exists (a write verb or index-verify marks it missing)`)
    }
    if (!isNew) return warnings
  }
  const scope = scopeOfDesignDir(designDir, env, home)
  await updateJson(registryPath(home), (data) => {
    const corpora = (data.corpora ??= {}) as Record<string, RegistryEntry>
    data.version = 1
    corpora[key] ??= { path: path.resolve(designDir), scope, firstSeen: new Date().toISOString() }
    if (mode === 'write') {
      for (const [k, e] of Object.entries(corpora)) {
        const here = fs.existsSync(k)
        if (!here && !e.missing) e.missing = new Date().toISOString()
        else if (here && e.missing) delete e.missing
      }
    }
  }, { createIfMissing: true })
  return warnings
}

export function registrySummary(corpora: Record<string, RegistryEntry>): { total: number; missing: number } {
  const all = Object.values(corpora)
  return { total: all.length, missing: all.filter((e) => e.missing).length }
}
