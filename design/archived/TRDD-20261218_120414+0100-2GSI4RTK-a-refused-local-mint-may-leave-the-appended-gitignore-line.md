---
trdd-id: 2GSI4RTK
title: A refused local mint may leave the appended gitignore line
column: complete
status: archived
created: 2026-12-18T12:04:14+0100
updated: 2026-12-20T13:19:37+0100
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
approval-datetime: 2026-12-18T12:04:14+0100
---

# A refused local mint may leave the appended gitignore line

Found 2026-12-18 during BIARK6KN. new with local scope appends the ignore line before the title check can refuse the mint. Inferred from the code by the implementation worker, not reproduced.

## Acceptance

- [x] a refused new --local mint leaves no .gitignore line and no zone folder, held by a test red on the old build (box added 2026-12-20 by the main agent)

## Notes

- 2026-12-20 reproduced on the branch build (new --local --title 123 exit 2 'nothing written', .gitignore holds the line). Fixed in trdd-create.ts: ignore step and mkdir now run after the title round trip. tests/local-mint-refused-writes-nothing.test.mjs: red on the old build (1 of 2), green after build; with local-card-move and set-title-rename 11/11. build, check:bundles, typecheck exit 0. Only the title refusal was moved before; other refusals after the ignore step were not checked.

## Approval log

- 2026-12-18T12:04:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T12:04:20+0100 — column → todo. shortcoming found for the active goal, ready to work.
- 2026-12-20T13:19:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fixed, red then green test.
