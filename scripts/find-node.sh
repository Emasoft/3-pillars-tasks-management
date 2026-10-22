#!/usr/bin/env bash
# Sourced (never executed) by bin/{trddgrep,prrdgrep,specgrep} and scripts/ensure-deps.sh.
# One picker for both, so better-sqlite3 is built for the same Node ABI the launcher later runs.
# Defines pick_node: prints a Node 22-25 binary path (better-sqlite3's native ABI range), exit 1 if none.

in_range() { # $1 = node binary
  local m; m="$("$1" -p 'process.versions.node.split(".")[0]' 2>/dev/null)" || return 1
  [ "$m" -ge 22 ] 2>/dev/null && [ "$m" -le 25 ] 2>/dev/null
}
pick_node() {
  local c
  if c="$(command -v node 2>/dev/null)" && in_range "$c"; then echo "$c"; return 0; fi
  if [ -x /opt/homebrew/opt/node@22/bin/node ] && in_range /opt/homebrew/opt/node@22/bin/node; then echo /opt/homebrew/opt/node@22/bin/node; return 0; fi
  local nvm="${NVM_DIR:-$HOME/.nvm}/versions/node" v
  if [ -d "$nvm" ]; then
    # shellcheck disable=SC2012 # nvm version dirs are plain vX.Y.Z names
    for v in $(ls "$nvm" 2>/dev/null | sort -t. -k1.2,1nr -k2,2nr -k3,3nr); do
      if [ -x "$nvm/$v/bin/node" ] && in_range "$nvm/$v/bin/node"; then echo "$nvm/$v/bin/node"; return 0; fi
    done
  fi
  if command -v fnm >/dev/null 2>&1; then
    for v in 25 24 23 22; do
      c="$(fnm exec --using="$v" which node 2>/dev/null)" && [ -n "$c" ] && in_range "$c" && { echo "$c"; return 0; }
    done
  fi
  return 1
}
