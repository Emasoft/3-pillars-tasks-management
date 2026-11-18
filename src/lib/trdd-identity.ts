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
 * A `main-agent@X` identity must name THIS corpus's project when the corpus declares one
 * (its PRRD `project-id:`): the shape alone let a card in project `probe` be signed
 * `main-agent@Other`, and identity fields are write-once — a wrong name is permanent.
 * Returns the refusal text, or null when there is nothing to refuse.
 *
 * With NO PRRD project-id any well-formed `main-agent@X` is accepted: the interim rule
 * for PRRD-less projects is an open point — do not tighten it here unilaterally.
 */
export function mainAgentProjectMismatch(value: string, projectId: string | null): string | null {
  const id = parseTrddIdentity(value)
  if (!id || id.kind !== 'main-agent' || !projectId || id.projectId === projectId) return null
  return `\`${value}\` names project "${id.projectId}", but this corpus's PRRD project-id is "${projectId}" — use \`main-agent@${projectId}\``
}

export function resolveCliIdentity(opts: {
  /** The explicit flag value, if the caller passed one. */
  explicit?: string
  /** The flag's name, for the messages (`--author` / `--approver`). */
  flag: string
  /** The corpus's project-id (from its PRRD), or null when it has none. */
  projectId: string | null
}): CliIdentityResult {
  if (opts.explicit !== undefined) {
    const parsed = parseTrddIdentity(opts.explicit)
    if (!parsed) {
      return {
        ok: false,
        error: `${opts.flag} ${JSON.stringify(opts.explicit)} is not an identity — use ${TRDD_IDENTITY_FORMS}`,
      }
    }
    const mismatch = mainAgentProjectMismatch(opts.explicit, opts.projectId)
    if (mismatch) return { ok: false, error: `${opts.flag} ${mismatch}` }
    return { ok: true, identity: formatTrddIdentity(parsed), source: 'flag' }
  }
  if (!opts.projectId) {
    return {
      ok: false,
      error: `no ${opts.flag} given and this corpus has no project-id in its PRRD to derive \`main-agent@<project-id>\` from — pass ${opts.flag} (${TRDD_IDENTITY_FORMS})`,
    }
  }
  return { ok: true, identity: `main-agent@${opts.projectId}`, source: 'default' }
}
