---
trdd-id: RVOOBX7W
title: set replaces a value that is spread over several lines
column: complete
status: archived
created: 2026-12-23T10:55:07+0100
updated: 2026-12-23T20:30:03+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [trdd-field-writes]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:07+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [7c81a16d, 31f2688e]
---

# set replaces a value that is spread over several lines

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). set and move replaced only the key line and left the rows under it. A list written one entry per line made them refuse, and set labels x reported success while the reader got the old entries joined to x.

## Acceptance

- [x] set and move replace the whole value, and set refuses when the reader would see another value than the one it reports
- [x] a test that failed before holds each

## Notes

- 2026-12-23, closing: box 1: tests/write-verbs-review.test.mjs "set and move replace a value"; tests/write-verbs-locks.test.mjs R7 and "a removed field leaves nothing"; tests/write-text-holes.test.mjs ABLVTBWT. Box 2: these fail on the build of 2d6812cd. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:30:03+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
