---
trdd-id: A5T7SA7L
title: a column filter is ignored or answers for a column that does not exist
column: complete
status: archived
created: 2026-12-25T16:10:40+0100
updated: 2026-12-25T19:19:02+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-25T16:10:40+0100
---

# a column filter is ignored or answers for a column that does not exist

Found on 2026-12-25 while trying misspelled commands (TRDD-GSRPMTMG). `trddgrep next --column X`, a search with `--column X`, `lint --column X` and every other verb but the board took the option and answered as if it were not there, with exit 0. And `--column devv` answered "no open cards in column devv" for a column that does not exist.

## Acceptance

- [x] next, a search and a search by key phrase show only the TRDDs of the column; every other verb that has no use for it refuses it and says where it is used; held by tests
- [x] a column that is on no board and on no TRDD is refused with the nearest one; a column of an older board that a TRDD still holds is not

## Evidence

- 2026-12-25: tests/correction-line.test.mjs holds both points for the board, next, a search, a search by key phrase, new and seven verbs that refuse the option.

## Approval log

- 2026-12-25T16:10:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:19:02+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and tested. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
