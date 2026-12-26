---
name: rebuild-binaries
description: "Use when the user types /3-pillars-tasks-management:rebuild-binaries after a change to src/ of this plugin, or to rebuild, recompile or check the binaries in bin/ (trddgrep, prrdgrep, specgrep, kanbangrep) for this platform. Builds bin/lib/<tool>.mjs from src/ with the plugin's Python build script, or checks that the shipped bundles match src/. Trigger with /3-pillars-tasks-management:rebuild-binaries, or with /3-pillars-tasks-management:rebuild-binaries check for the check alone. Manual only: Claude does not start it on its own."
allowed-tools: Bash(python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py"), Bash(python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py" --check)
disable-model-invocation: true
---

# REBUILD BINARIES

## Overview

The plugin ships its tools prebuilt: `bin/trddgrep`, `bin/prrdgrep`, `bin/specgrep` and `bin/kanbangrep` run the bundles `bin/lib/<tool>.mjs`, so a normal install builds nothing, and neither does a session start: when a bundle is missing or empty, the `plugin-setup` mod names it, says to uninstall the plugin with `--keep-data` and install it again, and names this skill for somebody who changed `src/`. This skill rebuilds those bundles from the shipped `src/` for the current platform, for a user who changed `src/` or wants to recompile, or checks that the shipped bundles still match `src/`. Both run `scripts/build_tools.py`.

## Prerequisites

- Python 3.8 or later on the PATH as `python3`.
- A Node in the range of `engines.node` in the plugin's `package.json` (22 to 26), with npm beside it or on the PATH. The script looks on the PATH, in the usual install folders, in nvm and through fnm.
- Network access on the first run. npm installs the build libraries (esbuild, gray-matter and js-yaml, pinned in `scripts/build-deps/`) into the `build-deps` folder of the plugin's data dir, and installs them again only when that manifest changes. An installed copy finds its data dir from its own path, as the `bin/` launchers do, so nothing is installed into the plugin folder.

## Instructions

Run each command exactly as written; do not add options, and do not append, chain or wrap anything (no ;, &&, |, echo). Only these two commands are pre-approved.

1. If the user asked only for a check, for example by typing `check` after the skill name (it reaches you as `ARGUMENTS: check` at the end of this text), run `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py" --check`. It writes nothing in `bin/lib/`.
2. Otherwise rebuild: run `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py"`, then the check command of step 1, to show that the new bundles match `src/`.
3. Show the user the exit code and the lines the script printed.
4. The script also takes `--node PATH` and `--deps-dir DIR`. They are not pre-approved: suggest one only when an error below names it, and let the user approve that command.

## Output

The lines of the script: the Node it picked and the build-deps folder, the npm install when it runs, then the build or check result. Exit 0: built, or the bundles match a fresh build. Exit 1: the build failed, or the check found a bundle that differs from a fresh build of `src/`. Exit 2: a usage or environment error.

## Error Handling

- Exit 2, "no Node 22-26 found": install a Node in that range (for example `brew install node@22` or `nvm install 22`), or pass `--node PATH`.
- Exit 2, "no npm beside ... or on PATH": install the npm that comes with that Node.
- Exit 2, "npm ci in ... failed": npm could not install the build libraries, often for lack of network; show the npm lines as printed.
- Exit 2, "refusing --deps-dir": the folder is not empty and was not made by this script, so it is never written; pass another folder with `--deps-dir`.
- Exit 2, "another build holds ...": a second build is running on the same build-deps folder; wait for it to finish, then run again.
- Exit 1 from a check run alone: `src/` no longer matches the shipped bundles; rebuild if the change of `src/` is wanted.
- Exit 1 from the rebuild: show the esbuild error lines as printed.

## Examples

Input: `/3-pillars-tasks-management:rebuild-binaries check`

`python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py" --check`

Input: `/3-pillars-tasks-management:rebuild-binaries`, after a change to src/lib/trdd-store.ts

`python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py"`, then `python3 "${CLAUDE_PLUGIN_ROOT}/scripts/build_tools.py" --check`

## Resources

- `scripts/build_tools.py`: the build script; its docstring lists every option and the rule for the build-deps folder.
- `scripts/build-deps/package.json` and `scripts/build-deps/package-lock.json`: the pinned build libraries.
- `scripts/build.mjs` and `scripts/check-bundles.mjs`: the build and the check the script runs.
