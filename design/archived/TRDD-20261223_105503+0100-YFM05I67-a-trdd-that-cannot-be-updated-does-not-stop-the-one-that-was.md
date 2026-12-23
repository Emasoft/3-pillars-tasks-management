---
trdd-id: YFM05I67
title: a TRDD that cannot be updated does not stop the one that was moved, and no derived TRDD is lost
column: complete
status: archived
created: 2026-12-23T10:55:03+0100
updated: 2026-12-23T20:29:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [trdd-dependencies, concurrent-writes]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:03+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
implementation-commits: [7c81a16d, 31f2688e]
---

# a TRDD that cannot be updated does not stop the one that was moved, and no derived TRDD is lost

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). move and archive exited 2 after the TRDD had moved when one that depends on it could not be written, and the others stayed blocked. new --derived left the new TRDD behind when its parent write threw. Six at once lost up to five children, and the parent could be completed without them. Two set depends-on at once could make a circle.

## Acceptance

- [x] each TRDD that cannot be updated is named, the others are updated, and the move succeeds
- [x] new --derived leaves nothing behind when its parent cannot list it
- [x] parallel new --derived lose no child, and dependency writes at the same time leave no circle and no TRDD blocked on a completed one
- [x] tests that failed before hold each

## Notes

- 2026-12-23: 1344 parallel calls of 16 verbs on six TRDDs (three runs) left no circle, no lost derived TRDD, no open TRDD that waits for a completed one and no lock behind. A first run reported six cases: an archived TRDD that was blocked when it was archived. That is the ruling of 2026-09-24, not a fault, and the script no longer counts it.
- 2026-12-23: this corrects the line above. The six cases of the first run name only one TRDD and no folder; the cause was seen in a second run with a full log and in single calls, and is inferred for the first. In those three runs archived TRDDs were not checked for circles and lost derived TRDDs either; later runs check them.
- 2026-12-23, closing: box 1: tests/write-verbs-review.test.mjs "a dependent that cannot be updated is named". Box 2: tests/write-verbs-review.test.mjs "new --derived leaves nothing behind"; tests/write-verbs-locks.test.mjs "takes the new TRDD away again". Box 3: tests/write-verbs-review.test.mjs "six new --derived at once", "two dependency writes at once"; tests/write-verbs-locks.test.mjs "waits for the dependency lock", "a lock that is still in use". Box 4: these fail on the build of 2d6812cd; "leaves nothing behind" fails there only on the wording of the message. Complete run on a5ef728e: 1641 tests passed and none failed.

## Approval log

- 2026-12-23T10:55:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:29:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is held by a named test, and the complete run passed.
