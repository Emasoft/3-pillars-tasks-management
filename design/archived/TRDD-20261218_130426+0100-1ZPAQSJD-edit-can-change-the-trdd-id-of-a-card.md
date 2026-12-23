---
trdd-id: 1ZPAQSJD
title: Edit can change the trdd-id of a card
column: complete
status: archived
created: 2026-12-18T13:04:26+0100
updated: 2026-12-20T12:46:09+0100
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
approval-datetime: 2026-12-18T13:04:26+0100
---

# Edit can change the trdd-id of a card

Found by the BIARK6KN code review 2026-12-18 (observed, also before fc7f697). trdd-id is not a guarded field. The id is the identity of the card and must be write-once.

## Notes

2026-12-18 reproduced on a scratch card, edit --at-line 2 changes trdd-id with exit 0.
- 2026-12-19 main agent: edit now keeps trdd-id, and checks any added title line, after the older header guard. Archived cards keep only their older rule. 615 of 615 in the 16 test files that call edit.

## Acceptance

- [x] edit refuses to change trdd-id, probed live on 2026-12-20 in a scratch corpus: edit --at-line 2 changing the trdd-id line exits 2 with 'trdd-id is written once, when the card is created' and writes nothing. The 16 test files that call edit passed in full run 3. The note that archived cards keep only their older rule was not probed. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T13:04:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T05:19:45+0100 — column → testing. fix built, the test files that call edit pass.
- 2026-12-20T12:46:09+0100 — COMPLETE by main-agent@3-pillars-tasks-management. edit refuses a trdd-id change, probed live; edit test files passed in run 3.
