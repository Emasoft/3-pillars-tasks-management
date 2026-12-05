#!/bin/sh
# Formatting + lint gate for the kanbangrep crate (TRDD-568JG6ZJ).
#
# Why the cwd matters: rustup resolves the active toolchain by walking up from
# the CURRENT working directory for a rust-toolchain.toml. Running cargo from
# the repo root would therefore ignore the crate pin at
# native/kanbangrep/rust-toolchain.toml (channel 1.97) and use whatever
# toolchain this machine defaults to instead. So we resolve this script's own
# directory from $0 (making it work from any cwd) and step into the crate.
#
# Why the pin is checked explicitly: an exported RUSTUP_TOOLCHAIN or a
# default-installed bare cargo can each outrank a rust-toolchain.toml. So after
# unsetting RUSTUP_TOOLCHAIN we ASK rustup which toolchain this crate directory
# selects, fail unless the override source is EXACTLY this crate rust-toolchain.toml,
# and then run cargo through `rustup run <selected name>` so no bare `cargo` on
# PATH can slip in a different toolchain. We do NOT hardcode the channel here:
# the selected name comes from rustup itself, so it never drifts from the pin.
set -eu

script_dir=$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd -P) || exit 1
cd "$script_dir/../native/kanbangrep" || exit 1
crate_dir=$(pwd -P)
pin_path="$crate_dir/rust-toolchain.toml"

# An exported RUSTUP_TOOLCHAIN (wrapper, CI, shell profile) outranks a
# rust-toolchain.toml override; unset it so the crate pin wins.
unset RUSTUP_TOOLCHAIN

# rustup prints "<name> (overridden by '<pin path>')" when this crate pin
# applies, or "<name> (default)" when it does not.
active=$(rustup show active-toolchain)
expected="(overridden by '$pin_path')"

case "$active" in
*"$expected"*) ;;
*)
printf "check-kanbangrep: crate toolchain override not applied\n  rustup said: %s\n  expected override of: %s\n" "$active" "$pin_path" >&2
exit 1
;;
esac

# The selected toolchain name is the text before the first space.
toolchain=${active%% *}
if [ -z "$toolchain" ]; then
printf "check-kanbangrep: could not read a toolchain name from: %s\n" "$active" >&2
exit 1
fi

# Run through the toolchain rustup just confirmed, never a bare cargo.
rustup run "$toolchain" cargo fmt --check
rustup run "$toolchain" cargo clippy --locked --all-targets -- -D warnings
