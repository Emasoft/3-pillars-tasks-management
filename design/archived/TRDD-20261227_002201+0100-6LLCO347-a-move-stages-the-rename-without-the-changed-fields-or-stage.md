---
trdd-id: 6LLCO347
title: a move stages the rename without the changed fields, or stages nothing, and does not say so
column: complete
status: archived
created: 2026-12-27T00:22:01+0100
updated: 2026-12-27T07:17:42+0100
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
approval-datetime: 2026-12-27T00:22:01+0100
---

# a move stages the rename without the changed fields, or stages nothing, and does not say so

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. move <id> planned on a tracked proposal prints that the rename is staged, and the staged part has no approval field: a commit of the index records an unapproved card in tasks. With .git/index.lock held, archive falls back to a plain rename, says archived, exits 0, and nothing is staged.

## Design

- Approving stages the changed file as archiving does (stageMovedFile in src/lib/trdd-store.ts).
- The plain rename stays the way for an untracked file and for a folder that is no repository, and only for these. On any other failure of git the move is refused before the file is touched, with the words of git.

## Acceptance

- [x] after an approval of a tracked proposal the staged file is the file on disk, held by a test
- [x] a held index lock refuses the move, names git, and leaves card and index as they were, held by a test
- [x] an untracked card and a folder without a repository still move, held by tests

## Notes

2026-12-27, two points that the builder left open, decided by the main agent. First: when git has moved the file and the staging of its changed fields fails, the verb says so in one line with the command that stages it, and exits 0, since the move is done. Second: set title asks git in the same way as a move, so a plain rename is only for an untracked file or without a repository, and any other failure is refused before the file is touched.

## Approval log

- 2026-12-27T00:22:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:17:42+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
