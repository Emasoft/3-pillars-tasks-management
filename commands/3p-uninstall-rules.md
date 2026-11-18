---
description: Remove the 3-pillars rules and references this plugin installed. Run it BEFORE /plugin uninstall.
allowed-tools: Bash(bash:*)
---

Run this command BEFORE `/plugin uninstall 3-pillars-tasks-management`. The uninstall deletes the plugin DATA dir (where the references live and the rules point), and no hook of this plugin runs after it, so the rules it installed in `~/.claude/rules/` would stay behind.

Run exactly this, with the Bash tool, and show its whole output to the user:

```bash
bash "${CLAUDE_PLUGIN_ROOT}/scripts/uninstall-rules.sh"
```

If `CLAUDE_PLUGIN_DATA` is set in your environment, append `--data-dir "$CLAUDE_PLUGIN_DATA"`. The launcher finds Node 18 or newer the same way the rules installer does (PATH, Homebrew, /usr/local, nvm, fnm); when it finds none it says so, removes nothing and exits 1.

What it does: it removes only files whose first line is the `3-pillars-tasks-management:installed-rule` marker, in `~/.claude/rules/` (`$CLAUDE_CONFIG_DIR/rules/` when that variable is set) and in the `rules-reference/` folder of each DATA dir it finds. It finds them from `--data-dir`, from `CLAUDE_PLUGIN_DATA`, from the DATA dirs the marked rules name, and in every `<config dir>/plugins/data/3-pillars-tasks-management-*` folder. Rules go before references. A copy the user edited (its body no longer matches the hash in its marker, or its marker carries no hash) is first saved as `<name>.bak-<timestamp>` next to it, and removed only after that backup reads back byte-identical. From each of those DATA dirs it also removes the `bin/` tool shims carrying the `3-pillars-tasks-management:data-bin-shim` marker, with no backup; any other file in `bin/` stays. It never touches `governance-trdd-kanban.md`, `trdd-read-whole-card.md` or `governance-trdd-kanban-full.md` (decision D7 is open), and never a file that carries no marker of this plugin.
What it prints: one line per file, `removed <path>`, `removed <path> (edited; saved first to <backup>)` or `KEPT <path>: <reason>`; `no file carrying the 3-pillars-tasks-management marker was found; nothing removed` when it found nothing; and a last line saying the three D7 files are never touched. Exit 1 means at least one file was KEPT, or the `plugins/data` folder or a DATA `bin/` folder could not be listed (it prints `could not list <dir> (<code>); ...`). An unreadable `rules/` or `rules-reference/` folder, or an unreadable marked file, is skipped with no line and does not set exit 1 (TRDD-3I061UTB).
It runs no presence test and reads neither `installed_plugins.json` nor `settings.json`: apart from the three D7 files and any file reported KEPT, the files carrying this plugin marker are removed whether or not the plugin is installed.
