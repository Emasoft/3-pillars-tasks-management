---
trdd-id: PSSTIBEL
title: the kanban page shows a project of eight letters in capitals as if it were a TRDD id
column: complete
status: archived
created: 2026-12-26T16:40:22+0100
updated: 2026-12-26T16:51:16+0100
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
approval-datetime: 2026-12-26T16:40:22+0100
implementation-commits: [c09b1479]
---

# the kanban page shows a project of eight letters in capitals as if it were a TRDD id

blockersOf in scripts/realtime-kanban/projects.mjs reads any eight letters as an id, so a card that waits for the project overseer shows OVERSEER. The project form is 3P-FLD-201; kanbangrep had the same fault for an hour (TRDD-7E2K4H6Q). On 2026-12-26 no card of 5,651 on this machine holds such a name.

## Acceptance

- [x] a card with depends-on shows such a project as it is written, and an older header still shows a bare id in capitals; held by a test

## Notes

2026-12-26, a correction: kanbangrep had the fault from its first version until the fix of that day, not for an hour.
2026-12-26: fixed in c09b1479, after the tree of 0.5.0 was made, so it comes with the release after it.

## Approval log

- 2026-12-26T16:40:22+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T16:47:32+0100 — column → dev by main-agent@3-pillars-tasks-management. small, taken while the release waits for GitHub. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-26T16:51:16+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the test fails with the fix off and passes with it; 47 of 47 in the file. Skipped testing, ai_review (--allow-skip).
