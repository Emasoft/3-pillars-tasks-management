/**
 * USER-scope design-root resolver (TRDD-7KY62GNB, plan Step 2.4).
 *
 * Precedence, first match wins:
 *   a. PILLARS_USER_DESIGN_DIR when non-empty: an explicit override, returned even if absent.
 *   b. <home>/.claude/plugins/data/ai-maestro-janitor-ai-maestro-plugins/design when the janitor DATA
 *      dir itself is a directory, whether or not its design/ exists yet: the rule (trdd-design-tasks:
 *      USER root = the janitor DATA dir's design/) names that folder on every janitor host. Keying on
 *      DATA/design instead sent a janitor host with no USER design/ yet to rung (c), so the first USER
 *      PRRD or card (prrdgrep init --scope user) went to the wrong root or was refused (TRDD-H4MWHRP0).
 *   c. <home>/.claude/3-pillars/design: the default for a host with no janitor plugin.
 *
 * WHY: the pillar tools must resolve the USER-scope root without hardcoding the janitor
 * plugin's DATA folder, or they break on a host where the janitor is absent. Nothing here
 * creates a directory.
 */
import fs from 'fs'
import os from 'os'
import path from 'path'

export function userDesignRoot(env: Partial<NodeJS.ProcessEnv> = process.env, home = os.homedir()): string {
  const override = env.PILLARS_USER_DESIGN_DIR
  if (override) return path.resolve(override)
  const janitorData = path.join(home, '.claude', 'plugins', 'data', 'ai-maestro-janitor-ai-maestro-plugins')
  if (fs.existsSync(janitorData) && fs.statSync(janitorData).isDirectory()) return path.join(janitorData, 'design')
  return path.join(home, '.claude', '3-pillars', 'design')
}
