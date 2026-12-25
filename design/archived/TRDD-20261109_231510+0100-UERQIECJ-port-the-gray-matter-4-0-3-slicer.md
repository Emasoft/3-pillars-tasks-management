---
trdd-id: UERQIECJ
title: Port the gray-matter 4.0.3 slicer
column: superseded
status: archived
created: 2026-11-09T23:15:10+0100
updated: 2026-12-25T12:29:14+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:10+0100
npt: [WPOX8H8F]
eht: [R2BDL952]
labels: [kanbangrep, kgrep-e3]
depends-on: [TRDD-WPOX8H8F]
blocked-by: []
superseded-by: [0L8OPJFX]
---

# Port the gray-matter 4.0.3 slicer

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K20.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] equal to gray-matter on BOM, CRLF, CR-only, `----`, a comment-only block, a missing close and a close inside a scalar (P1, P7)
## Steps
- (1) Read gray-matter index.js:60-122, lib/utils.js:43-48 and gray-matter-nocache.ts:89-131.
  Gate: the report quotes the rules.
- (2) Fixtures with oracle output.
  Gate: 14 or more cases.
- (3) Implement.
  Gate: 0 divergences, real and fixture.
Edge cases (plan section 5 ids): P1, P7

## Approval log

- 2026-11-09T23:15:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:14:31+0100 — column → blocked. Set by fix from depends-on.
- 2026-12-25T12:29:14+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX). Cleared blocked-by (--clear-blocker override).
