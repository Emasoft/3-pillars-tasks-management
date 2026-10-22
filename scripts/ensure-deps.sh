#!/usr/bin/env bash
# SessionStart hook: installs the one runtime dependency (better-sqlite3, a native addon) into
# ${CLAUDE_PLUGIN_DATA}, which survives plugin updates. Reinstalls when the node major changes
# (native ABI). Never fails the session: always exits 0 and only warns on stderr.
set -u
ROOT="${CLAUDE_PLUGIN_ROOT:-$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)}"
DATA="${CLAUDE_PLUGIN_DATA:-$ROOT/.deps}"
warn() { echo "3-pillars-tasks-management: $*" >&2; exit 0; }

MAJOR=""; NODE=""
for c in "$(command -v node 2>/dev/null || true)" /opt/homebrew/opt/node@22/bin/node; do
  [ -n "$c" ] && [ -x "$c" ] || continue
  m="$("$c" -p 'process.versions.node.split(".")[0]' 2>/dev/null)" || continue
  if [ "$m" -ge 22 ] 2>/dev/null && [ "$m" -le 25 ] 2>/dev/null; then NODE="$c"; MAJOR="$m"; break; fi
done
[ -n "$MAJOR" ] || warn "no Node 22-25 found; trddgrep falls back to the corpus walk until one is installed"
export PATH="$(dirname "$NODE"):$PATH"
command -v npm >/dev/null 2>&1 || warn "npm not found; cannot install better-sqlite3"

mkdir -p "$DATA" 2>/dev/null || warn "cannot create $DATA"
if [ -f "$DATA/node_modules/better-sqlite3/build/Release/better_sqlite3.node" ] && [ "$(cat "$DATA/.node-major" 2>/dev/null)" = "$MAJOR" ] \
   && [ "$(cat "$DATA/.src-version" 2>/dev/null)" = "$(cksum < "$ROOT/package.json")" ]; then
  exit 0
fi
# The explicit "npm run install" below: better-sqlite3 fetches/compiles its .node binary in an install
# script, and a global ignore-scripts=true (common) leaves it installed but unloadable; an explicit
# run is not a lifecycle script, so it still executes.
# Only the runtime dependency belongs in the data dir: strip devDependencies (esbuild, bundled-in deps).
"$NODE" -e 'const p=JSON.parse(require("fs").readFileSync(process.argv[1]));delete p.devDependencies;delete p.scripts;require("fs").writeFileSync(process.argv[2],JSON.stringify(p,null,2))' "$ROOT/package.json" "$DATA/package.json" \
  || warn "cannot prepare package.json in $DATA"
( cd "$DATA" && npm install --omit=dev --silent >&2 && cd node_modules/better-sqlite3 && npm run install --silent >&2 ) \
  && echo "$MAJOR" > "$DATA/.node-major" && cksum < "$ROOT/package.json" > "$DATA/.src-version" \
  || warn "npm install of better-sqlite3 failed; trddgrep falls back to the corpus walk"
exit 0
