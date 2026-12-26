#!/usr/bin/env bash
# Sourced (never executed) by bin/{trddgrep,prrdgrep,specgrep,kanbangrep} and scripts/uninstall-rules.sh, and by scripts/ensure-deps.sh
# and scripts/install-rules.sh until the plugin-setup mod replaced them (TRDD-P0F9IGRW 5d). ONE picker for all of them
# (TRDD-WSJZJBMS): before, the rules installer and uninstaller had their own copy (find-node18.sh) with a different
# candidate list, so the two drifted.
# pick_node            prints a Node in the range NATIVE_MIN-NATIVE_MAX, the first found; exit 1 if none.
# pick_node MIN [MAX]  prints a Node with MIN <= major (<= MAX when MAX is given; MIN alone = no upper bound), the first
#                      found.
# pick_node_native     the same pick with no argument; see the WHY comment at its definition.
# THREEP_NODE_CANDIDATES (colon-separated, set even empty) replaces the fixed absolute candidates; a test seam, so the
# "no Node found" path can be exercised on a host that has one of them.

# 22-26: the majors the CLIs are tested on. node:sqlite (the index) needs 22.16 or later; below that the CLIs still run and
# answer from the corpus walk (TRDD-XIVKGKWM), so only the major is checked here.
NATIVE_MIN=22
NATIVE_MAX=26

# $1 = node binary. Prints "MAJOR ABI" in ONE spawn.
_pn_probe() {
	"$1" -p "const v = process.versions; v.node.split(\".\")[0] + \" \" + v.modules" 2>/dev/null
}
# $1 = candidate. Uses _pn_run locals (lo hi). Returns 0 when $1 has a major in range.
_pn_try() {
	local out m
	[ -n "$1" ] && [ -x "$1" ] || return 1
	out="$(_pn_probe "$1")" || return 1
	read -r m _ <<<"$out"
	[ "$m" -ge "$lo" ] 2>/dev/null || return 1
	[ -z "$hi" ] || [ "$m" -le "$hi" ] 2>/dev/null || return 1
}
# Prints the path of the pick. pick_node runs in $(...), a subshell, so a variable could not carry it back: it travels on
# stdout.
_pn_run() {
	local lo hi c v nvm list
	# No argument keeps the native range: package.json scripts and the tests call a bare pick_node.
	if [ $# -eq 0 ]; then
		lo=$NATIVE_MIN
		hi=$NATIVE_MAX
	else
		lo="$1"
		hi="${2:-}"
	fi
	if c="$(command -v node 2>/dev/null)" && _pn_try "$c"; then
		printf "%s\n" "$c"
		return 0
	fi
	list="${THREEP_NODE_CANDIDATES-/opt/homebrew/opt/node@22/bin/node:/opt/homebrew/bin/node:/usr/local/bin/node}"
	# read -a, not a function-wide IFS=: : that would also change how the nvm listing below is split.
	local -a cands=()
	[ -z "$list" ] || IFS=: read -r -a cands <<<"$list"
	# ${a[@]+...}: macOS /bin/bash 3.2 under the launchers set -u calls an empty "${a[@]}" an unbound variable.
	for c in ${cands[@]+"${cands[@]}"}; do
		if _pn_try "$c"; then
			printf "%s\n" "$c"
			return 0
		fi
	done
	nvm="${NVM_DIR:-$HOME/.nvm}/versions/node"
	if [ -d "$nvm" ]; then
		# shellcheck disable=SC2012 # nvm version dirs are plain vX.Y.Z names; newest first
		for v in $(ls "$nvm" 2>/dev/null | sort -t. -k1.2,1nr -k2,2nr -k3,3nr); do
			if _pn_try "$nvm/$v/bin/node"; then
				printf "%s\n" "$nvm/$v/bin/node"
				return 0
			fi
		done
	fi
	if command -v fnm >/dev/null 2>&1; then
		# fnm is asked by major, so the loop needs a top: MAX, or NATIVE_MAX when unbounded (a newer Node on PATH, in the
		# candidates or in nvm is already found above).
		for ((v = ${hi:-$NATIVE_MAX}; v >= lo; v--)); do
			c="$(fnm exec --using="$v" which node 2>/dev/null)" && _pn_try "$c" && {
				printf "%s\n" "$c"
				return 0
			}
		done
	fi
	return 1
}
pick_node() { _pn_run "$@"; }
# pick_node_native prints the same as pick_node with no argument: the native range (NATIVE_MIN-NATIVE_MAX). WHY a named
# zero-argument function (TRDD-GNP3YBVA): its callers (bin/{trddgrep,prrdgrep,specgrep,kanbangrep}) want the native range and pass no
# arguments. Calling pick_node with no arguments reads like a forgotten argument, and once this file is sourced shellcheck
# reports it as SC2119. A function that takes no positional parameters states the intent and needs no disable directive.
pick_node_native() { _pn_run; }
