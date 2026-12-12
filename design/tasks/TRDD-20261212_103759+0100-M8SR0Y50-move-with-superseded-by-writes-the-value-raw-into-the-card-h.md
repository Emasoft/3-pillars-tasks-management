---
trdd-id: M8SR0Y50
title: move with superseded-by writes the value raw into the card header
column: backburner
status: tasked
created: 2026-12-12T10:37:59+0100
updated: 2026-12-12T10:43:49+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-12T10:37:59+0100
---

# move with superseded-by writes the value raw into the card header

Read in src on 2026-12-12 and run by the second reviewer on a scratch card: archiveTrdd pushes the superseded-by value into the header as given (trdd-store.ts about 2259) and trddgrep move passes the option through unchecked, so a value holding a line break can add a header line to a card that is then archived and frozen. Not run by me; reading only. Related: TRDD-BIARK6KN.

## Acceptance

- [ ] superseded-by accepts only 8-character card ids on one line, in the library and the verb
- [ ] a test fails on HEAD and passes after, and asserts the card file is unchanged on refusal

## Notes

- 2026-12-12 status of the evidence: the code reading is mine; the run on a scratch card was reported by the second reviewer and NOT reproduced by me. Reproduce it on a scratch card under /tmp before the fix is built. This card is already in a local commit; a push would publish it.

## Approval log

- 2026-12-12T10:37:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
