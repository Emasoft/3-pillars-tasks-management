---
trdd-id: CZRIZMOT
title: Two guards of the drafts mover have no test
column: complete
status: archived
created: 2026-11-18T10:26:41+0100
updated: 2026-12-26T05:50:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:26:41+0100
implementation-commits: [ccc10f95]
---

# Two guards of the drafts mover have no test

## Issue

Met on 2026-11-18 while verifying the mover of old requirement drafts (TRDD-DLD9SKY0, commit e623d97). In `skills/mods-requirements-drafts-list/scripts/move_old_drafts.py` two guards are not covered by `tests/test_move_old_drafts.py`: (1) `copy_checked` reads the destination back after the write and compares it byte for byte with the source; a mutant with that compare switched off passed all 15 tests (run by the main session on a scratch copy). (2) `keep_original` refuses to rename an original onto a file of the same name already in the kept folder; no test builds that state. ACCEPTED AS A RISK for the commit: the owner's rule is no mocks, and a write that comes back altered cannot be produced with real files.

## Task

Decide how guard (1) can be tested without a mock (for example a destination on a read-back that differs because the folder is a FIFO or a full file system is not portable; a seam that takes the reader as an argument is a design change), or write on this card that it stays untested and why. Add a real-file test for guard (2): a kept folder of the same stamp cannot be made on purpose, so the test may need the stamp as an argument.

## Acceptance

- [x] Guard (2) has a test that goes red when the guard is removed; guard (1) has one, or the card says why it has none.

## Notes

- 2026-12-26: guard (2) has a test that goes red without it. Guard (1), the compare after the read back, has none: real files cannot make a finished write read back altered, mocks are not allowed, and a replaceable reader would be a change of the design made only for a test.

## Approval log

- 2026-11-18T10:26:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:50:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
