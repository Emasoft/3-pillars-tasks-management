---
trdd-id: CQRKY7QD
title: Implement the store path module
column: superseded
status: archived
created: 2026-11-05T05:48:40+0100
updated: 2026-12-25T12:24:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T05:48:40+0100
eht: [S9AZ4J2N]
labels: [kanbangrep, kgrep-e1]
superseded-by: [0L8OPJFX]
---

# Implement the store path module

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K03.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] paths under KANBANGREP_CACHE_DIR or ~/.claude/3-pillars/kanban/v1, created 0700; edge cases D9 and S1
## Steps
- (1) Tests with a fake HOME, an unset HOME, and the override.
  Gate: they fail.
- (2) Implement it with std::env::home_dir.
  Gate: they pass.
Edge cases (plan section 5 ids): D9, S1

## Approval log

- 2026-11-05T05:48:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:24:08+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
