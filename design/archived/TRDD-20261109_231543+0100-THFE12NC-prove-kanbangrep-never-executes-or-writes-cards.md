---
trdd-id: THFE12NC
title: Prove kanbangrep never executes or writes cards
column: superseded
status: archived
created: 2026-11-09T23:15:43+0100
updated: 2026-12-25T12:36:43+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:43+0100
labels: [kanbangrep, kgrep-e14]
superseded-by: [0L8OPJFX]
---

# Prove kanbangrep never executes or writes cards

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K139.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] a source scan finds no Command::new outside build.rs; a test runs every verb against a fixture corpus whose dirs are chmod a-w, and every verb except watch succeeds; watch runs for 5 s across one card change, is then killed by the test, and the corpus is unchanged (X1, X2)
Edge cases (plan section 5 ids): X1, X2

## Approval log

- 2026-11-09T23:15:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:36:43+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
