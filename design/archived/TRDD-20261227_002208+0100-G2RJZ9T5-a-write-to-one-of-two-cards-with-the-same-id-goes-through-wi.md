---
trdd-id: G2RJZ9T5
title: a write to one of two cards with the same id goes through without a word
column: complete
status: archived
created: 2026-12-27T00:22:08+0100
updated: 2026-12-27T07:17:54+0100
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
approval-datetime: 2026-12-27T00:22:08+0100
---

# a write to one of two cards with the same id goes through without a word

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. With two files of one id in tasks, set writes the first and says nothing; only the verb archive refuses a duplicate.

## Design

- Every verb that writes refuses when the id has more than one file in the scope, and names the files. Reading goes on and says that there are two. lint already or from now on reports the pair as an error.

## Acceptance

- [x] set, append, edit, check-box, move, archive and fix refuse and change no file, held by a test over all of them
- [x] lint names both files, held by a test

## Notes

2026-12-27, tried on 0.5.0: set, append and move write the first of the two files and say nothing; archive refuses; lint reports ID-DUPLICATE as an error today. edit, check-box and fix were not tried.
2026-12-27: board, next, roots and the listing say in one line on stderr how many ids have two files, as they do for a malformed name (TRDD-73XF7B5U).

## Approval log

- 2026-12-27T00:22:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:17:54+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
