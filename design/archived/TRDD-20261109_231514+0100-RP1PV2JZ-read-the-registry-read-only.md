---
trdd-id: RP1PV2JZ
title: Read the registry read-only
column: superseded
status: archived
created: 2026-11-09T23:15:14+0100
updated: 2026-12-25T12:30:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:14+0100
eht: [CWAXN084]
labels: [kanbangrep, kgrep-e4]
superseded-by: [0L8OPJFX]
---

# Read the registry read-only

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K31.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] every entry is read, missing ones included; the file's mtime and inode are unchanged after a run

## Approval log

- 2026-11-09T23:15:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:30:36+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
