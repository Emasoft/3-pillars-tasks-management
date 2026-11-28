#!/usr/bin/env bash
# Called by "npm test" with the picked Node binary as $1, before the build and tests.
# WHY: better-sqlite3 compiles/fetches its .node binding in an install script. A global
# ignore-scripts=true (common) makes "npm ci" install the package without the binding, so the
# tests die with "Could not locate the bindings file". An explicit "npm run install" is not a
# lifecycle script, so it still runs (the deps steps of the plugin-setup mod do the same). It must run under the
# SAME Node that runs the tests: the binding is built for that Node ABI and fails to load on another.
# It never runs "npm install", so the pinned version and the lockfile stay untouched.
set -u
NODE="${1:?usage: ensure-dev-binding.sh <node-binary>}"
ROOT="$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1
check() { "$NODE" -e "new (require(\"better-sqlite3\"))(\":memory:\").close()" >/dev/null 2>&1; }
check && exit 0
echo "better-sqlite3 binding missing or built for another Node ABI; building it with $NODE" >&2
PATH="$(dirname "$NODE"):$PATH"
export PATH
(cd "$ROOT/node_modules/better-sqlite3" && npm run install) >&2 || {
	echo "ensure-dev-binding: npm run install failed in node_modules/better-sqlite3 under $NODE" >&2
	exit 1
}
check && exit 0
echo "ensure-dev-binding: better-sqlite3 still fails to load under $NODE after npm run install" >&2
exit 1
