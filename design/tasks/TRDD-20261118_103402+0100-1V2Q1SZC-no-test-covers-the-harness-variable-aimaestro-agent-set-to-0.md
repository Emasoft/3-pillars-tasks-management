---
trdd-id: 1V2Q1SZC
title: No test covers the harness variable AIMAESTRO_AGENT set to 0 any more
column: dev
status: tasked
created: 2026-11-18T10:34:02+0100
updated: 2026-11-20T00:41:13+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:34:02+0100
---

# No test covers the harness variable AIMAESTRO_AGENT set to 0 any more

## Issue

Met on 2026-11-18 (commit b633b5c). The deleted harness-skip test of `tests/installer.test.mjs` was the only one that ran the installer with `AIMAESTRO_AGENT=0`. A worker first reported that another test covers it; that was false (that test sets the value 1). The installer no longer reads the variable, so any value must install.

## Task

Add the value 0 to the test that runs the installer under each harness variable.

## Acceptance

- [ ] One test runs the installer with `AIMAESTRO_AGENT=0` and expects the rules.

## Approval log

- 2026-11-18T10:34:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T00:41:12+0100 — column → design by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:13+0100 — column → todo by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:13+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:13+0100 — column → plan by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:13+0100 — column → dispatch by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
- 2026-11-20T00:41:13+0100 — column → dev by main-agent@3-pillars-tasks-management. one worker in worktree w-6EM6C0EH takes both cards (same test file).
