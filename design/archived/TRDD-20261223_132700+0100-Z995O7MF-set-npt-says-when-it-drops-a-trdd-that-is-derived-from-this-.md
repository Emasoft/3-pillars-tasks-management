---
trdd-id: Z995O7MF
title: set npt says when it drops a TRDD that is derived from this one
column: complete
status: archived
created: 2026-12-23T13:27:00+0100
updated: 2026-12-23T20:30:27+0100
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
implementation-commits: [e40249b3, 2a5c4e26, e337a26d, 3cd29207, 81eacd2b, 2392194b, a5ef728e]
---

# set npt says when it drops a TRDD that is derived from this one

## Problem

Finding R12 of the second security round of 2026-12-23. After `new --parent P --derived npt`, the command `set P npt` with another list takes the child out of `npt` and `derived-trdds` without a word. The child still names P as its parent, and P no longer waits for it. `lint` reports GRAPH-UNCLAIMED afterwards.

## Acceptance

- [x] set refuses to drop a TRDD whose parent-trdd names this one from npt, eht and derived-trdds, also a finished one, and says how it can leave when it can; two kinds of archived ones may leave: one that was never completed, or the parent would wait for it for good, and one without its derived flag, because dropping it clears its lint finding (issue 48)
- [x] a test that failed before holds it

## Notes

- 2026-12-23: the exception departs from 3P-FLD-607, which wants every derived TRDD listed. It is as narrow as issue 48 allows: nobody can add the flag to an archived TRDD, and without the exception lint would report it for good. Two wider forms were tried and withdrawn on the same day: every finished one (it can be reopened and forgotten) and every archived one (one that carries its flag would then be reported as GRAPH-UNCLAIMED for good).
- 2026-12-23: this replaces the line above. The exception for one without its flag was too narrow: with it, a parent could neither complete nor drop a derived TRDD that was cancelled or given up and archived, so it was stuck for good. Seen by running each case on scratch TRDDs, committed in 3cd29207 and never released. The advice in the messages was incomplete too: to take one out, its derived field has to be set to false, and to move one, its derived-kind has to be changed; a finished or archived one is not moved at all. Each named step is now run by a test, with lint after the last one. What lint still reports after a parent dropped an archived one is TRDD-QLJWGO0V.
- 2026-12-23: why an archived one that was never completed may leave, although 3P-FLD-607 wants every derived TRDD listed: the completion gate counts a cancelled child as open on purpose (TRDD-DHFJ9WSD, its work leaves a hole), so its parent would wait for good. Only in npt does lint advise the drop. The other way out for one without its flag would be to change the lint rule DERIVED-FLAG-MISSING for archived TRDDs; it is not taken here, because the way of issue 48 exists since 0.2.4 and lint names it. One that may leave still may not go into the other list; 81eacd2b missed that case.
- 2026-12-23: the rule is now a comparison of states: set refuses a fault in the lists that was not there before, whatever the step. Five versions that judged single steps each left a case open. tests/derived-lists.test.mjs tries 28 kinds of child in 8 places with 6 ways to set a list (1344 cases) and judges each with lint; it finds a fault in each of those five versions (2d6812cd, e337a26d, 3cd29207, 81eacd2b, 2392194b) and none in this one.
- 2026-12-23: this corrects two reasons above. The words of TRDD-DHFJ9WSD are: a parent drops a cancelled child from npt or eht, with a dated reason, before it can complete. And the lint advice to drop an archived one without its flag is from 2026-12-13 (9b7bdaec), not from 0.2.4. The other way would be a lint rule that does not report such a TRDD, with no departure from 3P-FLD-607; the USER may choose it.
- 2026-12-23: this corrects the line on the 1344 cases. Four versions of this rule and the state from before it (2d6812cd) fail the test. Lint judges the kind mismatch there; that a child is not dropped is judged by the lists themselves. Each case has one child and one open parent. The rule compares the lists of the parent only; what a later move of the child can do is a TRDD of its own.
- 2026-12-23, closing: box 1: tests/header-fields.test.mjs, the four tests of this TRDD; tests/derived-lists.test.mjs. Box 2: they fail on the build of 2d6812cd. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T13:27:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:30:27+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
