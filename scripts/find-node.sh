#!/usr/bin/env bash
# Sourced (never executed) by bin/{trddgrep,prrdgrep,specgrep} and scripts/uninstall-rules.sh, and by scripts/ensure-deps.sh
# and scripts/install-rules.sh until the plugin-setup mod replaced them (TRDD-P0F9IGRW 5d). ONE picker for all of them
# (TRDD-WSJZJBMS): before, the rules installer and uninstaller had their own copy (find-node18.sh) with a different
# candidate list, so the two drifted.
# pick_node            prints a Node in the native range NATIVE_MIN-NATIVE_MAX (better-sqlite3), preferring the one the
#                      native module is built for (see below); exit 1 if none.
# pick_node MIN [MAX]  prints a Node with MIN <= major (<= MAX when MAX is given; MIN alone = no upper bound), the first
#                      found; no native-module preference (callers that need no better-sqlite3).
# pick_node_abi [...]  same pick and arguments, but prints "<path><TAB><ABI>": the ABI of the picked Node comes from the probe the
#                      picker already ran, so the launchers need no second spawn of it.
# pick_node_native     the native-range pick with no argument; see the WHY comment at its definition.
# THREEP_NODE_CANDIDATES (colon-separated, set even empty) replaces the fixed absolute candidates; a test seam, so the
# "no Node found" path can be exercised on a host that has one of them.
# THREEP_NODE_ABI (bare pick_node only): the ABI (process.versions.modules) better-sqlite3 was built for; the launchers
# pass the $DATA/.node-abi stamp here.

# 22-26: better-sqlite3 12.11.1 (pinned in package.json) ships prebuilds up to Node 26 (ABI 147); measured on Node
# 26.12.1: npm ci + its install script used the v147 prebuild and an in-memory database opened (TRDD-WSJZJBMS).
NATIVE_MIN=22
NATIVE_MAX=26
_PN_ROOT="$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." 2>/dev/null && pwd)"

# WHY a preference, not just "first in range": once 26 entered the range, a host with Node 26 on PATH and a module built
# by Node 22 got the 26 (PATH comes first), so every query lost the index (TRDD-WSJZJBMS regression, caught by
# tests/index-location.test.mjs). In bare mode the picker therefore returns the first in-range Node that matches the
# build: its ABI equals THREEP_NODE_ABI when given, else (dev checkout: <root>/node_modules holds the binary and no stamp
# exists) it loads that binary. Only when none matches does it return the first in-range Node; the launchers ABI check
# then runs trddgrep with --no-index.

