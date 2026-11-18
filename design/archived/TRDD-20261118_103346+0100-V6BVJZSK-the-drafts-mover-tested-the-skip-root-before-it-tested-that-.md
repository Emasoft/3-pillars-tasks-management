---
trdd-id: V6BVJZSK
title: The drafts mover tested the skip root before it tested that the recorded root is absolute
column: complete
status: archived
created: 2026-11-18T10:33:46+0100
updated: 2026-11-18T10:44:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:46+0100
implementation-commits: [b21381e]
---

# The drafts mover tested the skip root before it tested that the recorded root is absolute

## Issue

Found by the harness review on 2026-11-18 in commit e623d97: `decide()` of `skills/mods-requirements-drafts-list/scripts/move_old_drafts.py` resolved the recorded root with `os.path.realpath` and tested `--skip-root` BEFORE it tested `os.path.isabs`. A draft with a relative `project-root` was therefore resolved against the working directory of the script and could be reported `skipped` by accident. The main session read the script whole and did not see it. A fix (the absolute test first, one more test) was dispatched to a worker the same day.

## Task

Verify the worker's fix (the test file run alone, the diff read whole, the new test red on the old order) and commit it with this card's id.
DONE in b21381e (2026-11-18): the fix of the worker was verified by the main session (the diff read whole; the test file run alone, 16 passed; the new test against the old order on a scratch copy, 1 failed with 'skipped' != 'project folder not found').

## Acceptance

- [x] The absolute-path test precedes the skip test; a test with a relative root and a matching `--skip-root` passes and is red on the old order.

## Approval log

- 2026-11-18T10:33:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T10:44:44+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Fixed in b21381e and verified by the main session (16 passed, the new test red on the old order); the acceptance box is ticked..
