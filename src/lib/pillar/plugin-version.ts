/**
 * The `--version` line of trddgrep, prrdgrep, specgrep and kanbangrep — a FROZEN machine contract (TRDD-E5TV4T47).
 *
 * The ai-maestro-janitor calls this plugin trddgrep by an explicit path and checks `--version` names this plugin
 * before trusting it, so the line is exactly `3-pillars-tasks-management <version>`, one line, exit 0.
 * `__PLUGIN_VERSION__` is substituted by esbuild (scripts/build.mjs `define`) from .claude-plugin/plugin.json at
 * BUILD time: an installed bundle answers with no plugin.json lookup. Run unbundled, the name is undefined and this
 * throws (exit 2 through the caller) — never a guessed version.
 */
declare const __PLUGIN_VERSION__: string

export const PLUGIN_NAME = '3-pillars-tasks-management'

export function versionLine(): string {
  return `${PLUGIN_NAME} ${__PLUGIN_VERSION__}`
}
