#!/usr/bin/env bash
# Sourced (never executed) by scripts/install-rules.sh and scripts/uninstall-rules.sh (TRDD-GPKCJ7PG round 2 R4).
# One Node discovery for the rules installer and the uninstaller: before, /3p-uninstall-rules called bare `node`, so a
# host whose Node is found only here (Homebrew keg, nvm, fnm) could install the rules but not remove them. Needs Node
# >= 18 only (no npm dependency), not the 22-25 range find-node.sh enforces for better-sqlite3.
# THREEP_NODE_CANDIDATES (colon-separated, set even empty) replaces the fixed absolute candidates; a test seam, so the
# "no Node found" path can be exercised on a host that has one of them.
# Defines pick_node18: prints a Node >= 18 binary path, exit 1 if none.

ok18() { # $1 = node binary
  local m; m="$("$1" -p "process.versions.node.split(\".\")[0]" 2>/dev/null)" || return 1
  [ "$m" -ge 18 ] 2>/dev/null
}
pick_node18() {
  local c v nvm list
  if c="$(command -v node 2>/dev/null)" && ok18 "$c"; then echo "$c"; return 0; fi
  list="${THREEP_NODE_CANDIDATES-/opt/homebrew/opt/node@22/bin/node:/opt/homebrew/bin/node:/usr/local/bin/node}"
  local IFS=:
  for c in $list; do
    if [ -n "$c" ] && [ -x "$c" ] && ok18 "$c"; then echo "$c"; return 0; fi
  done
  unset IFS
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
