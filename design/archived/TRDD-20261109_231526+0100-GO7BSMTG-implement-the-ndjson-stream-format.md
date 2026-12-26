---
trdd-id: GO7BSMTG
title: Implement the ndjson stream format
column: superseded
status: archived
created: 2026-11-09T23:15:26+0100
updated: 2026-12-25T12:32:47+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:26+0100
labels: [kanbangrep, kgrep-e8]
superseded-by: [0L8OPJFX]
---

# Implement the ndjson stream format

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K72.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K08.
## Done when
- [ ] handshake; state chunks of at most 200 cards; events; resync; leader-stalled; every line under 256 KB at 25k cards (W9)
Edge cases (plan section 5 ids): W9

## Approval log

- 2026-11-09T23:15:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:32:47+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
