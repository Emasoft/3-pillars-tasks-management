---
trdd-id: AQBQCTH8
title: a TRDD listed in derived-trdds can be finished while it names no parent
column: complete
status: archived
created: 2026-12-24T02:34:26+0100
updated: 2026-12-24T22:12:46+0100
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
approval-datetime: 2026-12-24T02:34:26+0100
---

# a TRDD listed in derived-trdds can be finished while it names no parent

## Problem

Seen on 2026-12-24 with the CLI of commit dc395622, on a scratch corpus. An open parent lists a child in `eht` and `derived-trdds`; the child has no `parent-trdd`. `validate` reports DERIVED-PARENT-MISMATCH on the parent. `move <child> complete` is accepted and archives the child, which can never be changed again. The error stays on the parent, and only taking the child out of both lists clears it: then the record that 3P-FLD-607 asks for is lost. The gate of TRDD-LESB9C8R looks at a child without `derived: true` only when it names its parent.

A parent that lists the child in `eht` alone, without `derived-trdds`, gives no finding at all. That is how an older header looks, so what lint says about it has to be decided with 3P-FLD-607 at hand.

## Acceptance

- [x] a TRDD that an open one lists in `derived-trdds` is not completed while it names no parent, and the refusal gives the commands that put it right; held by a test that failed before
- [x] a child that two TRDDs list gets a message that names both; one that names another parent is not stopped, because then the list is wrong and the open TRDD can still be corrected
- [x] what lint says about a child listed in `npt` or `eht` alone is decided from the spec and written here

## Decision

By 3P-FLD-608 a TRDD is derived from another one when its own `parent-trdd` says so, and `npt` may name one that was not created for it. So lint says nothing about a child that stands in `npt` or `eht` alone and names no parent: it cannot know that a parent is missing, and the work waits for the child either way. One that is cancelled or superseded is not stopped: its parent drops it.

## Evidence

- 2026-12-24, 513f1856: tests/derived-lists.test.mjs 8 of 8, over every place in the lists, both ways to complete, and with and without `derived: true`; two of the tests fail on the source before the change. Its first run found that `fix` of the child alone was not enough when only `derived-trdds` names it, so the refusal names `fix` of the parent first. The same steps were taken by hand with the built tool, and validate had nothing to report.
- 2026-12-24, a7a96b05: the full suite in the publish found a fault of this change: one TRDD without read permission in tasks or proposals made every move to a completed column fail. Such a file is named on stderr now and the move goes on; tests/write-verbs-review.test.mjs holds it. 119 tests in the six files around it pass. The test file had not been run before the change was committed.
- 2026-12-24, after a review: for a derived TRDD and for a parent the same failure was left, because loadCorpus stops at a file it cannot read. The write gates leave such a file out now and name it, and a listing one with a damaged header too. The price: what that file may hold against the move is not seen, so a wrong link can still be frozen in that case. All 31 test files that move, archive or load TRDDs pass, 642 of 642, at load averages of 185 to 270.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4).

## Approval log

- 2026-12-24T02:34:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T10:01:55+0100 — column → dev. built on 2026-12-24.
- 2026-12-24T10:02:22+0100 — column → testing. waits for one full suite run.
- 2026-12-24T22:12:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
