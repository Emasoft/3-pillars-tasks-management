---
trdd-id: BIARK6KN
title: the write gate reads the header with one line pattern so record fields may be forged through edit
column: design
status: tasked
created: 2026-12-11T17:38:40+0100
updated: 2026-12-12T06:29:11+0100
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
approval-datetime: 2026-12-11T17:38:40+0100
---

# the write gate reads the header with one line pattern so record fields may be forged through edit

Read from candidateFrontmatter and the edit guard on 2026-12-11 by a worker and the turn reviews, none of it run. Probable routes past the record-only and column gates: a bare carriage return in a replacement; a card with CRLF line ends; a quoted key or a space before the colon; an edit of a file outside a known zone folder; an edit of an unclosed header that does not close it. These cover approval and mandate fields too, not only the recorded column. Whether the released 0.2.4 has them is not checked. Related: TRDD-DOS2IZ6H, TRDD-4SA57UYG.

## Acceptance

- [ ] each route is run on a scratch card, and every one that writes a record-only field is refused, held by a test

## Notes

- 2026-12-11, one more route, read from source and NOT run: the editTrdd path (host app field edit) refuses a record-only key only by exact name, and setFrontmatterField writes the key and value as given. A key with quotes or a trailing space, or a value holding a newline, may get a protected field written. The command-line matrix now running does not cover this path.
- 2026-12-12, RUN (matrix of 20 cases on scratch cards, read by me in full: reports_dev/cheap-worker/20261212_062740+0100-biark6kn-matrix-r3.md; harness script tests_dev/biark6kn/matrix.mjs). Controls behaved: benign edit accepted, plain approval-judge and an LF column edit refused, on both builds. On THIS branch these edit/set spellings wrote approval-judge and the reader returned the forged value: double-quoted key, single-quoted key, escaped key, space before colon, merge key, bare CR, fake fence line, CRLF card plain write, and set with a quoted key; a CRLF card also let the column change to todo. Released 0.2.4 shows the same ten plus the newline route, so it is affected. The plain newline route is refused on this branch. NOT TESTED on either build: card in a sub folder or other folder (the verb cannot find it) and an unclosed header (edit refused without --no-bump; with --no-bump the line is written and the card no longer parses). Worker breached the tool contract in setup only (node -e, pipes, Read); matrix rows come from the script. The author main-agent@scratch is refused by this branch and accepted by 0.2.4.

## Approval log

- 2026-12-11T17:38:40+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T17:54:34+0100 — column → design. Running each route on scratch cards.
