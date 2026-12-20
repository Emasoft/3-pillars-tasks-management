---
trdd-id: 0LA53WLW
title: correction of the FCWIA0YM and H6NBCYPL closures and a header scan for spread values
column: backburner
status: tasked
created: 2026-12-20T13:35:24+0100
updated: 2026-12-20T13:35:24+0100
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
approval-datetime: 2026-12-20T13:35:24+0100
---

# correction of the FCWIA0YM and H6NBCYPL closures and a header scan for spread values

The archived notes of TRDD-FCWIA0YM and TRDD-H6NBCYPL cannot be edited, so this card carries the corrections. (1) FCWIA0YM said a spread nested value cannot be created through the verbs and that the corpus holds none: the first is true (edit refuses it), the second rested on the 2026-12-12 replay that counted continuation lines, a different measure, and was never rerun. (2) The first live probe did not reach the scenario; a later one on a hand-written card showed a line added under a spread value is accepted (the accepted limit) and guarded keys approved, approval-judge and mandate, present or absent, written under it or dedented next to it, are refused by the guard (six cases, 2026-12-20). (3) Both cards were closed with no code change; tests in biark-header-guard now pin them. Owed: a header scan of design/ for spread values, done with the real parser.

## Approval log

- 2026-12-20T13:35:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
