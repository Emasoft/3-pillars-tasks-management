---
trdd-id: IXT7OFHN
title: Edit skips the line shape rule when the previous header does not parse
column: complete
status: archived
created: 2026-12-18T13:06:43+0100
updated: 2026-12-20T12:48:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T13:06:43+0100
---

# Edit skips the line shape rule when the previous header does not parse

Code review of BIARK6KN 2026-12-18, report in reports_dev/code-reviewer. Observed with exit code 0. A line that folds into the value above is accepted together with the repair of the broken line.

## Notes

- 2026-12-19 fixed in eb6238a, not released. New test in tests/biark-header-guard.test.mjs failed first, then passed; 17 edit test files 640/640, typecheck, lint and bundle check clean. It also covers a two-step route (fold while the header is still broken, then repair). Cost: a repair step adding a line that does not parse on its own is now refused. No full suite run.
- 2026-12-19 the cost (a repair step adding a line that does not parse on its own is refused) is now pinned by a test in 4bc19fe.

## Acceptance

- [x] edit applies the line shape rule when the previous header does not parse, held by the new test in tests/biark-header-guard.test.mjs (failed first, per the card note of 2026-12-19, fix eb6238a, cost pinned in 4bc19fe). The file passed inside full run 3 of 2026-12-20 (98 Node groups). Not re-probed live today. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T13:06:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T07:27:44+0100 — column → testing. fix committed in eb6238a, full suite not run yet.
- 2026-12-20T12:48:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix held by a test that failed first; biark-header-guard passed in run 3; checklist added.
