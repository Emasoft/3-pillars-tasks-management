---
trdd-id: 9P8DRVEI
title: Fix the repair help typecheck error
column: backburner
status: tasked
created: 2026-12-02T17:55:52+0100
updated: 2026-12-02T17:55:52+0100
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
approval-datetime: 2026-12-02T17:55:52+0100
relevant-rules: [2.1]
---

# Fix the repair help typecheck error

## Task
GitHub issue #45: https://github.com/Emasoft/3-pillars-tasks-management/issues/45
The project typecheck rejects the repair-help formatter argument because the usage map lookup can be undefined in its type. The same diagnostic occurs on the baseline and with the save-result patch. Keep the existing help text in one string shared by both help paths. Preserve the repair command and all option behavior. PRRD G2.1 applies.

## Acceptance checklist
- [ ] The project typecheck passes with no new diagnostics.
- [ ] Top-level help and fix --help still print the same repair usage, with no change to the command behavior.

## Approval log

- 2026-12-02T17:55:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
