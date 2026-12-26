---
trdd-id: XA6YE7IY
title: Implement next with trddgrep parity
column: superseded
status: archived
created: 2026-11-09T23:15:23+0100
updated: 2026-12-25T12:32:20+0100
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
npt: [X91KWIXM, XBZPKFB6, I9WKZKLN]
labels: [kanbangrep, kgrep-e7]
depends-on: [TRDD-X91KWIXM, TRDD-XBZPKFB6, TRDD-I9WKZKLN]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Implement next with trddgrep parity

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K60.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] per corpus, equal to readyQueueFrom (trdd-doctor.ts:1802-1840), with last-wins duplicates

## Approval log

- 2026-11-09T23:15:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:15:06+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:32:20+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).

## Notes (2026-11-19)

Read with design/specs/kanbangrep/cross-corpus.md section 3: the parity is per corpus and one row per id; it needs the trddgrep fix TRDD-I9WKZKLN first (now in npt), because today's readyQueueFrom lists every copy as a row.
