---
trdd-id: QEAK7S5N
title: Measure one trddgrep new call
column: complete
status: archived
created: 2026-11-09T23:14:42+0100
updated: 2026-11-09T23:24:10+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:42+0100
labels: [kanbangrep, kgrep-p]
---

# Measure one trddgrep new call

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P06, npt derived: Measure one trddgrep new call.
## Done when
- [x] Measure one trddgrep new call

## Approval log

- 2026-11-09T23:14:42+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-09T23:24:10+0100 — COMPLETE by main-agent@3-pillars-tasks-management. delivered 2026-11-09; see the body.

## Measurement

2026-11-09: the FIRST trddgrep new call of the 205-card batch took 588 ms (recorded by the P06 script, which times its first createCard and nothing after). It is the cold call: process start, corpus walk and index open. Later calls in the same batch were not timed, so 588 ms is an upper bound for the cold path and says nothing about the warm one.
