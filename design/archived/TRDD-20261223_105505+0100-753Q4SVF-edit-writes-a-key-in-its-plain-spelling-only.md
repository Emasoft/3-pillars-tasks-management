---
trdd-id: 753Q4SVF
title: edit writes a key in its plain spelling only
column: complete
status: archived
created: 2026-12-23T10:55:05+0100
updated: 2026-12-23T20:29:39+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [trdd-header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:05+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [d2f3e8bc, 7c81a16d]
---

# edit writes a key in its plain spelling only

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). edit could turn depends-on into a quoted key with the same value. The reader saw no change, but the line writers no longer found the key: the TRDD stayed blocked when its dependency was completed, and set and fix refused the card. A merge key passed as well, and could lock a card.

## Acceptance

- [x] a key line that edit adds is written plainly, and a merge key is refused
- [x] a TRDD is released whatever the spelling or list form of its depends-on
- [x] tests that failed before hold each

## Notes

- 2026-12-23, closing: box 1: tests/write-verbs-review.test.mjs "edit writes a key plainly, and takes no merge key"; on the build of 2d6812cd it stops at a message, so the fault was shown there by single calls: a quoted updated and an empty merge key were written. Box 2: tests/write-verbs-review.test.mjs "a TRDD is released whatever the spelling". Box 3: as said. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:29:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
