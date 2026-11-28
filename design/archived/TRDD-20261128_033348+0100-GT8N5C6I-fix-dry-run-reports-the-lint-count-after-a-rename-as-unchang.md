---
trdd-id: GT8N5C6I
title: fix --dry-run reports the lint count after a rename as unchanged
column: complete
status: archived
created: 2026-11-28T03:33:48+0100
updated: 2026-11-28T04:35:34+0100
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
approval-datetime: 2026-11-28T03:33:48+0100
implementation-commits: [5150772]
---

# fix --dry-run reports the lint count after a rename as unchanged

Found 2026-11-28 renaming the LOCAL card JI54NCEE (TRDD-HTWXJ3HD increment 4): trddgrep fix --path <card> --dry-run printed 'lint(JI54NCEE) before: 1 → after: 1' for a LOCAL-SUFFIX-MISSING rename, while the real fix printed 'before: 1 → after: 0' and lint then exited 0. The dry run's after count does not apply the rename it lists, so it predicts a finding that the real run clears. Fix: compute the dry-run after count on the renamed path (or say the count does not include renames).

## Approval log

- 2026-11-28T03:33:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T04:35:33+0100 — column → todo by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.
- 2026-11-28T04:35:33+0100 — column → dev by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.
- 2026-11-28T04:35:34+0100 — column → testing by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.
- 2026-11-28T04:35:34+0100 — column → ai_review by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.
- 2026-11-28T04:35:34+0100 — column → human_review by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.
- 2026-11-28T04:35:34+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix landed in 5150772; test H passes 16/16 and fails on the old code.

## Acceptance

- [x] A dry run prints only the current lint count and no after-count; the real run prints the measured before → after (5150772).
- [x] tests/scope-classifier.test.mjs test H asserts both lines and fails on the old code (5150772).
