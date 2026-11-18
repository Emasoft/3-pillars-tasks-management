---
trdd-id: DCAM2WGC
title: The name of a debug log test of the handoffs mod says its line is masked while the line holds no secret
column: backburner
status: tasked
created: 2026-11-18T13:10:51+0100
updated: 2026-11-18T13:10:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:10:51+0100
---

# The name of a debug log test of the handoffs mod says its line is masked while the line holds no secret

## Issue

Read by the main session on 2026-11-18 in `hooks/tests/handoffs.test.ts`: the test at line 708 is named "with handoffs.debug-log on a saved handoff raises one masked line, to the debug output and to the file of the mod". Its asserted line ends with "secret values masked: 0" and holds no secret and no home folder, so the test shows where the line goes and not that it is masked. The main session ticked box 3 of TRDD-0AL0B4Z0 on this name before reading the test. Masking of a debug line is asserted elsewhere in the file (the tests at lines 387 and 482).

## Task

Either put a secret and a path under the home folder into what this test saves and assert the masked line, or take the word "masked" out of its name. The builder of mod code is the mods-expert-developer agent.

## Acceptance

- [ ] The name of the test says what the test asserts.

## Approval log

- 2026-11-18T13:10:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
