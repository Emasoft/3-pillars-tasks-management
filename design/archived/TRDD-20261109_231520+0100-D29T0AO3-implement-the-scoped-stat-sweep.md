---
trdd-id: D29T0AO3
title: Implement the scoped stat sweep
column: superseded
status: archived
created: 2026-11-09T23:15:20+0100
updated: 2026-12-25T12:31:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:20+0100
npt: [K4FYR0VN]
labels: [kanbangrep, kgrep-e6]
depends-on: [TRDD-K4FYR0VN]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Implement the scoped stat sweep

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K50.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] a query stats only its corpora; the thread count comes from measurement
## Steps
- (1) Measure 1, 2, 4 and 8 threads on this volume with the load below 14.
  Gate: a report table.
- (2) Pick the fastest.
  Gate: the choice and its number are on the card.

## Approval log

- 2026-11-09T23:15:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:11:35+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:31:37+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
