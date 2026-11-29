---
trdd-id: Z4H8U9FA
title: the gitignore does not cover Python cache files
column: cancelled
status: archived
created: 2026-11-29T09:11:51+0100
updated: 2026-11-29T10:01:09+0100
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
approval-datetime: 2026-11-29T09:11:51+0100
---

# the gitignore does not cover Python cache files

## Issue
CPV --strict on 2026-11-29 at 35a4285 warns: .gitignore missing coverage for Python cache files (__pycache__ or *.pyc). The repo has Python scripts under scripts/.

## Acceptance
- [ ] .gitignore ignores __pycache__/ and *.pyc.
- [ ] The commit stages only that hunk of .gitignore.
- [ ] A new CPV --strict run no longer reports the warning.

## Approval log

- 2026-11-29T09:11:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:57+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
- 2026-11-29T10:01:09+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the warning is a CPV false positive, filed as claude-plugins-validation#308; .gitignore already ignores __pycache__/.

## Notes

2026-11-29 main agent: not a defect of this repo. .gitignore line 14 already holds __pycache__/. The CPV check probes the bare path __pycache__ with git check-ignore, and git applies a directory-only rule only to a path it knows is a directory: in this repo the bare path returns 1 and __pycache__/x.pyc returns 0. Filed as Emasoft/claude-plugins-validation#308. No .gitignore change: adding *.pyc would only silence a check that is already satisfied.
