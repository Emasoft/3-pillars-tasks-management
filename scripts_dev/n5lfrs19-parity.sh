#!/usr/bin/env bash
# n5lfrs19-parity.sh <bundle-A> <bundle-B> <out-dir>
# Runs two trddgrep bundles over a COPY of R/design with the same Node, a fresh empty HOME per bundle, NO_COLOR=1 and
# `--design-dir <copy> --no-index`, and compares stdout, stderr and exit code call by call. Exit 0 only if every call is
# `same` and no file or folder of the copy changed (mtime + inode snapshot before/after).
# WHY a copy: the bundles must never touch R/design; the snapshot proves they did not touch the copy either.
# WHY env -i: the same environment for both bundles, no inherited TRDD_DEBUG, CLAUDE_* or HOME.
set -u
if [ $# -ne 3 ]; then echo "usage: $0 <bundle-A> <bundle-B> <out-dir>" >&2; exit 2; fi
A="$1"; B="$2"; OUT="$3"
R="$(cd -P "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
[ -f "$A" ] || { echo "parity: bundle A not found: $A" >&2; exit 2; }
[ -f "$B" ] || { echo "parity: bundle B not found: $B" >&2; exit 2; }
case "$A" in /*) ;; *) echo "parity: bundle A must be an absolute path" >&2; exit 2;; esac
case "$B" in /*) ;; *) echo "parity: bundle B must be an absolute path" >&2; exit 2;; esac
case "$OUT" in /*) ;; *) echo "parity: out-dir must be an absolute path" >&2; exit 2;; esac
if [ -e "$OUT" ] && [ -n "$(find "$OUT" -mindepth 1 -maxdepth 1 2>/dev/null)" ]; then
  echo "parity: out-dir exists and is not empty (nothing is deleted; use a new one): $OUT" >&2; exit 2
fi
NODE="$(command -v node)" || { echo "parity: no node on PATH" >&2; exit 2; }
echo "node=$NODE $("$NODE" -v)"
echo "bundle-A=$A sha256=$(shasum -a 256 "$A" | awk '{print $1}')"
echo "bundle-B=$B sha256=$(shasum -a 256 "$B" | awk '{print $1}')"

KB="$(du -sk "$R/design" | awk '{print $1}')"
if [ "$KB" -gt 4194304 ]; then echo "parity: design/ is $KB KB, above the 4194304 KB cap" >&2; exit 2; fi
mkdir -p "$OUT/homeA" "$OUT/homeB" "$OUT/A" "$OUT/B" "$OUT/cwd" || exit 2
COPY="$OUT/design-copy"
cp -R "$R/design" "$COPY" || { echo "parity: copy failed" >&2; exit 2; }
echo "design-copy=$COPY ($KB KB)"

# /usr/bin/stat by path: the stat first on PATH can be GNU coreutils, whose -f means "file system" and breaks the format.
# An empty snapshot would make before == after vacuously, so it is a hard error.
snap() {
  local o
  o="$(find "$COPY" -exec /usr/bin/stat -f '%m %i %N' {} + | sort -k3)"
  [ -n "$o" ] || { echo "parity: snapshot of the copy is empty" >&2; exit 2; }
  printf '%s\n' "$o"
}
snap > "$OUT/snapshot-before.txt"

# Env shared by every run: the same for both bundles, no inherited TRDD_DEBUG, CLAUDE_* or HOME. `< /dev/null`: the call
# list is read on the loop stdin, and a bundle must not be able to eat it.
run_one() { # label bundle home name args
  local label="$1" bundle="$2" home="$3" name="$4" args="$5" code
  # shellcheck disable=SC2086 # args is a space-separated list of plain words by construction
  ( cd "$OUT/cwd" && env -i PATH="$PATH" HOME="$home" NO_COLOR=1 "$NODE" "$bundle" $args --design-dir "$COPY" --no-index < /dev/null ) > "$OUT/$label/$name.out" 2> "$OUT/$label/$name.err"
  code=$?
  echo "$code" > "$OUT/$label/$name.code"
}

# 5 ids chosen ONCE, and chosen so that why/unblocks walk a real chain (a pick of cards whose blockers are already done
# prints one-line answers and exercises nothing): the 2 biggest root blockers of bundle A's own `roots --limit 0` on the
# copy (their unblocks lists are non-empty), then up to 4 cards per root of the copy that name it in blocked-by or npt
# (their why walks to that root). If fewer than 5 are found the run stops: a thin id set must not pass as parity.
IDS_FILE="$OUT/ids.txt"
: > "$IDS_FILE"
run_one A "$A" "$OUT/homeA" "pick-roots" "roots --limit 0"
# The bundle prints ANSI colour even under NO_COLOR=1 (measured), so the escape codes are stripped before the id is read.
sed -E "s/$(printf '\033')\[[0-9;]*m//g" "$OUT/A/pick-roots.out" | grep -aoE '^  [A-Z0-9]{8} ' | tr -d ' ' | sed -n '1,2p' > "$OUT/root-ids.txt"
add_id() { grep -qx "$1" "$IDS_FILE" || echo "$1" >> "$IDS_FILE"; }
while IFS= read -r rid; do add_id "$rid"; done < "$OUT/root-ids.txt"
while IFS= read -r rid; do
  find "$COPY/tasks" -maxdepth 1 -name 'TRDD-*.md' -type f | sort | while IFS= read -r f; do
    case "$f" in *"-$rid-"*) continue;; esac
    grep -qE "^(blocked-by|npt):.*$rid" "$f" && basename "$f" | sed -E 's/^TRDD-[0-9_+-]+-([A-Z0-9]{8})-.*$/\1/'
  done | sed -n '1,4p' > "$OUT/dependents-$rid.txt"
  while IFS= read -r did; do add_id "$did"; done < "$OUT/dependents-$rid.txt"
done < "$OUT/root-ids.txt"
sed -n '1,5p' "$IDS_FILE" > "$OUT/ids5.txt"; mv "$OUT/ids5.txt" "$IDS_FILE"
if [ "$(grep -ac '' "$IDS_FILE")" -ne 5 ]; then echo "parity: could not pick 5 ids ($(grep -ac '' "$IDS_FILE") found)" >&2; exit 2; fi
echo "ids=$(tr '\n' ' ' < "$IDS_FILE")"

# call list: name|args (the two flags are appended to every call)
CALLS="$OUT/calls.txt"
{
  echo "board|"
  echo "porcelain|--porcelain --limit 0"
  echo "column-todo|--column todo"
  echo "next|next"
  echo "roots|roots"
  while IFS= read -r id; do
    echo "why-$id|why $id"; echo "unblocks-$id|unblocks $id"; echo "show-$id|show $id"
  done < "$IDS_FILE"
  echo "search-kanbangrep|kanbangrep"
  echo "lint|lint"
  echo "validate|validate"
} > "$CALLS"

while IFS='|' read -r name args; do
  run_one A "$A" "$OUT/homeA" "$name" "$args"
  run_one B "$B" "$OUT/homeB" "$name" "$args"
done < "$CALLS"

snap > "$OUT/snapshot-after.txt"
RC=0
if cmp -s "$OUT/snapshot-before.txt" "$OUT/snapshot-after.txt"; then echo "snapshot: unchanged ($(grep -ac '' "$OUT/snapshot-before.txt") entries)"
else echo "snapshot: CHANGED (diff -u $OUT/snapshot-before.txt $OUT/snapshot-after.txt)"; RC=1; fi

N=0; DIFFS=0
while IFS='|' read -r name args; do
  N=$((N + 1)); bad=""
  for ext in out err code; do cmp -s "$OUT/A/$name.$ext" "$OUT/B/$name.$ext" || bad="$bad $ext"; done
  if [ -z "$bad" ]; then echo "same $name (exit $(cat "$OUT/A/$name.code"))"; else echo "DIFF $name ($bad )"; DIFFS=$((DIFFS + 1)); fi
done < "$CALLS"
echo "total: $N calls, $DIFFS different"
[ "$DIFFS" -eq 0 ] || RC=1
exit "$RC"
