---
trdd-id: G098RZO6
title: Edit refuses to turn the last broken line after a protected block into a comment
column: complete
status: archived
created: 2026-12-18T15:18:02+0100
updated: 2026-12-20T12:48:55+0100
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
approval-datetime: 2026-12-18T15:18:02+0100
---

# Edit refuses to turn the last broken line after a protected block into a comment

BIARK6KN 2026-12-18, run on scratch cards with | and > blocks. Cause read from the code, not proven, readEntry adds its closing key only when another entry follows, so the block's final line break differs before and after. The worker report names a related gap when the guarded entry is last and has stray rows of its own.

## Notes

- 2026-12-19 fixed and committed on fix/release-readiness, not released. Reproduced by a failing test first. The first fix let a comment row be deleted in front of an indented row, which is now refused and tested. 17 edit test files 641/641, typecheck, lint and bundle check clean. No full suite run.
- 2026-12-19 widened in 4bc19fe: the column key, trailing blank rows and the keep block are now covered; biark-header-guard 34/34. The fix relaxes one freeze (a column-0 comment row after a block value), narrowed after the first attempt was too broad.

## Acceptance

- [x] edit may turn the last broken line after a protected block into a comment, while a comment row in front of an indented row stays refused, held by tests/biark-header-guard.test.mjs (failed first, per the card note of 2026-12-19, widened in 4bc19fe). The file passed inside full run 3 of 2026-12-20 (98 Node groups). Not re-probed live today. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T15:18:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T07:33:24+0100 — column → testing. fix committed, full suite not run yet.
- 2026-12-20T12:48:55+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix held by a test that failed first; biark-header-guard passed in run 3; checklist added.
