---
trdd-id: 1D8GNEJM
title: cancelling a proposal with an approver marks the work as approved
column: complete
status: archived
created: 2026-12-24T22:16:41+0100
updated: 2026-12-25T12:47:43+0100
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
approval-datetime: 2026-12-24T22:16:41+0100
---

# cancelling a proposal with an approver marks the work as approved

## Problem

Seen on 2026-12-24 with the installed 0.3.0: `move <id> cancelled --approver user` on a proposal that nobody had approved wrote approved: true with that judge and time, and the archive then keeps it for good. By 3P-FLD-504 only an approval or a refusal changes the field.

## Acceptance

- [x] cancelling with an approver leaves approved as it was, and the log line names who cancelled; held by a test that failed before
- [x] a TRDD that was approved before keeps its record when it is cancelled

## Evidence

- 2026-12-24, built for the release after 0.3.0: tests/refused-proposal-lint.test.mjs, 4 of 4; the case with an approver failed on the build before. The second box rests on the code: a record that exists is never written again.
- 2026-12-24: the second box was tried by hand with the new build: a proposal approved by user and then cancelled by main-agent kept approved: true with the judge user.
- 2026-12-25: released with 0.4.0.

## Approval log

- 2026-12-24T22:16:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T23:55:04+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 for the release after 0.3.0.
- 2026-12-24T23:55:07+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the release after 0.3.0.
- 2026-12-25T12:47:40+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:43+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
