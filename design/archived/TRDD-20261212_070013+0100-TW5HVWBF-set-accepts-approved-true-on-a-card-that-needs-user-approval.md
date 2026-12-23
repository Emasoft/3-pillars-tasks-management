---
trdd-id: TW5HVWBF
title: set accepts approved true on a card that needs user approval
column: complete
status: archived
created: 2026-12-12T07:00:13+0100
updated: 2026-12-23T20:31:43+0100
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
approval-datetime: 2026-12-12T07:00:13+0100
---

# set accepts approved true on a card that needs user approval

Run 2026-12-12 on a scratch card (min-approval-requirement user, column proposal, written by the branch build): trddgrep set <id> approved true exited 0 and the card then carried approved: true with no approval-judge. approved is not in RECORD_ONLY_FIELDS. approvalRecordEdits (trdd-store.ts) leaves an existing approved: true standing, so a later move that names an approver would not write the real judge. Not checked: whether the released 0.2.4 does the same, and which code reads approved to skip an approval. Related: TRDD-BIARK6KN (forged approval-judge), TRDD-T35WE35V.

## Acceptance

- [x] a test sets approved on a card needing approval and is refused
- [x] 0.2.4 is run with the same command and the result recorded
- [x] each reader of approved is listed and its behaviour on a forged value is stated

## Notes

- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch: 0.2.4 writes approved true (exit 0), the branch refuses it. Readers of approved, listed by a search over src, hooks and scripts: lint (APPROVAL-INCONSISTENT, APPROVAL-NO-JUDGE, APPROVAL-NO-TOKEN, APPROVAL-UNAPPROVED-IN-WORK-ZONE), approvalRecordEdits and defaultColumnForMissing. On a forged true: lint reports only the missing judge, a later real approval is not recorded because an existing one stands, and a TRDD that lost its column is placed as an approved one. No move is let through by it. Held by tests/write-text-holes.test.mjs.
- 2026-12-23, addition: the new test was never red on this branch either; the header guard had closed it. The fault was seen on 0.2.4 today and on this branch on 2026-12-12.

## Approval log

- 2026-12-12T07:00:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:31:43+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
