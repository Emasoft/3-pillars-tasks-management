---
trdd-id: 6X6RB4NJ
title: Add the writer table test for the card header guard
column: complete
status: archived
created: 2026-12-18T12:01:51+0100
updated: 2026-12-23T20:33:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T12:01:51+0100
---

# Add the writer table test for the card header guard

Planned as R-1 in the BIARK6KN design and not written in fc7f697. One table test that drives every card writer against the guard, so a new writer without the guard fails it.

## Notes

- 2026-12-23: one table in tests/biark-header-routes.test.mjs holds an attack per write verb and takes the list of verbs from the source, so a new verb without a row fails it. fix may write to a planted card, because it repairs another field and the plant stays inert: 20 cases on scratch cards, 18 written with the same approval seen by the reader, 2 refused.

## Acceptance

- [x] one test drives every write verb against a planted card, and fails when a verb is missing from it

## Approval log

- 2026-12-18T12:01:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T12:04:19+0100 — column → todo. shortcoming found for the active goal, ready to work.
- 2026-12-23T20:33:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
