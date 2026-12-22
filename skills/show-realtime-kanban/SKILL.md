---
name: show-realtime-kanban
description: "Use when the user types /3-pillars-tasks-management:show-realtime-kanban (or /show-realtime-kanban) to open the realtime kanban page: one read-only HTML page in the browser that shows the TRDD cards of every running Claude Code session and moves each card from column to column as it changes. Starts the page's local helper when none is running, or reuses the running one. Manual only: Claude does not start it on its own."
allowed-tools: Bash(bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach)
disable-model-invocation: true
---

# SHOW REALTIME KANBAN

## Overview

Opens one HTML page with the board of every Claude Code session that is running on this machine with this plugin. In each session the plugin's `kanban-live` mod watches the TRDD folders of its project (the project's `design/` and its LOCAL cards) and reports each change to a small helper on `127.0.0.1`. The page draws what the helper receives, so a card glides to its new column about two seconds after its file changes.

The page is for watching only: nothing on it can be clicked or changed. It has no size limit; the browser's own scrollbars reach every column and every card.

## Prerequisites

- Node 22 to 26. The launcher looks on the PATH, in the usual install folders, in nvm and through fnm.
- A web browser on the machine that runs Claude Code.
- Sessions that started before this plugin version was installed report only after `/reload-plugins` or a restart.

## Instructions

1. Run this command exactly as written, in the foreground. Do not add options, and do not append, chain or wrap anything (no ;, &&, |, echo). Only this command is pre-approved.

   `bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach`

2. Show the user the lines it printed: the page address and the sessions that report.
3. If it exited with an error, follow Error Handling. Do not start the helper in another way.

`--detach` tells process-cleaning hooks that the helper is meant to outlive the command. The helper stops by itself 10 minutes after the last page is closed.

## Output

The address of the page, the number of sessions that report, and their projects. The address works once, for the browser that opens it. To open the page again, run the skill again. Exit 0: the page is open, or its address is printed because no browser could be started. Exit 1: the helper did not start. Exit 2: no usable Node.

## Error Handling

- Exit 2: install a Node in the range, for example with `brew install node@22` or `nvm install 22`, then run the skill again.
- Exit 1: show the printed lines to the user, then run the skill once more; a helper that was just stopping may have been in the way.
- No session reports: the reporting is switched off (`/pillars-switches`, mod `kanban-live`), or the session started before the plugin was updated. Suggest `/reload-plugins`.
- The page says that it is offline: the helper stopped. Run the skill again; it opens a new page.

## Examples

Input: `/3-pillars-tasks-management:show-realtime-kanban`

`bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach`

## Resources

- `scripts/realtime-kanban/open.sh` and `scripts/realtime-kanban/open.mjs`: the launcher.
- `scripts/realtime-kanban/server.mjs`: the helper. It listens on `127.0.0.1` only, accepts reports only with a secret from a file that only the user can read, and has no route that writes a card.
- `scripts/realtime-kanban/web/`: the page.
- `hooks/kanban-live/`: the mod that reports each session's cards.
