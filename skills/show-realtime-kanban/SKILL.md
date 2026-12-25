---
name: show-realtime-kanban
description: "Use when the user types /3-pillars-tasks-management:show-realtime-kanban (or /show-realtime-kanban) to open the realtime kanban page: one read-only HTML page in the browser that shows the TRDD cards of every running Claude Code session and moves each card from column to column as it changes. There is one helper and one page on the whole machine: when both are up, the skill does nothing. Manual only: Claude does not start it on its own."
allowed-tools: Bash(bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach)
disable-model-invocation: true
---

# SHOW REALTIME KANBAN

## Overview

Opens one HTML page with the board of every Claude Code session that is running on this machine. A small helper on `127.0.0.1` finds the running sessions, watches the TRDD folders of their projects (each project's `design/` and its LOCAL cards) and feeds the page, so a card glides to its new column as soon as its file changes. A session that closes takes its project off the page, unless another session still runs there.

There is one helper and one page for the whole machine, however many sessions call this skill, at the same moment or one after another. When the page is open, the skill starts nothing and opens nothing. When the helper runs and the reader has closed the page, it opens the page again.

The page never changes a card. Its only controls are the project names on top, which show or hide a project ("All" shows every one), the eye button of a card, which opens its full text, and the card itself: a click selects it, and the blockers of the selected blocked cards turn red. Cards of the global scope are shown under the name Global, whichever sessions run. The board has no size limit; the browser's own scrollbars reach every column and every card.

## Prerequisites

- Node 22 to 26. The launcher looks on the PATH, in the usual install folders, in nvm and through fnm.
- A web browser on the machine that runs Claude Code.

## Instructions

1. Run this command exactly as written, in the foreground, and alone: no other command at the same time. Do not add options, and do not append, chain or wrap anything (no ;, &&, |, echo). Only this command is pre-approved.

   `bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach`

2. Show the user the lines it printed: the page address, or that the page is already open, the number of sessions and their projects.
3. If it exited with an error, follow Error Handling. Do not start the helper in another way.

`--detach` tells process-cleaning hooks that the helper is meant to outlive the command. The helper stops by itself 10 minutes after the last page is closed.

## Output

The address of the page, or the line that it is already open, then the number of running sessions with a board and their projects. When the last helper ended while the page was open, a line before that says when and why. The address works once, for the browser that opens it. To open the page again after it was closed, run the skill again. Exit 0: the page is open, or its address is printed because no browser could be started. Exit 1: the helper did not start or does not answer. Exit 2: no usable Node.

## Error Handling

- Exit 2: install a Node in the range, for example with `brew install node@22` or `nvm install 22`, then run the skill again.
- Exit 1: show the printed lines to the user, then run the skill once more. On a very busy machine the helper may need longer than the skill waits; it is not started a second time.
- A session is missing on the page: its project has no `design/` folder, or its switch is off (`/pillars-switches`, mod `kanban-live`).
- A project's cards are missing but its name is on top without a border: it is hidden. Click the name, or "All".
- A selected blocked card turns nothing red: its blocker is a decision, or a card or project with no running session.
- The page says that it is offline: the helper stopped. Run the skill again; the same page comes back within seconds, and no second one is opened.
- A tab says that it has no access: the browser was closed since, and brought the tab back. Close that tab and run the skill again.
- "already open", but no page is to be seen: it is a tab in another window. Close that tab and run the skill again to have it in front.

## Examples

Input: `/3-pillars-tasks-management:show-realtime-kanban`

`bash "${CLAUDE_PLUGIN_ROOT}/scripts/realtime-kanban/open.sh" --detach`

## Resources

- `scripts/realtime-kanban/open.sh` and `scripts/realtime-kanban/open.mjs`: the launcher.
- `scripts/realtime-kanban/server.mjs`: the helper. It listens on `127.0.0.1` only, takes reports only with a secret from a file that only the user can read, and never writes a card.
- `scripts/realtime-kanban/web/`: the page.
- `hooks/kanban-live/`: the mod that reports each session, and takes it off the page when its switch is off.
