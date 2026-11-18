---
trdd-id: TCMHUJ55
title: four new non-null assertion chains in the handoffs tests
column: backburner
status: tasked
created: 2026-11-18T17:39:32+0100
updated: 2026-11-18T17:39:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T17:39:32+0100
---

# four new non-null assertion chains in the handoffs tests

## Issue
Increment 4 of TRDD-0AL0B4Z0 added 4 `ts.non-null-assertion-chain` warnings to `hooks/tests/handoffs.test.ts`: ubs counts 31, against 27 in the copy before the increment. `hooks/tests/handoffs-logic.test.ts` has 2 ubs warnings that nobody has gone through. Reported by the builder of increment 4 (issue 5 of its report, ubs runs `S/ubs-handoffs.test-r2.txt` and `S/ubs-orig-handoffs.test.txt`).
## Task
Go through the ubs warnings of both test files, and remove the non-null chains where a plain check or a helper reads as well; leave the rest with a reason.
## Acceptance
- [ ] ubs on both files shows no more warnings than before the change, and each warning left has its reason recorded on this TRDD.

## Approval log

- 2026-11-18T17:39:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
