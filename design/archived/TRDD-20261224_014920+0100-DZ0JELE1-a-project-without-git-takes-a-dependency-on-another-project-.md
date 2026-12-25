---
trdd-id: DZ0JELE1
title: a project without Git takes a dependency on another project named design for one of its own
column: complete
status: archived
created: 2026-12-24T01:49:20+0100
updated: 2026-12-24T22:12:39+0100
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

- [x] the current name of a project counts as its own, and the old name design only for a TRDD that is in this corpus; any other design:TRDD-<id> is looked up like a TRDD of another project; held by tests that failed before
- [x] the test files that sign as main-agent@design pass on the final code

## Evidence

- 2026-12-24: tests/depends-on.test.mjs failed on that refusal before the change and passes after it, 18 tests. The three files that sign as main-agent@design (biark-approval-routes, biark-header-routes, write-verbs-locks) pass on the final code.
- 2026-12-24, after a review: with the first version a TRDD could wait for itself as design:TRDD-<own id>, because it was found in its own folder and the check of circles reads only names without a project. It is refused now (0224386e, built in 513f1856). On that build tests/depends-on.test.mjs passes, 18 of 18; the new case failed before the build. The first evidence named three of the five files that sign as main-agent@design; biark-lifecycle-sinks and title-scalar were run now too, and all five pass.
- 2026-12-24: 0.3.0 (aa819a69) is published and installed. The four suite runs of that publish passed on this machine: two before the version bump (99 pytest tests each, which run every node test file) and two inside the push. On GitHub the runs of 0.3.0 failed on two other things (TRDD-HNBZOTR4).

## Approval log

- 2026-12-24T01:49:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T22:12:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released in 0.3.0, installed, and every box is met.
