/**
 * WHO IS WRITING — the CLI's caller identity for a TRDD identity field.
 *
 * The CLI cannot authenticate its caller, so what this returns is a SELF-DECLARATION:
 * trustworthy attribution comes from git authorship. What this module guarantees is narrower
 * and still load-bearing: nothing is ever written that is outside the identity grammar
 * (`parseTrddIdentity`), and a `main-agent@X` identity always names this corpus's project.
 *
 * Order (TRDD-F541RZWA: no registry, no session secret, nothing read outside the corpus):
 *   1. an explicit `--author` / `--approver`, validated against the grammar;
 *   2. `main-agent@<project-id>` when the corpus declares a project-id in its PRRD;
 *   3. otherwise refuse.
 * Never `process.env.USER`: that is the OS login, which leaks the machine's account into a card.
 */

import { parseTrddIdentity, formatTrddIdentity, TRDD_IDENTITY_FORMS } from './trdd-vocabulary'

export type CliIdentityResult =
  | { ok: true; identity: string; source: 'flag' | 'default' }
  | { ok: false; error: string }

/**
 * A `main-agent@X` identity must name THIS corpus's project: the shape alone let a card in
 * project `probe` be signed `main-agent@Other`, and identity fields are write-once — a wrong
 * name is permanent. Returns the refusal text, or null when there is nothing to refuse.
 *
 * WHICH name is the project depends on what the corpus declares:
 *   - a PRRD `project-id:` when it has one (the message names it);
 *   - otherwise the corpus FOLDER name, normalized the same way `prrdgrep init` normalizes it
 *     (`corpusNames`, from lib/pillar/prrd-init.ts: the name, then the older ones that are still accepted). A corpus with no PRRD used to accept any
 *     well-formed `main-agent@X`, so an invented project name was written permanently
 *     (MBRMTQP5, GitHub issue #42).
 * A corpus whose folder name normalizes to nothing has no name to check against, so any
 * well-formed `main-agent@X` is still accepted there: no comparison can decide it.
 */
export function mainAgentProjectMismatch(value: string, projectId: string | null, corpusNames: readonly string[] = []): string | null {
  const id = parseTrddIdentity(value)
  if (!id || id.kind !== 'main-agent') return null
  if (projectId) {
    if (id.projectId === projectId) return null
    return `\`${value}\` names project "${id.projectId}", but this corpus's PRRD project-id is "${projectId}" — use \`main-agent@${projectId}\``
  }
  if (corpusNames.length > 0 && !corpusNames.includes(id.projectId)) {
    return `\`${value}\` names project "${id.projectId}", but this corpus is "${corpusNames[0]}" (no PRRD project-id) — use \`main-agent@${corpusNames[0]}\``
  }
  return null
}

export function resolveCliIdentity(opts: {
  /** The explicit flag value, if the caller passed one. */
  explicit?: string
  /** The flag's name, for the messages (`--author` / `--approver`). */
  flag: string
  /** The corpus's project-id (from its PRRD), or null when it has none. */
  projectId: string | null
  /**
   * The names of the corpus's project folder, normalized (lib/pillar/prrd-init.ts `corpusProjectNames`), its own name first.
   * Used only when `projectId` is null: the no-PRRD rule checks `main-agent@X` against it and
   * derives the default identity from the first. Without any name it still refuses.
   */
  fallbackProjectIds?: readonly string[]
}): CliIdentityResult {
  if (opts.explicit !== undefined) {
    const parsed = parseTrddIdentity(opts.explicit)
    if (!parsed) {
      return {
        ok: false,
        error: `${opts.flag} ${JSON.stringify(opts.explicit)} is not an identity — use ${TRDD_IDENTITY_FORMS}`,
      }
    }
    const mismatch = mainAgentProjectMismatch(opts.explicit, opts.projectId, opts.fallbackProjectIds)
    if (mismatch) return { ok: false, error: `${opts.flag} ${mismatch}` }
    return { ok: true, identity: formatTrddIdentity(parsed), source: 'flag' }
  }
  const derived = opts.projectId ?? opts.fallbackProjectIds?.[0]
  if (!derived) {
    return {
      ok: false,
      error: `no ${opts.flag} given and this corpus has no project-id in its PRRD to derive \`main-agent@<project-id>\` from — pass ${opts.flag} (${TRDD_IDENTITY_FORMS})`,
    }
  }
  return { ok: true, identity: `main-agent@${derived}`, source: 'default' }
}
