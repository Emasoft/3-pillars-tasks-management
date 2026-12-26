---
trdd-id: ZJ8GP4RS
title: the test suite leaves room for the other work on the machine
column: backburner
status: tasked
created: 2026-12-26T18:27:02+0100
updated: 2026-12-26T18:27:02+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T18:27:02+0100
---

# the test suite leaves room for the other work on the machine

From GitHub issue #74 (https://github.com/Emasoft/3-pillars-tasks-management/issues/74): npm test runs one test file for each core less one, 13 on this Mac, and took 4 to 7.8 of 14 cores while other sessions worked. On the same day a timed mod test of this project failed under such a load.

## Acceptance

- [ ] npm test runs at most half as many files at once as there are cores on a machine of a person, and as many as before on GitHub; a variable sets another number
- [ ] the time of the whole suite and the cores it takes are measured before and after, and stand here
- [ ] issue 74 is answered after the release that holds it

## Approval log

- 2026-12-26T18:27:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
