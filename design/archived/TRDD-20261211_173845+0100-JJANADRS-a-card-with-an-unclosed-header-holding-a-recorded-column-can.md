---
trdd-id: JJANADRS
title: a card with an unclosed header holding a recorded column cannot be repaired by set or edit
column: cancelled
status: archived
created: 2026-12-11T17:38:45+0100
updated: 2026-12-27T17:04:48+0100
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
approval-datetime: 2026-12-11T17:38:45+0100
---

# a card with an unclosed header holding a recorded column cannot be repaired by set or edit

Since the recorded column fields became record-only (TRDD-DOS2IZ6H), edit refuses to close a header that never closed while it holds pre-block-column or pre-fail-column, because the old header reads as empty. Held by a test in tests/record-column-fields.test.mjs. A header with no opening fence is inferred to behave the same.

## Acceptance

- [ ] a tool route repairs such a card without letting a generic write choose the recorded column

## Notes

- 2026-12-11 correction: it is not shown that such a card could be repaired by edit before TRDD-DOS2IZ6H. An unclosed header with one column line is refused by the column guard anyway, and the approval and mandate fields were already record-only. That change adds one more reason to refuse.

## Approval log

- 2026-12-11T17:38:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:04:48+0100 — CANCELLED by main-agent@3-pillars-tasks-management. Ruled out on purpose on TRDD-BIARK6KN: two reviews found forgeries through a command that adds the closing line, so it is added by hand. The README says so, and the skill does since today.
