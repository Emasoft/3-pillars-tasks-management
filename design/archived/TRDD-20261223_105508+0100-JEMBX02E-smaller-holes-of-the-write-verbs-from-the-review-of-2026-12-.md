---
trdd-id: JEMBX02E
title: smaller holes of the write verbs from the review of 2026-12-23
column: complete
status: archived
created: 2026-12-23T10:55:08+0100
updated: 2026-12-23T20:30:14+0100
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
approval-datetime: 2026-12-23T10:55:08+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [7c81a16d, 31f2688e]
---

# smaller holes of the write verbs from the review of 2026-12-23

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). A damaged header with a key line twice could lose the second value; fix changed a column line in the text of a TRDD without a column; set could change trdd-id; edit could fill a missing column with a finished one; edit could change or remove lines of the Approval log, which is append-only; an open code fence before the log makes each move add another log section.

## Acceptance

- [x] each of the six is refused or repaired, held by a test that failed before

## Notes

- 2026-12-23: limit, on purpose: append can add any text to the Approval log, so an entry there proves nothing by itself. The proof is the approval fields of the header, which no text edit writes. edit protects the entries that exist, with the rows that belong to them.
- 2026-12-23, closing: the box, hole by hole: a second value under an equal key line; fix writes in the header; trdd-id is written once, and in the same test a missing column is filled only with one before the work; the Approval log is append-only; an open code fence above the log, all in tests/write-verbs-review.test.mjs, and in tests/write-verbs-locks.test.mjs the rows of an entry, R4, R8, R9. They fail on the build of 2d6812cd. "edit does not fill a column that is there without a value" passed there already: another rule refused it. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:30:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
