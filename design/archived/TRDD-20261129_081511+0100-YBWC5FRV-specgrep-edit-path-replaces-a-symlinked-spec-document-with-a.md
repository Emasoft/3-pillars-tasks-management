---
trdd-id: YBWC5FRV
title: specgrep edit --path replaces a symlinked spec document with a regular-file copy
column: complete
status: archived
created: 2026-11-29T08:15:11+0100
updated: 2026-12-25T19:30:39+0100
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
approval-datetime: 2026-11-29T08:15:11+0100
implementation-commits: [10faa74]
---

# specgrep edit --path replaces a symlinked spec document with a regular-file copy

From GitHub issue #29 (https://github.com/Emasoft/3-pillars-tasks-management/issues/29); read the issue for the full report. The issue was moved here from Emasoft/ai-maestro on 2026-11-29, or filed here that day.

## Approval log

- 2026-11-29T08:15:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: related TRDD-1GHIKENX (introduced edit --path), TRDD-MMZ0RZGM (symlink policy of kanbangrep reads), TRDD-4A7C2Z8B (fix --path realpath). Reproduced on 0.2.4 (issue #29 comment).
- 2026-12-25T19:30:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. released. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Acceptance

- [x] Path edits preserve file aliases to a regular listed document inside the corpus and refuse an outside target without changing the link or target.
- [x] Close GitHub issue #29 after the fix ships.

## Notes

10faa74 covers --path only. The focused path tests passed 20 of 20; they do not exercise a concurrent external path swap.

## Evidence

- 2026-12-25: the change is in v0.4.0 (src/lib/pillar/cli.ts) and GitHub issue 29 is closed since 2026-12-03.
