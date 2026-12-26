---
trdd-id: XXFK04KG
title: The two drafts skills say the folder is git-tracked which holds only once the user commits it
column: complete
status: archived
created: 2026-11-18T10:09:33+0100
updated: 2026-12-26T05:50:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:33+0100
implementation-commits: [ccc10f95]
---

# The two drafts skills say the folder is git-tracked which holds only once the user commits it

## Issue

Met on 2026-11-18 while reviewing increment 4 of TRDD-4CMN5E0B (commit 9827711). Both `skills/mods-requirements-drafts-list/SKILL.md` and `skills/mods-requirements-drafts-search/SKILL.md` say the drafts folder "is part of the project and is git-tracked with it". The mod never stages or commits a draft, a project may ignore the folder, and a project may have no git at all, so the sentence is true only after the user commits the folder. The wording came from the brief of the main session; the builder flagged it in its report.

## Task

Reword both sentences: the folder is inside the project and is meant to be committed with it; the mod never stages or commits a draft.

## Acceptance

- [x] Neither SKILL.md states as a fact that the folder is tracked.

## Notes

- 2026-12-26: both SKILL.md say that the folder is meant to be committed and that nothing commits it by itself.

## Approval log

- 2026-11-18T10:09:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:50:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
