---
trdd-id: GY0A5A35
title: Trailing blank rows of a protected keep block are dropped unread
column: complete
status: archived
created: 2026-12-18T14:41:12+0100
updated: 2026-12-20T12:50:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T14:41:12+0100
---

# Trailing blank rows of a protected keep block are dropped unread

BIARK6KN 2026-12-18. Read from the code of valueRows, not run. Only a protected value of a damaged card written as a keep block scalar (|+ or >+) is concerned, where trailing blank rows belong to the value. No run shows that edit can delete or replace such a row, since it refuses an empty --expect.

## Notes

It may be unreachable through edit. Probe before fixing.
Reproduced on HEAD 2026-12-18, no edit of the blank row is needed. On a damaged card with approval-judge written as |+ with a trailing blank row, the honest repair of another broken line is refused. The worker was asked to fix it in BIARK6KN.
2026-12-18 fixed within BIARK6KN: two tests in tests/biark-header-guard.test.mjs cover the keep-block trailing blank row, and that file passed.

## Acceptance

- [x] the honest repair of another broken line is no longer refused on a damaged card whose protected value is a keep block scalar with a trailing blank row, held by two tests in tests/biark-header-guard.test.mjs (card note of 2026-12-18: fixed within TRDD-BIARK6KN). That file passed inside full run 3 of 2026-12-20. Not re-probed live today. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T14:41:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T16:39:05+0100 — column → testing. fixed within BIARK6KN and covered by passing tests.
- 2026-12-20T12:50:40+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix held by two header-guard tests; file passed in run 3; checklist added.
