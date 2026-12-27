---
trdd-id: XR2TYSMX
title: a new section is written inside a fenced code block
column: complete
status: archived
created: 2026-12-27T00:22:06+0100
updated: 2026-12-27T07:18:02+0100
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
approval-datetime: 2026-12-27T00:22:06+0100
---

# a new section is written inside a fenced code block

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. append <id> STATE "- x" --create on a card whose text has a fenced block with a line that looks like a heading puts the section and the line into the block. firstSection and lastSection of src/lib/trdd-store.ts do not use the fence mask that findHeadingLine uses.

## Acceptance

- [x] with a heading-like line in a fenced block at the start and at the end of a card, the new section stands outside the block, held by tests

## Notes

2026-12-27, tried on 0.5.0: both cases, a block at the start with STATE and one at the end with Notes.

## Approval log

- 2026-12-27T00:22:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:18:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
