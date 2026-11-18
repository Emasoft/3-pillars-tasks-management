---
trdd-id: HR2XXX8C
title: A draft whose recorded project is a deleted worktree stays in the old folder
column: backburner
status: tasked
created: 2026-11-18T10:34:08+0100
updated: 2026-11-18T10:34:08+0100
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
---

# A draft whose recorded project is a deleted worktree stays in the old folder

## Issue

Met on 2026-11-18 while designing the mover (TRDD-DLD9SKY0, commit e623d97). A draft whose `project-root` no longer exists is reported `project folder not found` and stays in the old folder. Many old roots are linked worktrees under `.claude/worktrees/` that were removed since; their repository still exists, but the mover cannot know which one from the recorded path alone.

## Task

Count such drafts in the plan run. Decide with the USER: leave them, or map a root of the form `<repo>/.claude/worktrees/<name>` to `<repo>` when `<repo>` is an existing repository.

## Acceptance

- [ ] The decision is on this card; the mover does it, with a test.

## Approval log

- 2026-11-18T10:34:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
