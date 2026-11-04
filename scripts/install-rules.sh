#!/usr/bin/env bash
# SessionStart launcher of scripts/install-rules.mjs (TRDD-GPKCJ7PG). WHY a launcher: hooks of one event run in
# parallel, so the installer cannot rely on ensure-deps.sh, and it needs only Node >= 18 (no npm dependency), not the
# 22-25 range find-node.sh enforces for better-sqlite3. When no Node is found, or the installer prints nothing, it
# still prints the hook JSON so the USER sees why the rules were not installed. Always exits 0.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

HERE="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# The Node discovery shared with scripts/uninstall-rules.sh. Sourced from beside this launcher, not from ROOT, so a
# CLAUDE_PLUGIN_ROOT without it still reaches say() below.
# shellcheck source=find-node18.sh
. "$HERE/find-node18.sh" 2>/dev/null || pick_node18() { return 1; }

say() { # $1 = message (no double quotes or backslashes in it)
  printf "{\"systemMessage\":\"%s\",\"hookSpecificOutput\":{\"hookEventName\":\"SessionStart\",\"additionalContext\":\"%s\"}}\n" "$1" "$1"
  exit 0
}

NODE="$(pick_node18)" || say "3-pillars-tasks-management rules installer: no Node >= 18 found, so the 3-pillars rules were not installed or updated this session."
OUT="$("$NODE" "$ROOT/scripts/install-rules.mjs" 2>/dev/null)"
RC=$?
[ -n "$OUT" ] || say "3-pillars-tasks-management rules installer: exited $RC without output; the 3-pillars rules were not installed or updated this session."
printf "%s\n" "$OUT"
exit 0
