---
trdd-id: VKULA5PF
title: The drafts script reads a bare repository folder as the project
column: backburner
status: tasked
created: 2026-11-18T10:09:32+0100
updated: 2026-11-18T10:09:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:09:32+0100
---

# The drafts script reads a bare repository folder as the project

## Issue

Met on 2026-11-18 while building increment 4 of TRDD-4CMN5E0B (commit 9827711). `default_base()` takes the first `worktree` line of `git worktree list --porcelain` as the main working tree. In a bare repository with linked worktrees that line names the bare folder, which has no working tree and no `design/` folder, so the list skill would answer "folder not found" from every worktree. Reasoned from the git output format by the builder and the main session; not run, no test covers it. What the mod (`$.session.repo().root`) answers in that layout is not known either; it can only be seen live.

## Task

Run the script and, when a live load is allowed, the mod in a bare repository with one linked worktree; make both read the same folder, or write the limit down in both SKILL.md.

## Acceptance

- [ ] A test builds that layout under `tmp_path` and asserts what the script reads; the mod's answer is recorded, or the card says it waits for a live load.

## Approval log

- 2026-11-18T10:09:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
