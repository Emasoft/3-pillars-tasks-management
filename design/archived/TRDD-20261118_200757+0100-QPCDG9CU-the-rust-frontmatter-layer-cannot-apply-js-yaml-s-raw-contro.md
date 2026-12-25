---
trdd-id: QPCDG9CU
title: the Rust frontmatter layer cannot apply js-yaml's raw control character check to quoted scalars
column: superseded
status: archived
created: 2026-11-18T20:07:57+0100
updated: 2026-12-25T12:37:10+0100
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
approval-datetime: 2026-11-18T20:07:57+0100
superseded-by: [0L8OPJFX]
---

# the Rust frontmatter layer cannot apply js-yaml's raw control character check to quoted scalars

## Issue
js-yaml 3.15.2 refuses a raw control character below 0x20 (other than tab) inside a quoted scalar (`node_modules/js-yaml/lib/js-yaml/loader.js` 264-284), but lets the same character through when it comes from an escape like `\x07`. The shared layer `fm` of the K01 probes (TRDD-DO90L9NE, rule R20 of `scripts_dev/k01-yaml/CONTRACT.md`) gets only the scalar's value from the parser and cannot tell an escape from a raw character, so it applies no check there: a card with a raw control character in a quoted value is data for the Rust layer and an error for trddgrep. Found by the K01 stage 1 worker on a self-made smoke case (2026-11-18); 0 such cards in the 5677 real files.
## Task
Choose: a parser-independent pre-scan of the raw frontmatter text inside quoted spans, source positions from the parser's events, or accepting the gap (recorded with the reason). Then implement it in the kanbangrep parse layer (plan E3).
## Acceptance
- [ ] The choice is recorded here and the kanbangrep parse layer agrees with trddgrep on a raw control character inside a quoted scalar (or the accepted gap is recorded with its reason).

## Approval log

- 2026-11-18T20:07:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:10+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
