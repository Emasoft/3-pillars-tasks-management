/**
 * USER-scope design-root resolver (TRDD-7KY62GNB, plan Step 2.4).
 *
 * Precedence, first match wins:
 *   a. PILLARS_USER_DESIGN_DIR when non-empty: an explicit override, returned even if absent.
 *   b. <home>/.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins/design when it is a
 *      directory: the LEGACY holder of today's USER cards, so (b) keeps them reachable.
 *      WHY it keys on DATA/design and never on the janitor DATA dir itself (TRDD-H4MWHRP0 review of
 *      2a803bc): plan DD6 moves the USER root to <home>/.claude/3-pillars/design and the USER directive is
 *      that nothing 3-pillars stays in the janitor. Keying on DATA put a janitor host's FIRST USER corpus
 *      inside the janitor, and hid any cards already at the DD6 root behind an empty janitor design/.
 *   c. defaultUserDesignRoot(): <home>/.claude/3-pillars/design, the DD6 root for every new USER corpus.
 *
 * WHY: the pillar tools must resolve the USER-scope root without hardcoding the janitor
 * plugin's DATA folder, or they break on a host where the janitor is absent. Nothing here
 * creates a directory (prrdgrep init --scope user creates the rung (c) root, plan DD3).
 */
import fs from 'fs'
import os from 'os'
import path from 'path'

/** Rung (c), the DD6 USER root. Exported so init can tell it from an override without re-spelling the path. */
export function defaultUserDesignRoot(home = os.homedir()): string {
  return path.join(home, '.claude', '3-pillars', 'design')
}

export function userDesignRoot(env: Partial<NodeJS.ProcessEnv> = process.env, home = os.homedir()): string {
  const override = env.PILLARS_USER_DESIGN_DIR
  if (override) return path.resolve(override)
  const janitorDesign = path.join(home, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins', 'design')
  if (fs.existsSync(janitorDesign) && fs.statSync(janitorDesign).isDirectory()) return janitorDesign
  return defaultUserDesignRoot(home)
}
