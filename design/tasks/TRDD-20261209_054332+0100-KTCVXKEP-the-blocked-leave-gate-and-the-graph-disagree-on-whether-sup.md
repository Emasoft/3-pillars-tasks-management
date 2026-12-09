---
trdd-id: KTCVXKEP
title: the blocked leave gate and the graph disagree on whether superseded counts as done
column: backburner
status: tasked
created: 2026-12-09T05:43:32+0100
updated: 2026-12-09T05:43:43+0100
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
approval-datetime: 2026-12-09T05:43:32+0100
---

# the blocked leave gate and the graph disagree on whether superseded counts as done

## Description

Left open by TRDD-UALRVLPL (2026-12-07, main agent): the entering-blocked gate and the graph rule danglingBlocker use the set TERMINAL_DONE, which includes superseded. The leave-blocked gate and BLOCKER-RELEASED use SHIPPED, which excludes superseded. So a card blocked on a superseded card is judged dangling when entering blocked but is not released when it tries to leave. Decide which set is right (a superseded blocker is gone, so it probably releases), unify the two, and test both directions. Reads to verify first: src/lib/trdd-graph.ts and src/lib/trdd-store.ts.
## Approval log

- 2026-12-09T05:43:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
