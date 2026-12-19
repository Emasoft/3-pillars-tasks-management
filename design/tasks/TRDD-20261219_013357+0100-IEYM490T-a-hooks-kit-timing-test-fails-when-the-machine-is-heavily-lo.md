---
trdd-id: IEYM490T
title: a hooks kit timing test fails when the machine is heavily loaded
column: backburner
status: tasked
created: 2026-12-19T01:33:57+0100
updated: 2026-12-19T01:36:34+0100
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
approval-datetime: 2026-12-19T01:33:57+0100
---

# a hooks kit timing test fails when the machine is heavily loaded

The full run of 2026-12-19 on 9281969 failed the quoted-value reader linearity test in hooks/tests/logic.test.ts, one shape taking over 60000 ms. Load was about 90 on 14 cores from other sessions. The publish gate runs this test, so a loaded machine blocks a release. Do not raise the limit to get a pass. A measure of growth rather than wall time would be the candidate, after a design.

## Notes

- 2026-12-19 main agent: corrects the body. The cause is not established. Load was read only after the run ended, and the test code records at most 13.7 s per measurement, three per shape, at load 52 to 124, which stays under the 60000 ms limit. A slow path or a newer test runner is as open as load. Next step is a run of that test file alone.

## Approval log

- 2026-12-19T01:33:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
