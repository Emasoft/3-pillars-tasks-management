---
trdd-id: DZ0JELE1
title: a project without Git takes a dependency on another project named design for one of its own
column: testing
status: tasked
created: 2026-12-24T01:49:20+0100
updated: 2026-12-24T02:06:42+0100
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
approval-datetime: 2026-12-24T01:49:20+0100
---

# a project without Git takes a dependency on another project named design for one of its own

## Problem

Found by the review of TRDD-H5RISNDC, 2026-12-24. A project without Git and project-id answers to its folder name and still to the old name design. Since then `set depends-on design:TRDD-<id>` in such a project is refused as a TRDD of the project itself, although it may mean another project without Git. That TRDD-H5RISNDC says such a dependency is still found holds only for a project that has a name of its own. Its box was also narrowed while it was ticked: a LOCAL root under .claude/projects keeps the name design, because its folder name would put the account name into every TRDD.

## Acceptance

- [x] only the current name of a project counts as its own; design:TRDD-<id> is looked up like any other project, held by a test that failed before
- [x] the test files that sign as main-agent@design pass on the final code

## Evidence

- 2026-12-24: tests/depends-on.test.mjs failed on that refusal before the change and passes after it, 18 tests. The three files that sign as main-agent@design (biark-approval-routes, biark-header-routes, write-verbs-locks) pass on the final code.

## Approval log

- 2026-12-24T01:49:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
