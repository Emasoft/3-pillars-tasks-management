---
trdd-id: 3ZLALZFV
title: append glues a new section or entry to the Approval log when the card has no blank line above it
column: complete
status: archived
created: 2026-12-09T11:21:18+0100
updated: 2026-12-23T00:54:46+0100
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
approval-datetime: 2026-12-09T11:21:18+0100
---

# append glues a new section or entry to the Approval log when the card has no blank line above it

Found 2026-12-09 while closing DFRD0KKH (issue 54). Its fix (cf8458d) keeps one blank line only between the new line and the Approval log heading. If the card already has no blank line above its Approval log, appendToSection (src/lib/trdd-store.ts) still leaves the heading glued to the previous line, both when it creates a section (the branch near line 599 adds a single newline before the marker) and when it appends to an existing section. Card DFRD0KKH itself shows it today: its last Notes line is directly followed by the Approval log heading. Reproduce first on a scratch string, then fix.

## Acceptance

- [x] appendToSection with an Approval log and no blank line above it returns one blank line above the log heading, in both the create and the existing-section branch; a test holds it

## Notes

- Fixed on the branch in 0e79758 and 124baf6 (the new STATE block path). Not released.
- 2026-12-23 main agent: verified on the current build: append --create on a scratch card with a blank line above its Approval log, and on one without, leaves one blank line on both sides of the new section; a second append keeps it. tests/trdd-append-create-blank-line.test.mjs: 5 of 5 pass.

## Approval log

- 2026-12-09T11:21:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T00:54:40+0100 — column → testing. the fix was committed (0e79758, 124baf6) while the card stood in backburner; the columns between were not used.
- 2026-12-23T00:54:43+0100 — column → ai_review. 5 of 5 tests pass and both cases were run on the current build.
- 2026-12-23T00:54:46+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reviewed the change and its tests; the box holds.
