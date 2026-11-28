#!/usr/bin/env bash
# Launcher of scripts/uninstall-rules.mjs for /3p-uninstall-rules (TRDD-GPKCJ7PG round 2 R4). WHY: the command called
# bare `node`, so a host whose Node only the installer discovery finds (Homebrew keg, nvm, fnm) could install the rules
# but not remove them. The discovery the rules installer had (scripts/install-rules.sh, retired in TRDD-P0F9IGRW 5d):
# the one picker in scripts/find-node.sh, called with MIN 18 and no upper bound (plain Node, no native module;
# TRDD-WSJZJBMS). Passes its arguments
# through and exits with the uninstaller code; prints a plain message and exits 1 when no Node >= 18 is found.
set -u
HERE="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source-path=SCRIPTDIR
# shellcheck source=find-node.sh
. "$HERE/find-node.sh"
if ! NODE="$(pick_node 18)"; then
	echo "3-pillars-tasks-management uninstall: no Node >= 18 found (looked on PATH, in /opt/homebrew/bin and /usr/local/bin, in the node@22 Homebrew keg, in nvm and in fnm), so nothing was removed. Install Node 18 or newer and run /3p-uninstall-rules again."
	exit 1
fi
exec "$NODE" "$HERE/uninstall-rules.mjs" "$@"
