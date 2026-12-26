---
trdd-id: ATJSCV5U
title: Attach LOCAL corpora by forward slug
column: superseded
status: archived
created: 2026-11-09T23:15:15+0100
updated: 2026-12-25T12:30:46+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:15+0100
labels: [kanbangrep, kgrep-e4]
superseded-by: [0L8OPJFX]
---

# Attach LOCAL corpora by forward slug

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K35.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] slugOf (state-dir.ts:58-60) of each project path attaches its LOCAL corpus; collisions are reported in env

## Approval log

- 2026-11-09T23:15:15+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:30:46+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes (2026-11-19)

Project grouping for the slug LOCAL corpus: design/specs/kanbangrep/cross-corpus.md section 1 (a project is one checkout root; TRDD-QWPRF6EA).
