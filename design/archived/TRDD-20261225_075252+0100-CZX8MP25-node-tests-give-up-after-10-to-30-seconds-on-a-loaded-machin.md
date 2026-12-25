---
trdd-id: CZX8MP25
title: Node tests give up after 10 to 30 seconds on a loaded machine
column: complete
status: archived
created: 2026-12-25T07:52:52+0100
updated: 2026-12-25T12:48:57+0100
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
approval-datetime: 2026-12-25T07:52:52+0100
---

# Node tests give up after 10 to 30 seconds on a loaded machine

The release run of 0.4.0 passed all gates on 2026-12-25 and was refused at the push, because three tests of the step runner (tests/plugin-setup-scripts.test.mjs) had waited 10 s for a process to start: "the step never started". The same tests had passed twice in the same run, and the load of the machine was between 130 and 280. Nine test files hold such limits of 10 to 30 s. They only guard against a hang; none of them checks a time.

## Done when

- [x] no limit in the Node tests that only guards against a hang is under a minute
- [x] a release run passes the push gate on this machine
Evidence, 2026-12-25: with limits of 60 s the third release run of the day passed the push gate at a load above 120 and released 0.4.0. The second run had passed the tests too and stopped at a heading in the changelog.

## Approval log

- 2026-12-25T07:52:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:48:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes are met; the change was built and released with 0.4.0 before the columns were walked. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
