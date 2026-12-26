---
trdd-id: KTCVXKEP
title: the blocked leave gate and the graph disagree on whether superseded counts as done
column: complete
status: archived
created: 2026-12-09T05:43:32+0100
updated: 2026-12-26T09:17:15+0100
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
implementation-commits: [cc66ec1e]
---

# the blocked leave gate and the graph disagree on whether superseded counts as done

## Description

Left open by TRDD-UALRVLPL (2026-12-07, main agent): the entering-blocked gate and the graph rule danglingBlocker use the set TERMINAL_DONE, which includes superseded. The leave-blocked gate and BLOCKER-RELEASED use SHIPPED, which excludes superseded. So a card blocked on a superseded card is judged dangling when entering blocked but is not released when it tries to leave. Decide which set is right (a superseded blocker is gone, so it probably releases), unify the two, and test both directions. Reads to verify first: src/lib/trdd-graph.ts and src/lib/trdd-store.ts.

## Acceptance

- [x] a superseded or cancelled TRDD counts as not completed for blocked-by and for npt, in the graph, the gates and lint, as 3P-FLD-206 and 3P-FLD-207 say

## Notes

- 2026-12-26: this replaces, for npt, the decision of 2026-12-19 on TRDD-DHFJ9WSD, which counted a superseded child as closed. The effect: a TRDD whose npt names a superseded one cannot enter dispatch, dev or a later column until the entry is replaced or taken out, which 3P-FLD-206 asks of the writer. For eht a superseded child still counts as closed (3P-FLD-208 asks only that none is open). Lint on the TRDDs of this project gave the same lines before and after.

## Approval log

- 2026-12-09T05:43:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:17:15+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
