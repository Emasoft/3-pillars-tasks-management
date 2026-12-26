---
trdd-id: X91KWIXM
title: Port readyQueueFrom with SHIPPED, WORKING_COLUMNS and the archived exclusion
column: superseded
status: archived
created: 2026-11-09T23:14:58+0100
updated: 2026-12-25T12:26:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:58+0100
labels: [kanbangrep, kgrep-e7]
superseded-by: [0L8OPJFX]
---

# Port readyQueueFrom with SHIPPED, WORKING_COLUMNS and the archived exclusion

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K60, npt derived: Port readyQueueFrom with SHIPPED, WORKING_COLUMNS and the archived exclusion.
## Done when
- [ ] Port readyQueueFrom with SHIPPED, WORKING_COLUMNS and the archived exclusion

## Approval log

- 2026-11-09T23:14:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:26:21+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes

- 2026-11-19 (main session, from TRDD-I9WKZKLN, d36aec4): readyQueueFrom keeps ONE entry per id. The entry's data is the LAST copy in walk order (the copy show, why and isDone use); its place among tied rows is the walk position of the id's FIRST copy (JS Map insertion order: a later set keeps the key's first position). The port must reproduce both, or the parity check (K60, TRDD-XA6YE7IY) differs on tie order.
