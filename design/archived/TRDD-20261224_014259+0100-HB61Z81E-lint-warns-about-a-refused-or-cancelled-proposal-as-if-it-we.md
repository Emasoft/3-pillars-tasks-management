---
trdd-id: HB61Z81E
title: lint warns about a refused or cancelled proposal as if it were work without approval
column: complete
status: archived
created: 2026-12-24T01:42:59+0100
updated: 2026-12-24T22:12:35+0100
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
approval-datetime: 2026-12-24T01:42:59+0100
---

# lint warns about a refused or cancelled proposal as if it were work without approval

## Problem

Issue 70, from the secrets-shield-core project, 2026-12-23. A proposal that the USER refused stays in design/proposals with `column: refused` and `approved: false`, as the rules want it. Lint reports APPROVAL-UNAPPROVED-IN-WORK-ZONE and says that it still waits for the approver. Three TRDDs there have the warning, and only a false `approved: true` would silence it. The rule excepts `proposal` and `superseded` alone, so a proposal that is cancelled without an approver being named has the same warning, and once archived nobody can clear it. None was found in design/archived of the projects in the Code folder; other places were not searched.
A cancelled TRDD has no such warning in any folder, also one that was given up after work on it began. While it was worked on, lint reported it; once it is cancelled nothing waits for the approver, and in the archive nobody could clear the warning.

## Acceptance

- [x] a refused proposal and a cancelled one have no such warning; an unapproved TRDD in any working or completed column still has it
- [x] a test that failed before holds it
- [x] issue 70 is answered once the fix is published

## Evidence

- 2026-12-24: tests/refused-proposal-lint.test.mjs, 3 tests. Two fail on the build of 0.3.0, all pass on the new one; the third holds that an unapproved TRDD in dev or complete is still reported.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4). Issue 70 is answered and closed. With the installed trddgrep a refused and a cancelled proposal give no such warning.

## Approval log

- 2026-12-24T01:42:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T22:12:35+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
