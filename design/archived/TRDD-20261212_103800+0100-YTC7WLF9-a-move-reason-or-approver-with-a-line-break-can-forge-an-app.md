---
trdd-id: YTC7WLF9
title: a move reason or approver with a line break can forge an approval log line
column: complete
status: archived
created: 2026-12-12T10:38:00+0100
updated: 2026-12-23T20:32:56+0100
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
approval-datetime: 2026-12-12T10:38:00+0100
---

# a move reason or approver with a line break can forge an approval log line

Read in src on 2026-12-12 (reasonTail only trims, trdd-store.ts about 483) and run by the second reviewer: a reason holding a line break wrote a second log line that looks like an approval. Not run by me. Approver text reaches approval-judge raw in promoteTrdd. Related: TRDD-BIARK6KN.

## Acceptance

- [x] reason, note and approver are one line with no control characters, refused before any write
- [x] a test per move target (planned, refused, advance, archive) fails on HEAD

## Notes

- 2026-12-12 status of the evidence: the code reading is mine; the run on a scratch card was reported by the second reviewer and NOT reproduced by me. Reproduce it on a scratch card under /tmp before the fix is built. This card is already in a local commit; a push would publish it.
2026-12-12: reproduced by me for --reason (todo, planned, cancelled, archive): a line break writes a second bullet in the Approval log, on both binaries; header and typed approval fields unchanged. NOT reproduced for --approver: the identity check refuses it (one payload only). Detail: reports_dev/cheap-worker, sink-repro report.
- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch, for planned, refused, dev and cancelled: 0.2.4 writes the second log line, the branch refuses. Held by tests/write-text-holes.test.mjs.

## Approval log

- 2026-12-12T10:38:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:56+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
