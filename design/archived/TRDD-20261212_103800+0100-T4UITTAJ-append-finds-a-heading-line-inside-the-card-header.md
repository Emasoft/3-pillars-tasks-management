---
trdd-id: T4UITTAJ
title: append finds a heading line inside the card header
column: complete
status: archived
created: 2026-12-12T10:38:00+0100
updated: 2026-12-23T20:32:20+0100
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

# append finds a heading line inside the card header

Read in src on 2026-12-12 (findHeadingLine searches every line, trdd-store.ts about 549) and run by the second reviewer: a header comment that looks like a section heading lets append write a line into the header. Not run by me. Related: TRDD-BIARK6KN.

## Acceptance

- [x] heading search and section insert look at the body only
- [x] a test fails on HEAD and passes after

## Notes

- 2026-12-12 (SUPERSEDED by the next note) status of the evidence: the code reading is mine; the run on a scratch card was reported by the second reviewer and was NOT reproduced by me with a clean header. This card is already in a local commit; a push would publish it.
2026-12-12: NOT reproduced by me with a clean header (append refuses, or --create writes a body section). One chained shape (heading-shaped line placed in the header by edit, then append) also wrote into the body. Other chained shapes untried, so this card stays unproven; its planned test is a probe, not an attack case, until one shape lands in the header.
2026-12-13 REPRODUCED on the released 0.2.4 on an unapproved scratch card: a header edit followed by append writes a record-only field into the header, both exit 0, and the 0.2.4 reader returns it; approved stays false. On a card already holding that field the same steps make a duplicate key and the card unreadable. Steps in reports_dev.
2026-12-13 wider than the note above: on the released 0.2.4 further edit and append steps also make the reader return approved true and a different column for a card that still needed user approval; every step exits 0. Commands and outputs in reports_dev/main/biark-024-evidence.
- 2026-12-23: headerBodyStart limits every heading search to the text below the header. Held by the append test of tests/biark-header-guard.test.mjs and by S3.1 to S3.4 of tests/biark-header-routes.test.mjs; the fault is reproduced on 0.2.4 above.

## Approval log

- 2026-12-12T10:38:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:20+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
