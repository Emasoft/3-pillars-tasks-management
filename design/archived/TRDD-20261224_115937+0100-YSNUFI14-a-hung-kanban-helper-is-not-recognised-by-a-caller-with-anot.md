---
trdd-id: YSNUFI14
title: a hung kanban helper is not recognised by a caller with another home folder
column: complete
status: archived
created: 2026-12-24T11:59:37+0100
updated: 2026-12-25T12:47:49+0100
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
approval-datetime: 2026-12-24T11:59:37+0100
---

# a hung kanban helper is not recognised by a caller with another home folder

## Problem

Left open on TRDD-3YR4FPV5 and shipped so in 0.3.0. A helper that does not answer is known by the run file, which is under the home folder. A caller of the same account whose HOME is another one does not find it, takes the holder of the port for a foreign program after 15 s and starts a second helper on the next port. The order of the USER is one helper on the whole system.

## Acceptance

- [x] a hung helper is recognised by every caller of the account, whatever HOME says, held by a test
- [x] a foreign program that takes the call and never answers still does not stop the page
- [x] an account that cannot write in its 3-pillars folder gets the helper under HOME; the test of it has passed and a release holds it

## Evidence

- 2026-12-24: the run file stands under the home folder of the account, which the system names, and no longer under HOME. When that folder is missing or cannot be written, HOME is used, for every caller alike; two callers with different HOME then still get two helpers. The first test of this only proved the override made for tests, a review found that; it now runs with the override off and an account entry of its own. Planted faults, each on a copy: with HOME in place of the account folder the test of the hung helper fails, without the fallback the test of the missing home folder fails. A foreign program that answers nothing still sends the helper to the next port (test of TRDD-3YR4FPV5). The whole test file was not run again. The card went from backburner to dev without the columns between: the fix is small and its two boxes were the plan.
- 2026-12-24, after the code of 0.3.0, in a clone, no test run yet: only a missing or read-only home and a read-only .claude were seen as unusable; a read-only 3-pillars folder ended the helper with an error. The nearest folder that is there now decides, except that the folder of the run file is still opened up when it belongs to the account, as before. A new test locks each of the four folders in turn. It comes with the release after 0.3.0.
- 2026-12-24: this card stays open after 0.3.0, until the new fallback for a read-only 3-pillars folder has passed its test and is released.
- 2026-12-25: tests/realtime-kanban-server.test.mjs, with the test that locks each of the four folders in turn, passes here and on Linux and macOS on GitHub (pull request 71). The box is met with the release.
- 2026-12-25: released with 0.4.0; CI of the released commit is green on Linux and macOS, with the test of the four locked folders.

## Approval log

- 2026-12-24T11:59:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T15:00:44+0100 — column → dev. a small fix, built while the release runs.
- 2026-12-24T15:00:55+0100 — column → testing. waits for one full suite run.
- 2026-12-25T12:47:46+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:49+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
