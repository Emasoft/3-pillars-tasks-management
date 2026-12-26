---
trdd-id: QQCR7VKP
title: Wire fixture parity into npm test
column: superseded
status: archived
created: 2026-11-09T23:15:36+0100
updated: 2026-12-25T12:35:52+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:36+0100
labels: [kanbangrep, kgrep-e11]
superseded-by: [0L8OPJFX]
---

# Wire fixture parity into npm test

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K101.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [ ] npm test runs the K99 fixture parity when a binary fits, and otherwise skips with one notice; the real-corpus diffs K95-K98 never run in npm test, because they read this host's corpora (Y1)
Edge cases (plan section 5 ids): Y1

## Approval log

- 2026-11-09T23:15:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:35:52+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
