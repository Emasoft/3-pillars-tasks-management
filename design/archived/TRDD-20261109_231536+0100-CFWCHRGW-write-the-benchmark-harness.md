---
trdd-id: CFWCHRGW
title: Write the benchmark harness
column: superseded
status: archived
created: 2026-11-09T23:15:36+0100
updated: 2026-12-25T12:35:49+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:36+0100
npt: [KIDBW75R]
labels: [kanbangrep, kgrep-e12]
depends-on: [TRDD-KIDBW75R]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Write the benchmark harness

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K102.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [ ] hyperfine JSON plus p50, p95 and p99, load, RSS and du; waits for load under 14 (L1)
Edge cases (plan section 5 ids): L1

## Approval log

- 2026-11-09T23:15:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:11:29+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:35:49+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
