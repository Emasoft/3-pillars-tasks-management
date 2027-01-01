# Recipe for running a mod test file, to be copied into every brief that asks for mod tests

Source of the two corrections below: TRDD-35NF7IIW (a temporary folder of its own) and TRDD-N4G7N02D (what a test file may import). The script `scripts_dev/hooks-test-one.sh` of the main session follows this recipe.

## What a mod test file may use

A test file of a mod imports only its own files by relative path, and `claude-code`. The test kit refuses anything else, `node:fs` included, with the message "a hooks module imports its own files by relative path and "claude-code", nothing else". So a brief never asks for tests on "real files in a temporary folder". It asks for tests on an in-memory world of the test kit (the helper files of `hooks/tests` build one).

## How one test file is run alone

`ST` is a fresh staged copy under `tests_dev/`, `OUT` a file under `reports_dev/`. The staged copy holds the plugin manifest, the files of `hooks/` without any `*.test.ts`, a `hooks/hooks.json` with the `modules` line, and the one test file under test.

```bash
mkdir -p "$ST/home/.claude" "$ST/tmp"
env -i PATH="$PATH" HOME="$ST/home" TMPDIR="$ST/tmp" CLAUDE_CONFIG_DIR="$ST/home/.claude" DISABLE_AUTOUPDATER=1 claude plugin test "$ST" > "$OUT" 2>&1; echo "exit=$?"
```

Why `TMPDIR`: `env -i` drops it, and without it the runner falls back to the default temporary folder of the machine, where nothing lists what a run left behind. Why the throwaway `HOME`: no write reaches the real `~/.claude`. Why a staged copy: `hooks/hooks.json` of the repository gets no `modules` line until the USER says so.
