/**
 * USER-scope design-root resolver (TRDD-7KY62GNB, plan Step 2.4).
 *
 * Precedence, first match wins:
 *   a. PILLARS_USER_DESIGN_DIR when non-empty: an explicit override, returned even if absent.
 *   b. defaultUserDesignRoot(): <home>/.claude/3-pillars/design, the DD6 root for every new USER corpus.
 *
 * WHY: the pillar tools must resolve the USER-scope root without depending on a foreign plugin
 * data directory, or they break on a host where that plugin is absent. Nothing here creates a
 * directory (prrdgrep init --scope user creates the rung (b) root, plan DD3).
 */
import os from 'os'
import path from 'path'

/** Rung (b), the DD6 USER root. Exported so init can tell it from an override without re-spelling the path. */
export function defaultUserDesignRoot(home = os.homedir()): string {
  return path.join(home, '.claude', '3-pillars', 'design')
}

export function userDesignRoot(env: Partial<NodeJS.ProcessEnv> = process.env, home = os.homedir()): string {
  const override = env.PILLARS_USER_DESIGN_DIR
  if (override) return path.resolve(override)
  return defaultUserDesignRoot(home)
}
