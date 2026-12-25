---
trdd-id: CZX8MP25
title: Node tests give up after 10 to 30 seconds on a loaded machine
column: backburner
status: tasked
created: 2026-12-25T07:52:52+0100
updated: 2026-12-25T07:56:24+0100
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
- [ ] a release run passes the push gate on this machine

## Approval log

- 2026-12-25T07:52:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
