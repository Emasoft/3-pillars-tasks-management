---
trdd-id: AN5LFH8P
title: a refused write and a no-op write bump nothing fails at HEAD
column: backburner
status: tasked
created: 2026-12-03T14:05:16+0100
updated: 2026-12-03T14:09:07+0100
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
approval-datetime: 2026-12-03T14:05:16+0100
---

# a refused write and a no-op write bump nothing fails at HEAD

tests/prrd-add-edit.test.mjs 'a refused write and a no-op write bump nothing: the file stays byte-identical' fails at HEAD 11c0dcc (reproduced in a detached worktree during TRDD-L75NW63W). The file must stay byte-identical after a refused write and after a no-op write; today one of the two changes a byte. Find which write changes the file, fix it, and keep the test as the guard.

## Approval log

- 2026-12-03T14:05:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-12-03 (main agent): the independence claim rests on a detached-worktree reproduction at 11c0dcc, and on the 2-line hunk 703d859 made in tests/prrd-add-edit.test.mjs (the help assertion now pins BIN.prrdgrep): that hunk is a help test, not this one, but its owner should still check it against the failure.
