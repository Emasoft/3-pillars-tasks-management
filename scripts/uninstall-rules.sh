#!/usr/bin/env bash
# Launcher of scripts/uninstall-rules.mjs for /3p-uninstall-rules (TRDD-GPKCJ7PG round 2 R4). WHY: the command called
# bare `node`, so a host whose Node only the installer discovery finds (Homebrew keg, nvm, fnm) could install the rules
# but not remove them. Same discovery as scripts/install-rules.sh (scripts/find-node18.sh). Passes its arguments
# through and exits with the uninstaller code; prints a plain message and exits 1 when no Node >= 18 is found.
set -u
HERE="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=find-node18.sh
. "$HERE/find-node18.sh"
if ! NODE="$(pick_node18)"; then
  echo "3-pillars-tasks-management uninstall: no Node >= 18 found (looked on PATH, in /opt/homebrew and /usr/local, in nvm and in fnm), so nothing was removed. Install Node 18 or newer and run /3p-uninstall-rules again."
  exit 1
fi
exec "$NODE" "$HERE/uninstall-rules.mjs" "$@"
