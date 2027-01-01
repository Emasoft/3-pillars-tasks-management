---
trdd-id: 73XF7B5U
title: a card file with a malformed name is on no board and lint does not say so
column: complete
status: archived
created: 2026-12-27T00:22:10+0100
updated: 2026-12-27T07:18:09+0100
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
approval-datetime: 2026-12-27T00:22:10+0100
---

# a card file with a malformed name is on no board and lint does not say so

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. A file TRDD-<date>-HHHH111-card.md (seven characters) beside a good card: lint and validate say 1 scanned and nothing of the other file.

## Design

- lint and validate report each file of a zone folder whose name begins with TRDD- and ends with .md and that the tools do not read, as an error with the path and the form that a name must have. The board and next say in one line on stderr how many such files there are.

## Acceptance

- [x] lint and validate name the file and exit 1, held by a test; a plain note without the prefix is not reported

## Notes

2026-12-27, tried on 0.5.0: the board and next show the good card alone and say nothing of the other file, as lint and validate.

## Approval log

- 2026-12-27T00:22:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:18:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
