---
trdd-id: K2IKSE9G
title: Implement get with every copy
column: superseded
status: archived
created: 2026-11-09T23:15:23+0100
updated: 2026-12-25T12:32:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:23+0100
npt: [6DJJBGDH]
labels: [kanbangrep, kgrep-e7]
depends-on: [TRDD-6DJJBGDH]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Implement get with every copy

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K59.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K06.
## Done when
- [ ] every copy with its digest and SAME or DIVERGES, on the 22 real cross-corpus ids

## Approval log

- 2026-11-09T23:15:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:13:36+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:32:15+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).

## Notes (2026-11-19)

"on the 22 real cross-corpus ids" is replaced by a frozen, gitignored fixture copied once from the step-1 table of TRDD-QWPRF6EA (design/specs/kanbangrep/cross-corpus.md section 6); the SAME or DIVERGES field and the warning line are fixed by sections 3 and 4.
