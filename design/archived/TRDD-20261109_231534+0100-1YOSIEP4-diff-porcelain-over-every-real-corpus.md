---
trdd-id: 1YOSIEP4
title: Diff porcelain over every real corpus
column: superseded
status: archived
created: 2026-11-09T23:15:34+0100
updated: 2026-12-25T12:35:30+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:34+0100
eht: [Z7FHNE98]
labels: [kanbangrep, kgrep-e11]
superseded-by: [0L8OPJFX]
---

# Diff porcelain over every real corpus

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K95.
Template: T-INFRA (plan rev 3, section 8)
Order (plan section 10): after K68.
## Done when
- [ ] equal to `HOME=<tmp> NODE=<path> bin/trddgrep board --porcelain --limit 0 --no-index --design-dir <c>` on all 60 corpora; a snapshot of every corpus dir's mtimes and inodes is unchanged (X2, error 36)
Edge cases (plan section 5 ids): X2

## Approval log

- 2026-11-09T23:15:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:35:30+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