# $1 = node binary, $2 = better-sqlite3 dir to load or empty. Prints "MAJOR ABI LOADS" in ONE spawn (LOADS = 1 when $2
# constructed an in-memory db; the binding loads in the constructor, not at require).
_pn_probe() {
	"$1" -p "const v = process.versions, b = process.argv[1]; let l = 0; if (b) try { new (require(b))(\":memory:\").close(); l = 1 } catch {} v.node.split(\".\")[0] + \" \" + v.modules + \" \" + l" "$2" 2>/dev/null
}
# $1 = candidate. Uses _pn_run locals (lo hi want dev first first_abi abi). Returns 0 when $1 is THE answer, its ABI left
# in $abi; records the first in-range candidate and its ABI as the fallback.
_pn_try() {
	local out m ok
	[ -n "$1" ] && [ -x "$1" ] || return 1
	out="$(_pn_probe "$1" "$dev")" || return 1
	read -r m abi ok <<<"$out"
	[ "$m" -ge "$lo" ] 2>/dev/null || return 1
	[ -z "$hi" ] || [ "$m" -le "$hi" ] 2>/dev/null || return 1
	[ -n "$first" ] || {
		first="$1"
		first_abi="$abi"
	}
	if [ -n "$want" ]; then [ "$abi" = "$want" ]; elif [ -n "$dev" ]; then [ "$ok" = 1 ]; fi
}
# Prints "<node path><TAB><ABI>" of the pick. The ABI comes from the probe _pn_try already ran, so a caller that needs it
# (the launchers ABI check) does not spawn the picked Node a second time (TRDD-WSJZJBMS). pick_node runs
# in $(...), a subshell, so a variable could not carry it back: it travels on stdout.
_pn_run() {
	local lo hi want="" dev="" first="" first_abi="" abi="" c v nvm list
	# No argument keeps the native range: package.json scripts and the tests call a bare pick_node.
	if [ $# -eq 0 ]; then
		lo=$NATIVE_MIN
		hi=$NATIVE_MAX
		want="${THREEP_NODE_ABI:-}"
		if [ -z "$want" ] && [ -f "$_PN_ROOT/node_modules/better-sqlite3/build/Release/better_sqlite3.node" ]; then dev="$_PN_ROOT/node_modules/better-sqlite3"; fi
	else
		lo="$1"
		hi="${2:-}"
	fi
	if c="$(command -v node 2>/dev/null)" && _pn_try "$c"; then
		printf "%s\t%s\n" "$c" "$abi"
		return 0
	fi
	list="${THREEP_NODE_CANDIDATES-/opt/homebrew/opt/node@22/bin/node:/opt/homebrew/bin/node:/usr/local/bin/node}"
	# read -a, not a function-wide IFS=: : that would also change how the nvm listing below is split.
	local -a cands=()
	[ -z "$list" ] || IFS=: read -r -a cands <<<"$list"
	# ${a[@]+...}: macOS /bin/bash 3.2 under the launchers set -u calls an empty "${a[@]}" an unbound variable.
	for c in ${cands[@]+"${cands[@]}"}; do
		if _pn_try "$c"; then
			printf "%s\t%s\n" "$c" "$abi"
			return 0
		fi
	done
	nvm="${NVM_DIR:-$HOME/.nvm}/versions/node"
	if [ -d "$nvm" ]; then
		# shellcheck disable=SC2012 # nvm version dirs are plain vX.Y.Z names; newest first
		for v in $(ls "$nvm" 2>/dev/null | sort -t. -k1.2,1nr -k2,2nr -k3,3nr); do
			if _pn_try "$nvm/$v/bin/node"; then
				printf "%s\t%s\n" "$nvm/$v/bin/node" "$abi"
				return 0
			fi
		done
	fi
	if command -v fnm >/dev/null 2>&1; then
		# fnm is asked by major, so the loop needs a top: MAX, or NATIVE_MAX when unbounded (a newer Node on PATH, in the
		# candidates or in nvm is already found above).
		for ((v = ${hi:-$NATIVE_MAX}; v >= lo; v--)); do
			c="$(fnm exec --using="$v" which node 2>/dev/null)" && _pn_try "$c" && {
				printf "%s\t%s\n" "$c" "$abi"
				return 0
			}
		done
	fi
	[ -n "$first" ] && {
		printf "%s\t%s\n" "$first" "$first_abi"
		return 0
	}
	return 1
}
pick_node() {
	local out
	out="$(_pn_run "$@")" || return 1
	printf "%s\n" "${out%%$'\t'*}"
}
pick_node_abi() { _pn_run "$@"; }
# pick_node_native prints the same "<path><TAB><ABI>" as pick_node_abi with no argument: the native range
# (NATIVE_MIN-NATIVE_MAX), preferring the Node the native module is built for. WHY a named zero-argument function
# (TRDD-GNP3YBVA): its callers (bin/{trddgrep,prrdgrep,specgrep}, and scripts/ensure-deps.sh until it was retired)
# want the native range and pass no arguments. Calling pick_node_abi with no arguments reads like a forgotten argument, and once this
# file is sourced shellcheck reports it as SC2119. A function that takes no positional parameters states the intent and
# needs no disable directive. pick_node_abi itself is unchanged.
pick_node_native() { _pn_run; }
