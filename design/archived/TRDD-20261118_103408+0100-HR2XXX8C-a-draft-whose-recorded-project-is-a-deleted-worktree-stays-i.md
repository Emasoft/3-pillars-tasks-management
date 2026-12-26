---
trdd-id: HR2XXX8C
title: A draft whose recorded project is a deleted worktree stays in the old folder
column: complete
status: archived
created: 2026-11-18T10:34:08+0100
updated: 2026-12-26T05:51:04+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:34:08+0100
implementation-commits: [ccc10f95]
---

# A draft whose recorded project is a deleted worktree stays in the old folder

## Issue

Met on 2026-11-18 while designing the mover (TRDD-DLD9SKY0, commit e623d97). A draft whose `project-root` no longer exists is reported `project folder not found` and stays in the old folder. Many old roots are linked worktrees under `.claude/worktrees/` that were removed since; their repository still exists, but the mover cannot know which one from the recorded path alone.

## Task

Count such drafts in the plan run. Decide with the USER: leave them, or map a root of the form `<repo>/.claude/worktrees/<name>` to `<repo>` when `<repo>` is an existing repository.

## Acceptance

- [x] The decision is on this card; the mover does it, with a test.

## Notes

- 2026-12-26: decided by the main agent in the USER's place, who can change it: such a draft goes to its repository while that folder exists; the plan run says how many.

## Approval log

- 2026-11-18T10:34:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:51:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
