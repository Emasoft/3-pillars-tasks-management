---
trdd-id: 8NCG22E0
title: the in-tree LOCAL design root is not gitignored in this repo
column: complete
status: archived
created: 2026-11-18T19:44:26+0100
updated: 2026-12-25T19:11:56+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T19:44:26+0100
---

# the in-tree LOCAL design root is not gitignored in this repo

## Issue
The TRDD rule gives LOCAL cards the root `<project-root>/.claude/local/design/`, "gitignored, never committed". In this repo `git check-ignore -v .claude/local/design/x` exits 1 (main session, 2026-11-18): `.gitignore` has no line for `.claude/local/`. A LOCAL card written here would show as untracked and could be committed by mistake. No LOCAL card exists here yet.
## Task
Add `/.claude/local/` to `.gitignore`, or record why this repo keeps no LOCAL corpus. Check whether the plugin's own init or docs tell other projects to ignore it.
## Acceptance
- [x] `git check-ignore -v .claude/local/design/x` names a `.gitignore` line, or the reason for not ignoring it is recorded here.

## Approval log

- 2026-11-18T19:44:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:11:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

- 2026-11-20 main agent: the Issue line "No LOCAL card exists here yet" is no longer true; a LOCAL card now exists under .claude/local/design/proposals/. Stopgap: the line .claude/local/ was added to .git/info/exclude, which git does not track and which covers this clone only. The .gitignore line waits on the USER answer about the uncommitted .gitignore lines, so the box stays open.

## Evidence

- 2026-12-25: git check-ignore -v .claude/local/design/x prints .gitignore:30:/.claude/.
