---
trdd-id: BQ2Y2NNT
title: The reports folder is gitignored here although the shipped rule and the USER's rule call it git-tracked
column: complete
status: archived
created: 2026-11-18T09:24:48+0100
updated: 2026-12-26T03:19:32+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T09:24:48+0100
---

# The reports folder is gitignored here although the shipped rule and the USER's rule call it git-tracked

## Issue

On 2026-11-18 a worker wrote its final report to `reports/sonnet-worker/` and the file did not show in `git status`. `git check-ignore -v` on it prints `.gitignore:3:reports/`. Step 11 of the rule this plugin ships (`rules/trdd-design-tasks.md`) says a report "lives in `reports/` (git-tracked, succinct, run through `sanitize-reports`; raw or private material goes to gitignored `reports_dev/`)", and the USER's own rule set says the same: `reports/` is tracked, `reports_dev/` is ignored. Here both are ignored (`.gitignore` lines 3 and 4). So a final report of this repository cannot be committed, and a brief that tells a worker "final report to reports/" promises a tracked file that is not one.

## Task

Decide with the USER whether `reports/` becomes tracked here. If yes: remove the ignore line, look at what the folder holds today before anything is staged (nothing in it was written to be public), run `sanitize-reports` on each file kept, and stage by name. If no: say so in this repository's own notes, so that briefs name `reports_dev/`.

## Acceptance

- [x] `reports/` is tracked and its kept files are sanitized, or the decision to keep it ignored is written down where a brief author reads it.

## Notes

- 2026-12-26: reports/ is tracked since commit 47265a64. sanitize-reports run today on a copy of each of the nine tracked files changes none.

## Approval log

- 2026-11-18T09:24:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T03:19:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. tracked and sanitized. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
