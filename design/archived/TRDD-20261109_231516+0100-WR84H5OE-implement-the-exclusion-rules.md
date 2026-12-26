---
trdd-id: WR84H5OE
title: Implement the exclusion rules
column: superseded
status: archived
created: 2026-11-09T23:15:16+0100
updated: 2026-12-25T12:31:00+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:16+0100
npt: [5OAEAPKO]
eht: [7ZDARXSK]
labels: [kanbangrep, kgrep-e4]
depends-on: [TRDD-5OAEAPKO]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Implement the exclusion rules

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K38.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] worktrees, roots whose .git is a file, .trashcan, temp roots and *_dev below a project root are excluded from host-wide discovery, with the reason in env; a cwd query is never excluded (D12)
Edge cases (plan section 5 ids): D12

## Approval log

- 2026-11-09T23:15:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:14:50+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:31:00+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
