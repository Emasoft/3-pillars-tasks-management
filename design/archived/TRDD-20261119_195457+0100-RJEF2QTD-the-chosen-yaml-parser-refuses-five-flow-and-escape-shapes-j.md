---
trdd-id: RJEF2QTD
title: the chosen YAML parser refuses five flow and escape shapes js-yaml accepts and accepts an anchor on a first block key js-yaml refuses
column: superseded
status: archived
created: 2026-11-19T19:54:57+0100
updated: 2026-12-25T12:37:18+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T19:54:57+0100
superseded-by: [0L8OPJFX]
---

# the chosen YAML parser refuses five flow and escape shapes js-yaml accepts and accepts an anchor on a first block key js-yaml refuses

## Issue
Recorded on TRDD-DO90L9NE (stage 2, 2026-11-18), hand-made cases only, outside the mutation set and outside TRDD-2Y21BOFM: saphyr-parser 0.3.3, the K01 winner, refuses `[,]`, `[a,,b]`, a lone-surrogate escape and a flow continuation line at indent 0, which js-yaml 3.15.2 accepts (yaml-rust2 0.13.0 refuses them too). It also accepts an anchor on a first block key (`&k key: 1` with `*k`), which js-yaml refuses: a wrong accept. No count on the real set was taken for these shapes. Listed in design/specs/kanbangrep/crate-design.md.
## Task
Decide, in the parse layer of the kanbangrep crate, the outcome for each shape (accept as trddgrep does, or refuse with a message), and test each. For the anchor case, the parse layer must refuse it as js-yaml does, or the divergence is recorded with its reason.
## Acceptance
- [ ] Each of the five shapes has a test with the decided outcome, and the decision is on this card.

## Approval log

- 2026-11-19T19:54:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:18+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
