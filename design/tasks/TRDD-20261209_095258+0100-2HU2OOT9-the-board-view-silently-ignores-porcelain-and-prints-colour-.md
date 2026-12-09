---
trdd-id: 2HU2OOT9
title: the board view silently ignores --porcelain and prints colour codes into a file
column: backburner
status: tasked
created: 2026-12-09T09:52:58+0100
updated: 2026-12-09T09:52:58+0100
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
approval-datetime: 2026-12-09T09:52:58+0100
---

# the board view silently ignores --porcelain and prints colour codes into a file

Tracks GitHub issue 57 (Emasoft/3-pillars-tasks-management), opened 2026-12-07 by the claude-code-mods main agent. Symptom as reported: trddgrep with no verb (the board) accepts --porcelain and prints the human view with ANSI colour codes into a file, exit 0, no TAB, nothing on stderr. Expected: one TAB-separated record per card (path, id, column, zone, title) as show and search print, or exit 2 with a message. Also: colour codes are written when stdout is not a terminal. Low impact. Not yet reproduced by the main agent. Acceptance: pick one of the two behaviours with the owner or by the help text, hold it with a single test file, and stop writing colour codes when stdout is not a terminal. Close issue 57 after a push that carries the fix.

## Approval log

- 2026-12-09T09:52:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
