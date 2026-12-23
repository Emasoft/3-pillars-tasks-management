---
trdd-id: ER2MPXMK
title: trddgrep prints ANSI colour escapes to a pipe and ignores NO_COLOR
column: complete
status: archived
created: 2026-11-29T11:56:58+0100
updated: 2026-12-03T01:11:04+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T11:56:58+0100
implementation-commits: [946520a]
---

# trddgrep prints ANSI colour escapes to a pipe and ignores NO_COLOR

## Issue
Emasoft/3-pillars-tasks-management#32. trddgrep's human views (board, search, hints) carry ANSI SGR escapes when stdout is a file or pipe, even with NO_COLOR=1. Cause, per the issue: src/scripts/trddgrep.mjs builds its colour table C with no condition (lines 66-73 at the time of filing), while src/lib/pillar/cli.ts:409 gates its palette on process.stdout.isTTY and NO_COLOR, so prrdgrep and specgrep print plain text and trddgrep does not.

## Acceptance
- [x] trddgrep builds its colours with the same rule as cli.ts (a TTY and no NO_COLOR); a test runs the board to a pipe and with NO_COLOR=1 and finds no ESC byte.
- [x] Issue #32 is answered and closed when the fix ships.

## Approval log

- 2026-11-29T11:56:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:57:10+0100 — column → todo by main-agent@3-pillars-tasks-management. open issue #32 had no card; standalone project, main agent approves.
2026-12-03 — issue #32 answered (reproducer re-run: 0 ESC bytes) and closed on GitHub; the fix is 946520a. Box 2 ticked by main-agent@3-pillars-tasks-management.
- 2026-12-03T01:11:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix verified against the issue reproducer; issue closed.
