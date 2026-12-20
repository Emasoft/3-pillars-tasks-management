---
trdd-id: EVZ9QXF2
title: lint names a restore column that move would ignore
column: complete
status: archived
created: 2026-12-19T01:33:57+0100
updated: 2026-12-20T12:50:42+0100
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
approval-datetime: 2026-12-19T01:33:57+0100
---

# lint names a restore column that move would ignore

trdd-doctor.ts reads pre-block-column raw near lines 1310 and 1590, so a record naming blocked, failed, superseded or cancelled can be given as the column to restore, while move ignores such a record since TRDD-FMHX7E2W. Read from the source, not run.

## Notes

- 2026-12-19 main agent: move and lint now share restorableColumn. The new test failed before the fix and passed after, 56 of 56 in record-column-fields, move-gate and lint-card-id. Lint also reports BLOCKED-NO-RESTORE-POINT for a record that names no column to restore.

## Acceptance

- [x] move and lint share restorableColumn, so lint no longer names a restore column that move would ignore, and reports BLOCKED-NO-RESTORE-POINT for a record that names none, held by the new test (failed before the fix, per the card note of 2026-12-19) in record-column-fields, move-gate and lint-card-id, which passed inside full run 3 of 2026-12-20. Not re-probed live today. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-19T01:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T02:16:44+0100 — column → dev. fix under way.
- 2026-12-19T02:28:56+0100 — column → testing. fix built, the related test files pass.
- 2026-12-20T12:50:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix held by a test that failed first; three files passed in run 3; checklist added.
