#!/usr/bin/env bash
# SessionStart hook: installs the one runtime dependency (better-sqlite3, a native addon) into
# ${CLAUDE_PLUGIN_DATA}, which survives plugin updates. Reinstalls when the Node ABI changes
# (process.versions.modules) or package.json/package-lock.json change. Never fails the session: always exits 0
# and only warns on stderr.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
DATA="${CLAUDE_PLUGIN_DATA:-$ROOT/.deps}"
warn() { echo "3-pillars-tasks-management: $*" >&2; exit 0; }

# shellcheck source-path=SCRIPTDIR
# shellcheck source=find-node.sh
. "$ROOT/scripts/find-node.sh"
# The existing stamp is the preference (TRDD-WSJZJBMS): while the Node that built the module is still installed it is
# picked again, so a session whose PATH now leads to another in-range Node does not rebuild for that one.
picked="$(THREEP_NODE_ABI="$(cat "$DATA/.node-abi" 2>/dev/null)" pick_node_native)" || picked=""
NODE="${picked%%$'\t'*}"
[ -n "$NODE" ] || warn "no Node $NATIVE_MIN-$NATIVE_MAX found; trddgrep falls back to the corpus walk until one is installed"
# The ABI (process.versions.modules), not the major, is what the .node binary is bound to (TRDD-WSJZJBMS). It is
# stamped in $DATA/.node-abi, which bin/* compares with the Node it picked: on a mismatch trddgrep runs --no-index
# instead of loading a binary that cannot load. An install stamped only with the retired .node-major reinstalls once.
ABI="${picked#*$'\t'}" # from the picker's own probe: no second spawn of the picked Node
PATH="$(dirname "$NODE"):$PATH"; export PATH
command -v npm >/dev/null 2>&1 || warn "npm not found; cannot install better-sqlite3"

mkdir -p "$DATA" 2>/dev/null || warn "cannot create $DATA"
stamp() { cat "$ROOT/package.json" "$ROOT/package-lock.json" | cksum; }
up_to_date() {
  [ -f "$DATA/node_modules/better-sqlite3/build/Release/better_sqlite3.node" ] \
    && [ "$(cat "$DATA/.node-abi" 2>/dev/null)" = "$ABI" ] \
    && [ "$(cat "$DATA/.src-version" 2>/dev/null)" = "$(stamp)" ]
}
up_to_date && exit 0

# Concurrent sessions must not run two installs into one node_modules: mkdir is atomic. A lock older
# than 10 minutes belongs to a dead installer and is broken. Wait up to 60 s, then skip (the
# launcher falls back to the corpus walk; the next session retries).
LOCK="$DATA/.install.lock"
waited=0
until mkdir "$LOCK" 2>/dev/null; do
  if [ -n "$(find "$LOCK" -maxdepth 0 -mmin +10 2>/dev/null)" ]; then rmdir "$LOCK" 2>/dev/null; continue; fi
  [ "$waited" -lt 60 ] || warn "another install holds $LOCK for over 60 s; skipping this session"
  sleep 1; waited=$((waited + 1))
done
trap 'rmdir "$LOCK" 2>/dev/null' EXIT
up_to_date && exit 0 # the holder we waited for may have finished the job

# npm ci from the shipped lockfile = the exact reviewed better-sqlite3 version (pinned in package.json).
# devDependencies are skipped by --omit=dev (they are bundled into dist/ at build time).
# The explicit "npm run install" below: better-sqlite3 fetches/compiles its .node binary in an install
# script, and a global ignore-scripts=true (common) leaves it installed but unloadable; an explicit
# run is not a lifecycle script, so it still executes.
cp "$ROOT/package.json" "$ROOT/package-lock.json" "$DATA/" || warn "cannot copy package files into $DATA"
if ( cd "$DATA" && npm ci --omit=dev --silent >&2 && cd node_modules/better-sqlite3 && npm run install --silent >&2 ); then
  echo "$ABI" > "$DATA/.node-abi"; stamp > "$DATA/.src-version"
else
  warn "npm install of better-sqlite3 failed; trddgrep falls back to the corpus walk"
fi
exit 0
