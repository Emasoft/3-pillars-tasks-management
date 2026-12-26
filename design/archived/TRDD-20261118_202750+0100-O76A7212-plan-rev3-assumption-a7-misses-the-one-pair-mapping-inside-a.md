---
trdd-id: O76A7212
title: plan rev3 assumption A7 misses the one-pair mapping inside a flow sequence that 11 real cards use
column: superseded
status: archived
created: 2026-11-18T20:27:50+0100
updated: 2026-12-25T12:37:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T20:27:50+0100
superseded-by: [0L8OPJFX]
---

# plan rev3 assumption A7 misses the one-pair mapping inside a flow sequence that 11 real cards use

## Issue
Plan rev 3 (`design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md` line 72), assumption A7, says the real YAML is flow sequences, block sequences and "nothing else beyond plain scalars". The K01 stage 2 run (TRDD-DO90L9NE, report `reports_dev/sonnet-worker/20261118_202314+0100-DO90L9NE-stage2.md`, 2026-11-18) found 11 of the 5677 real card files use a one-pair mapping inside a flow sequence (`[a: b]`, which js-yaml reads as a list holding one mapping). A parser built to A7's subset refuses those 11 cards. Counted by a count-only scan of the 11 files; the card texts were not printed.
## Task
Correct A7 in the plan (or record the correction in the plan's TRDD-0L8OPJFX), and check the parse-contract cards of plan section E3 for any other place that relies on A7's list.
## Acceptance
- [ ] A7 names the construct (with the count and date), and no E3 card assumes it away.

## Approval log

- 2026-11-18T20:27:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:21+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).
