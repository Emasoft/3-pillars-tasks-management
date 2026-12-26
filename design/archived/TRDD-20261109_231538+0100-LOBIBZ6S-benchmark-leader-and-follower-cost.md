---
trdd-id: LOBIBZ6S
title: Benchmark leader and follower cost
column: superseded
status: archived
created: 2026-11-09T23:15:38+0100
updated: 2026-12-25T12:36:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:38+0100
labels: [kanbangrep, kgrep-e12]
superseded-by: [0L8OPJFX]
---

# Benchmark leader and follower cost

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K107.
Template: T-AUDIT (plan rev 3, section 8)
## Done when
- [ ] leader at most 30 MB; follower at most 10 MB; idle CPU at most 0.1% over 60 s, with 20 followers

## Approval log

- 2026-11-09T23:15:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:36:05+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
