---
trdd-id: P5IZGDDG
title: a test of the install lock fails when the machine is slow
column: complete
status: archived
created: 2026-12-25T07:43:00+0100
updated: 2026-12-25T07:48:01+0100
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
approval-datetime: 2026-12-25T07:43:00+0100
---

# a test of the install lock fails when the machine is slow

Found on 2026-12-25 at a load of about 150: "a lock whose session runs is left while younger than staleMs, and broken once older" in tests/plugin-setup-scripts.test.mjs failed, because the age of the lock was read as 607 s and at most 606 were allowed. The test ages a lock to 601 s and starts another process that reads the age; that start took more than 5 s. The lock did what it should.

## Done when

- [x] the helper that checks the age allows a minute, and says why

## Approval log

- 2026-12-25T07:43:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T07:48:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. one line of a test, fixed and run in one step. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
