---
trdd-id: T6YLMLGT
title: Test read-your-writes after a trddgrep move
column: superseded
status: archived
created: 2026-11-09T23:15:06+0100
updated: 2026-12-25T12:27:13+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:06+0100
labels: [kanbangrep, kgrep-e1]
superseded-by: [0L8OPJFX]
---

# Test read-your-writes after a trddgrep move

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K05.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] `kanbangrep column` right after `trddgrep move` shows the new column, with no sleep
## Steps
- (1) Fixture corpus under tests_dev with a fake HOME; NODE pinned by path (error 36).
  Gate: the fixture builds.
- (2) The test: move, then query, 100 times.
  Gate: 100 out of 100 correct.

## Approval log

- 2026-11-09T23:15:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:27:13+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
