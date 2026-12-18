---
trdd-id: FMHX7E2W
title: a move into failed records pre-fail-column and keeps the record between blocked and failed
column: dev
status: tasked
created: 2026-12-11T14:57:46+0100
updated: 2026-12-19T00:57:30+0100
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
approval-datetime: 2026-12-11T14:57:46+0100
---

# a move into failed records pre-fail-column and keeps the record between blocked and failed

Design on TRDD-I4Y21VED. advanceColumn writes pre-fail-column on entry into failed, as it writes pre-block-column. Going between blocked and failed carries the last lifecycle column over. Without this record a card can only leave failed for backburner once TRDD-KU91EW63 is built.

## Acceptance

- [ ] entering failed records the column left, and going between blocked and failed keeps the last lifecycle column, held by tests

## Notes

- Prerequisites: none. Independent of TRDD-DOS2IZ6H; both come before TRDD-KU91EW63.
2026-12-19 main agent: choices made while building. Entering blocked from any column but blocked writes the last lifecycle column held, else backburner, replacing any older record, because a park by review-after or a label leaves one behind. A record naming blocked, failed, superseded or cancelled counts as none. Archiving keeps pre-fail-column as history, since no verb moves an archived card.

## Approval log

- 2026-12-11T14:57:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T00:50:21+0100 — column → dev. work starts, no recorded prerequisite.
