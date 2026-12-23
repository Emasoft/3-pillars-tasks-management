---
trdd-id: 8X7OY75N
title: a header that does not start on line 1 is a damaged header
column: complete
status: archived
created: 2026-12-23T10:55:02+0100
updated: 2026-12-23T20:29:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
key-phrases: [trdd-header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:02+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [7c81a16d, 31f2688e, 34f3f0b9, 50306714, 8ad67688, 787d2b75, 2e8912b6, 2a5c4e26]
---

# a header that does not start on line 1 is a damaged header

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). A blank line or a merge marker above the header makes the reader see no header at all. fix then wrote a second header above the real one, so the approval record became body text; edit could change column, created and created-by in two steps; and edit refused the honest repair. A byte order mark is read, but set, append, move and fix refuse the card without saying why.

## Acceptance

- [x] fix, set, append and move leave such a card as it is and say how to repair it
- [x] edit takes the stray line away and nothing else, and no guarded field can change on the way
- [x] a card with a byte order mark is written like any other
- [x] tests that failed before hold each

## Notes

- 2026-12-23, closing: box 1: tests/write-verbs-review.test.mjs "a header below line 1 is left alone by every verb"; tests/write-verbs-locks.test.mjs R2. Box 2: tests/write-verbs-review.test.mjs "edit takes the stray line away"; tests/write-verbs-locks.test.mjs R1, R3. Box 3: tests/write-verbs-review.test.mjs "a card with a byte order mark". Box 4: all of these fail on the build of 2d6812cd. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:29:07+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
