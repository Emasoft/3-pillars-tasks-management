---
trdd-id: QSX4Y1PJ
title: The project rule is written twice, in the drafts mod and in the handoffs mod
column: complete
status: archived
created: 2026-11-18T11:14:29+0100
updated: 2026-12-26T08:05:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T11:14:29+0100
implementation-commits: [7ff973b6]
---

# The project rule is written twice, in the drafts mod and in the handoffs mod

## Issue

Met while building increment 1 of the handoffs mod (TRDD-0AL0B4Z0, commit 2966de0). The rule that says which folder is the project of a session (the repository root, the session root, and no project for the home folder, a filesystem root and an empty root) is written in `draftsFolder` of `hooks/requirements-drafts/logic.ts` and again in `handoffsFolder` of `hooks/handoffs/logic.ts`. Both read whole by the main session. One test of `hooks/tests/handoffs-logic.test.ts` ("the project rule is the one of the drafts folder", 18 cases) keeps them equal; the builder was not allowed to change the drafts file in that task.

## Task

Export one function from the drafts logic that answers the base and the real base or the reason for no project, and let both `draftsFolder` and `handoffsFolder` call it. The texts of the refusals stay with each caller. The test that compares the two stays until then and goes after.

## Acceptance

- [x] The rule exists once; the tests of both mods pass, each file run alone.

## Notes

- 2026-12-26: projectBase in hooks/requirements-drafts/logic.ts is the one rule; both mods call it and keep their own texts.

## Approval log

- 2026-11-18T11:14:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:05:35+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
