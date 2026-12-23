---
trdd-id: 3AL1R021
title: text that a verb writes holds no invisible or control character
column: complete
status: archived
created: 2026-12-23T10:55:06+0100
updated: 2026-12-23T20:29:52+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
key-phrases: [trdd-text-checks]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:06+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [7c81a16d, 31f2688e]
---

# text that a verb writes holds no invisible or control character

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). edit put such characters into an archived TRDD in place of a removed line, edit and new --body took escape, delete and next-line characters, a next-line character in a header comment is a new header line for other YAML readers, and the class of hidden characters missed several.

## Acceptance

- [x] edit, on open, finished and archived TRDDs, and the text of new refuse them; line ends of either kind stay allowed
- [x] the class covers the characters of the report, and the source says which are left out and why
- [x] tests that failed before hold each

## Notes

- 2026-12-23: variation selectors 17 to 256 are refused with the hidden characters, because text can be hidden in them. Some rare forms of Japanese names use them, so such a name must be written without the selector.
- 2026-12-23, closing: box 1: tests/write-verbs-review.test.mjs "take no hidden or control character" and its control; tests/write-verbs-locks.test.mjs "no other kind of line end", R11. Box 2: the comment on HIDDEN_CLASS in src/lib/trdd-vocabulary.ts. Box 3: these fail on the build of 2d6812cd. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:29:52+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
