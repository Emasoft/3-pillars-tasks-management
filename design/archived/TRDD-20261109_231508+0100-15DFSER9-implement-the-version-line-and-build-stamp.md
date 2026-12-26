---
trdd-id: 15DFSER9
title: Implement the version line and build stamp
column: superseded
status: archived
created: 2026-11-09T23:15:08+0100
updated: 2026-12-25T12:27:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:08+0100
npt: [BDUFT1DZ]
eht: [D7ANDGOB]
labels: [kanbangrep, kgrep-e2]
depends-on: [TRDD-BDUFT1DZ]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Implement the version line and build stamp

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K13.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] --version prints the plugin.json version; --build-stamp prints the source hash
## Steps
- (1) build.rs reads plugin.json and hashes src/ and Cargo.lock.
  Gate: a changed source changes the stamp.

## Approval log

- 2026-11-09T23:15:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:10:25+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:27:35+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
