---
trdd-id: DCAM2WGC
title: The name of a debug log test of the handoffs mod says its line is masked while the line holds no secret
column: complete
status: archived
created: 2026-11-18T13:10:51+0100
updated: 2026-11-18T14:41:06+0100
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
implementation-commits: [ef5ce18]
---

# The name of a debug log test of the handoffs mod says its line is masked while the line holds no secret

## Issue

Read by the main session on 2026-11-18 in `hooks/tests/handoffs.test.ts`: the test at line 708 is named "with handoffs.debug-log on a saved handoff raises one masked line, to the debug output and to the file of the mod". Its asserted line ends with "secret values masked: 0" and holds no secret and no home folder, so the test shows where the line goes and not that it is masked. The main session ticked box 3 of TRDD-0AL0B4Z0 on this name before reading the test. Masking of a debug line is asserted elsewhere in the file (the tests at lines 387 and 482).

## Task

Either put a secret and a path under the home folder into what this test saves and assert the masked line, or take the word "masked" out of its name. The builder of mod code is the mods-expert-developer agent.

## Acceptance

- [x] The name of the test says what the test asserts.

## Approval log

- 2026-11-18T13:10:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T14:41:06+0100 — COMPLETE by main-agent@3-pillars-tasks-management. The one box is met by commit ef5ce18: the test is renamed and now asserts what its name says, with a secret and a home path masked in both sinks..

## Work done (2026-11-18)

DONE in commit ef5ce18 (increment 3 of TRDD-0AL0B4Z0). The first way was taken, with a finding of the builder: the line of a save holds counts, a file name under the base and the trigger, so nothing in it can be masked; the line of the mod that carries outside text is the reason git gave. The test now has a git that fails with a path under the home folder and a token in stderr, asserts both lines, masked, in the debug output and in the file of the mod, and asserts that no line and no file holds the token or the home folder. New name: "with handoffs.debug-log on the lines of a save go to the debug output and to the file of the mod, and what git wrote is masked in both: the home folder and a secret". LIMIT, by the builder's mutants: in this test file the masking of the mod itself cannot be told from the second masking the debug-log mod applies (a mutant that unmasks only the mod's line passes here and fails 2 tests of `hooks/tests/handoffs-logic.test.ts`, where the mod's own masking is pinned). Run by the main session on the committed tree: 34 pass 0 fail.
