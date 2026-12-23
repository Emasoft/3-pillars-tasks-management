---
trdd-id: Z995O7MF
title: set npt says when it drops a TRDD that is derived from this one
column: backburner
status: tasked
created: 2026-12-23T13:27:00+0100
updated: 2026-12-23T17:30:39+0100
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
approval-datetime: 2026-12-23T13:27:00+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
---

# set npt says when it drops a TRDD that is derived from this one

## Problem

Finding R12 of the second security round of 2026-12-23. After `new --parent P --derived npt`, the command `set P npt` with another list takes the child out of `npt` and `derived-trdds` without a word. The child still names P as its parent, and P no longer waits for it. `lint` reports GRAPH-UNCLAIMED afterwards.

## Acceptance

- [ ] set refuses to drop a TRDD whose parent-trdd names this one from npt, eht and derived-trdds, also a finished one, which can be reopened, and says how to do it on purpose; only an archived one may be dropped, which is the only repair for one without its derived flag (issue 48)
- [ ] a test that failed before holds it

## Approval log

- 2026-12-23T13:27:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
