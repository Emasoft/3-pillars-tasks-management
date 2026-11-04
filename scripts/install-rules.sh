#!/usr/bin/env bash
# SessionStart launcher of scripts/install-rules.mjs (TRDD-GPKCJ7PG). WHY a launcher: hooks of one event run in
# parallel, so the installer cannot rely on ensure-deps.sh, and it needs only Node >= 18 (no npm dependency), not the
# 22-25 range find-node.sh enforces for better-sqlite3. When no Node is found, or the installer prints nothing, it
# still prints the hook JSON so the USER sees why the rules were not installed. Always exits 0.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"

ok18() { # $1 = node binary
  local m; m="$("$1" -p "process.versions.node.split(\".\")[0]" 2>/dev/null)" || return 1
  [ "$m" -ge 18 ] 2>/dev/null
}
pick() { # the find-node.sh candidates, without its upper cap
  local c v nvm
  if c="$(command -v node 2>/dev/null)" && ok18 "$c"; then echo "$c"; return 0; fi
  for c in /opt/homebrew/opt/node@22/bin/node /opt/homebrew/bin/node /usr/local/bin/node; do
    if [ -x "$c" ] && ok18 "$c"; then echo "$c"; return 0; fi
  done
  nvm="${NVM_DIR:-$HOME/.nvm}/versions/node"
  if [ -d "$nvm" ]; then
    for v in "$nvm"/*/bin/node; do
      if [ -x "$v" ] && ok18 "$v"; then echo "$v"; return 0; fi
    done
  fi
  if command -v fnm >/dev/null 2>&1; then
    for v in 25 24 23 22 21 20 19 18; do
      c="$(fnm exec --using="$v" which node 2>/dev/null)" && [ -n "$c" ] && ok18 "$c" && { echo "$c"; return 0; }
    done
  fi
  return 1
}

say() { # $1 = message (no double quotes or backslashes in it)
  printf "{\"systemMessage\":\"%s\",\"hookSpecificOutput\":{\"hookEventName\":\"SessionStart\",\"additionalContext\":\"%s\"}}\n" "$1" "$1"
  exit 0
}

NODE="$(pick)" || say "3-pillars-tasks-management rules installer: no Node >= 18 found, so the 3-pillars rules were not installed or updated this session."
OUT="$("$NODE" "$ROOT/scripts/install-rules.mjs" 2>/dev/null)"
RC=$?
[ -n "$OUT" ] || say "3-pillars-tasks-management rules installer: exited $RC without output; the 3-pillars rules were not installed or updated this session."
printf "%s\n" "$OUT"
exit 0
