---
trdd-id: 6LLCO347
title: a move stages the rename without the changed fields, or stages nothing, and does not say so
column: backburner
status: tasked
created: 2026-12-27T00:22:01+0100
updated: 2026-12-27T00:22:01+0100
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

- [ ] after an approval of a tracked proposal the staged file is the file on disk, held by a test
- [ ] a held index lock refuses the move, names git, and leaves card and index as they were, held by a test
- [ ] an untracked card and a folder without a repository still move, held by tests

## Approval log

- 2026-12-27T00:22:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
