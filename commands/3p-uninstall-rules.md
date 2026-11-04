---
description: Remove the 3-pillars rules and references this plugin installed. Run it BEFORE /plugin uninstall.
allowed-tools: Bash(node:*)
---

Run this command BEFORE `/plugin uninstall 3-pillars-tasks-management`. The uninstall deletes the plugin DATA dir (where the references live and the rules point), and no hook of this plugin runs after it, so the rules it installed in `~/.claude/rules/` would stay behind.

Run exactly this, with the Bash tool, and show its whole output to the user:

```bash
node "${CLAUDE_PLUGIN_ROOT}/scripts/uninstall-rules.mjs"
```

If `CLAUDE_PLUGIN_DATA` is set in your environment, append `--data-dir "$CLAUDE_PLUGIN_DATA"`. It needs Node 18 or newer.

What it does: it removes only files whose first line is the `3-pillars-tasks-management:installed-rule` marker, in `~/.claude/rules/` and in the `rules-reference/` folder of every DATA dir those rules name. A copy the user edited (its body no longer matches the hash in its marker) is first saved as `<name>.bak-<timestamp>` next to it, and removed only after that backup reads back byte-identical. It never touches `governance-trdd-kanban.md`, `trdd-read-whole-card.md` or `governance-trdd-kanban-full.md` (decision D7 is open). Exit 1 means at least one file was KEPT; the output says which and why.
