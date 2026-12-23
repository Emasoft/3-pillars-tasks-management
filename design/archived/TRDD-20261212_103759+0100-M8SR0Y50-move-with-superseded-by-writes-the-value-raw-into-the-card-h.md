---
trdd-id: M8SR0Y50
title: move with superseded-by writes the value raw into the card header
column: complete
status: archived
created: 2026-12-12T10:37:59+0100
updated: 2026-12-23T20:32:47+0100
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
approval-datetime: 2026-12-12T10:37:59+0100
---

# move with superseded-by writes the value raw into the card header

Read in src on 2026-12-12 and run by the second reviewer on a scratch card: archiveTrdd pushes the superseded-by value into the header as given (trdd-store.ts about 2259) and trddgrep move passes the option through unchecked, so a value holding a line break can add a header line to a card that is then archived and frozen. Not run by me; reading only. Related: TRDD-BIARK6KN.

## Acceptance

- [x] superseded-by accepts only 8-character card ids on one line, in the library and the verb
- [x] a test fails on HEAD and passes after, and asserts the card file is unchanged on refusal

## Notes

- 2026-12-12 (SUPERSEDED by the next note, now reproduced by me) status of the evidence: the code reading is mine; the run on a scratch card was reported by the second reviewer. This card is already in a local commit; a push would publish it.
2026-12-12: reproduced by me from the worker report and the 0.2.4 after-file (I read the extra header line in it): a line break in the --superseded-by value writes an extra header line on this branch; on 0.2.4 the same line is written only with an added --approver (0.2.4 refuses the plain form, exit 2). Runs were per route, not like for like. The typed parse then fails, so no typed forged value came out; whether the write gate's line reader treats the extra line as an approval is not run. A non-id value is also accepted. Detail: reports_dev/cheap-worker, sink-repro report.
2026-12-12 readers settled by me: lint, validate and show, run on this branch and on 0.2.4 against the saved after-card in a scratch corpus, all report the header as UNPARSEABLE (exit 1, 1 and 3) and omit the card. No reader took a judge from the injected line. So this route corrupts one card's header and hides it from the board; it did not forge an approval through these readers. The write gate's own line reader was not run on it. Detail: reports_dev/cheap-worker, sink-repro report.
- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch: a line break and plain words as superseded-by are written by 0.2.4 and refused by the branch, in the verb and in the library. Held by tests/write-text-holes.test.mjs, tests/biark-sink-routes.test.mjs and tests/biark-sink-library.test.mjs.

## Approval log

- 2026-12-12T10:37:59+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:47+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
