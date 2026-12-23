---
trdd-id: Z995O7MF
title: set npt says when it drops a TRDD that is derived from this one
column: backburner
status: tasked
created: 2026-12-23T13:27:00+0100
updated: 2026-12-23T18:40:15+0100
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

- [ ] set refuses to drop a TRDD whose parent-trdd names this one from npt, eht and derived-trdds, also a finished one, and says how it can leave when it can; two kinds of archived ones may leave: one that was never completed, or the parent would wait for it for good, and one without its derived flag, because dropping it clears its lint finding (issue 48)
- [ ] a test that failed before holds it

## Notes

- 2026-12-23: the exception departs from 3P-FLD-607, which wants every derived TRDD listed. It is as narrow as issue 48 allows: nobody can add the flag to an archived TRDD, and without the exception lint would report it for good. Two wider forms were tried and withdrawn on the same day: every finished one (it can be reopened and forgotten) and every archived one (one that carries its flag would then be reported as GRAPH-UNCLAIMED for good).
- 2026-12-23: this replaces the line above. The exception for one without its flag was too narrow: with it, a parent could neither complete nor drop a derived TRDD that was cancelled or given up and archived, so it was stuck for good. Seen by running each case on scratch TRDDs, committed in 3cd29207 and never released. The advice in the messages was incomplete too: to take one out, its derived field has to be set to false, and to move one, its derived-kind has to be changed; a finished or archived one is not moved at all. Each named step is now run by a test, with lint after the last one. What lint still reports after a parent dropped an archived one is TRDD-QLJWGO0V.
- 2026-12-23: why an archived one that was never completed may leave, although 3P-FLD-607 wants every derived TRDD listed: the completion gate counts a cancelled child as open on purpose (TRDD-DHFJ9WSD, its work leaves a hole), so its parent would wait for good. Only in npt does lint advise the drop. The other way out for one without its flag would be to change the lint rule DERIVED-FLAG-MISSING for archived TRDDs; it is not taken here, because the way of issue 48 exists since 0.2.4 and lint names it. One that may leave still may not go into the other list; 81eacd2b missed that case.

## Approval log

- 2026-12-23T13:27:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
