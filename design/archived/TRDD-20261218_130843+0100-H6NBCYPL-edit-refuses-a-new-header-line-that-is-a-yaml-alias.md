---
trdd-id: H6NBCYPL
title: Edit refuses a new header line that is a YAML alias
column: complete
status: archived
created: 2026-12-18T13:08:43+0100
updated: 2026-12-20T13:31:30+0100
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
approval-datetime: 2026-12-18T13:08:43+0100
---

# Edit refuses a new header line that is a YAML alias

Listed as a limit by the BIARK6KN implementation worker 2026-12-18, read from the report, not reproduced. A new line that only holds an alias does not parse on its own, so the line shape rule refuses it.

## Acceptance

- [x] the refusal of a header line that holds only a YAML alias is confirmed as a deliberate fail-closed limit, with the refusal naming its reason (box added 2026-12-20 by the main agent; no code change)

## Notes

- 2026-12-20 decision, probed on the branch build: edit of a line to carry an anchor (assignee: &a user) exit 0; adding a new line other: *a exit 2, 'new header line 13 does not parse on its own as YAML'. No card in this corpus uses aliases in a header (the 11685-line replay of BIARK6KN found only key: value lines). Decided: keep the refusal. It fails closed, a header alias can hide a guarded value, and the author writes the value in full. No test pins this exact case.

## Approval log

- 2026-12-18T13:08:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:31:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. deliberate fail-closed limit, probed.
