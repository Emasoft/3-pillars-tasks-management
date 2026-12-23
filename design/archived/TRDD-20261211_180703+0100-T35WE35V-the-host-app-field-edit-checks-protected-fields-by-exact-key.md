---
trdd-id: T35WE35V
title: the host app field edit checks protected fields by exact key name only
column: complete
status: archived
created: 2026-12-11T18:07:03+0100
updated: 2026-12-23T20:32:29+0100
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
approval-datetime: 2026-12-11T18:07:03+0100
---

# the host app field edit checks protected fields by exact key name only

Read from source on 2026-12-11, not run. editTrdd and the shared field writer do not normalise the keys and values they are given. setFrontmatterField has callers at trdd-store.ts lines 667, 1021, 1473 and 1758 whose arguments were not traced to see which carry caller text. Related: TRDD-BIARK6KN, which has a different cause.

## Acceptance

- [x] a test runs the editTrdd route and every spelling that would write a protected field is refused
- [x] each caller of setFrontmatterField that passes caller text is listed and covered

## Notes

- 2026-12-23: a test sends ten field names in seven spellings through editTrdd; all are refused and the card stays as it was. Callers of setFrontmatterField that pass text of a caller, from a search over src: editTrdd (its fields), setTrddField (field and value), editAt (approver, judge, reason, superseded-by, state) and the approval record of advanceColumn. Each verb judges that text at its entry (refuseUnsafe) and its result with the header guard before the write. The other callers write values that the tool makes itself.

## Approval log

- 2026-12-11T18:07:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:29+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
