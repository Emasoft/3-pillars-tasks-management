---
trdd-id: 1X5MAUMW
title: Fix appends the gitignore line before the header guard can refuse
column: complete
status: archived
created: 2026-12-18T13:06:44+0100
updated: 2026-12-20T13:27:00+0100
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
approval-datetime: 2026-12-18T13:06:44+0100
---

# Fix appends the gitignore line before the header guard can refuse

Code review of BIARK6KN 2026-12-18, report in reports_dev/code-reviewer. Inferred from src/lib/trdd-doctor.ts, not reproduced. A refused repair of a local card can still change the gitignore file.

## Acceptance

- [x] a header-guard-refused fix of a local card leaves .gitignore and the card name untouched, held by a test red on the old build (box added 2026-12-20 by the main agent)

## Notes

- 2026-12-20 reproduced on the branch build (local card without suffix, divergent fence: fix exit 2 and .gitignore created). Fix: the rename planning only CHECKS the ignore (dry form); the real append runs after the header guard accepts the card, and a failure there skips the card. New tests/fix-refused-local-writes-no-gitignore.test.mjs: red on the old build (1 of 2), green after. 147 + 150 neighbour tests pass; build, check:bundles, typecheck exit 0. Behaviour change: a real run's note now says the ignore line 'is added' (it is written just before the file write).

## Approval log

- 2026-12-18T13:06:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:27:00+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reproduced, fixed, red-green test.
