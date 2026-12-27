---
trdd-id: 61DOAPLL
title: The test file hooks/tests/logic.test.ts took 246 s in one single-file run
column: cancelled
status: archived
created: 2026-11-18T11:23:22+0100
updated: 2026-12-27T17:04:46+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:23:22+0100
---

# The test file hooks/tests/logic.test.ts took 246 s in one single-file run

## Issue

Seen by the main session on 2026-11-18 at commit 2966de0: `hooks/tests/logic.test.ts`, run alone on a staged copy with `claude plugin test`, printed "Ran 50 tests across 1 file. [246.56s]", 50 pass, 0 fail. In the same command the other three test files of the drafts mod took 4.25 s, 2.80 s and 1.19 s, and the handoffs test file took 0.16 s in a run a few minutes earlier. Other work ran on the machine at the same time (two workers, one of them starting probe sessions). The durations of earlier runs of this file were not kept, so it is not known whether this is the file or the load of the machine.

## Task

1. Run the file alone twice on a quiet machine and keep the durations.
2. If it is slow again, find the test: the redactor patterns of `hooks/requirements-drafts/logic.ts` on a long input are the first suspect (a pattern that backtracks).

## Acceptance

- [ ] Two timed runs are on this TRDD, and the slow test is named or the load of the machine is shown to be the cause.

## Approval log

- 2026-11-18T11:23:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:04:46+0100 — CANCELLED by main-agent@3-pillars-tasks-management. The slow tests were the linear-time tests of redact, now in redact-linear-a to -d; hooks/tests/logic.test.ts holds none of them any more. The two timed runs and the share of the load are on TRDD-IEYM490T. The box cannot be met as written.
