---
trdd-id: Q4NEFKED
title: Implement the zone lister
column: superseded
status: archived
created: 2026-11-09T23:15:14+0100
updated: 2026-12-25T12:30:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:14+0100
eht: [E1L1OLRB]
labels: [kanbangrep, kgrep-e3]
superseded-by: [0L8OPJFX]
---

# Implement the zone lister

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K30.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] direct children ending in lowercase .md that pass the grammar, sorted by UTF-16 code unit, no gitignore filter; denied dirs give exit 3 (D6, P8, F2, O4)
Edge cases (plan section 5 ids): D6, P8, F2, O4

## Approval log

- 2026-11-09T23:15:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:30:32+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
