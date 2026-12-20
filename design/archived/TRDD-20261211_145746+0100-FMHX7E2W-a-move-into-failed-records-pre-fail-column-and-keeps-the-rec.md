---
trdd-id: FMHX7E2W
title: a move into failed records pre-fail-column and keeps the record between blocked and failed
column: complete
status: archived
created: 2026-12-11T14:57:46+0100
updated: 2026-12-20T12:38:16+0100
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

- [x] entering failed records the column left, and going between blocked and failed keeps the last lifecycle column, held by tests

## Notes

- Prerequisites: none. Independent of TRDD-DOS2IZ6H; both come before TRDD-KU91EW63.
- 2026-12-19 main agent: choices made while building. Entering blocked from any column but blocked writes the last lifecycle column held, else backburner, replacing any older record, because a park by review-after or a label leaves one behind. A record naming blocked, failed, superseded or cancelled counts as none. Archiving keeps pre-fail-column as history, since no verb moves an archived card. A card coming from superseded or cancelled has no lifecycle column, so entering blocked writes backburner over any older record. This is kept, because an older record could name a later column than the card really held.
- 2026-12-19 main agent: verified on edb48ef. Build, bundle check, typecheck and the test files that move or archive cards, found by a search for quoted move and archive calls, passed. The full suite was not run.
- 2026-12-20 main agent: full suite run 3 (/tmp/3p-staff/full-run3.txt): 98 Node groups passed, only hooks-kit failed, by timeouts at load above 150 (TRDD-IEYM490T). The move and archive test files this card relies on are inside the 98. Closing.

## Approval log

- 2026-12-11T14:57:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T00:50:21+0100 — column → dev. work starts, no recorded prerequisite.
- 2026-12-19T01:15:27+0100 — column → testing. related test files pass, the full suite waits for the push.
- 2026-12-20T12:38:16+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box held by tests; full suite run 3 passed all Node groups.
