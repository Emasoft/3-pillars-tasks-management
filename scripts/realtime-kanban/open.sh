#!/usr/bin/env bash
# Launcher of the realtime kanban page: finds a Node the same way the CLIs do, then runs open.mjs.
set -u
dir="$(cd -P "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# shellcheck source-path=SCRIPTDIR
# shellcheck source=../find-node.sh disable=SC1091
. "$dir/../find-node.sh"
NODE="$(pick_node_native)" || {
	# A program that asked for JSON reads stdout only (TRDD-DNFV62OL).
	case " $* " in *" --json "*) printf '{"v":1,"state":"failed","message":"needs Node %s-%s; none found."}\n' "$NATIVE_MIN" "$NATIVE_MAX" ;; esac
	echo "show-realtime-kanban: needs Node $NATIVE_MIN-$NATIVE_MAX; none found. Install one, e.g. 'brew install node@22'." >&2
	exit 2
}
exec "$NODE" "$dir/open.mjs" "$@"
