---
trdd-id: TRJTU8O6
title: the DEFAULT_STATUSES comment names types/team.ts which this repository does not have
column: complete
status: archived
created: 2026-11-18T23:54:07+0100
updated: 2026-11-19T22:07:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T23:54:07+0100
implementation-commits: [3f7001c]
---

# the DEFAULT_STATUSES comment names types/team.ts which this repository does not have

## Issue
`src/types/task.ts` lines 25-31 say the order of the 22 default statuses "matches DEFAULT_KANBAN_COLUMNS in types/team.ts so the two sources stay aligned". `src/types/` holds only `task.ts` (listed by the main session 2026-11-18), so the comment points at a file of another project and promises an alignment nothing checks.
## Task
Reword the comment to name the source of truth in this repository (the 3-pillars spec clause it already cites), and drop the team.ts reference.
## Acceptance
- [x] The comment names no file that does not exist in this repository.

## Approval log

- 2026-11-18T23:54:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T21:52:26+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix in src/types/task.ts dispatched to a fast-worker at high effort, batched with TRDD-ESDHYA2R and TRDD-FGWU5EUR so one build covers them
- 2026-11-19T22:07:56+0100 — column → testing by main-agent@3-pillars-tasks-management. comment-only change in 3f7001c; build, check:dist and typecheck exit 0 by the worker report, dist unchanged because esbuild strips the comment
- 2026-11-19T22:07:56+0100 — column → ai_review by main-agent@3-pillars-tasks-management. no behaviour to test beyond the build; prrd-init.test.mjs 48/48 ran on the same tree
- 2026-11-19T22:07:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. main session read the task.ts diff whole: it names src/lib/trdd-vocabulary.ts, which exists, and says the spec file is not in this repo.
