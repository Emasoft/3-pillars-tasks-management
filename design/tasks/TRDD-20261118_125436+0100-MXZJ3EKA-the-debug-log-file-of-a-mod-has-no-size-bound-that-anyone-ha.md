---
trdd-id: MXZJ3EKA
title: The debug log file of a mod has no size bound that anyone has looked at
column: backburner
status: tasked
created: 2026-11-18T12:54:36+0100
updated: 2026-11-18T12:54:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:36+0100
---

# The debug log file of a mod has no size bound that anyone has looked at

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 12), not looked at further: with `handoffs.debug-log` on, every compaction appends lines to the mod's file under the plugin's data folder through the shared debug-log module (`hooks/debug-log/`). The same holds for the debug log of the requirements-drafts mod. Whether that module bounds the size of a file (rotation, a cap, a cut) was not read.

## Task

1. Read `hooks/debug-log/logic.ts` and `register.ts` for a size bound and state what is there.
2. If there is none, add one (a cap with the oldest lines dropped, constants in the logic file, a test).

## Acceptance

- [ ] What bounds the file is stated from the code, or a bound is built and tested.

## Approval log

- 2026-11-18T12:54:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
