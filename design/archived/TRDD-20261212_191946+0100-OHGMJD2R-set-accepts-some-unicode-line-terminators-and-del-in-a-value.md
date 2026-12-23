---
trdd-id: OHGMJD2R
title: reported, not reproduced - set may accept some Unicode line terminators and DEL in a value, past the gate
column: complete
status: archived
created: 2026-12-12T19:19:46+0100
updated: 2026-12-23T20:32:37+0100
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
approval-datetime: 2026-12-12T19:19:46+0100
---

# set accepts some Unicode line terminators and DEL in a value, past the gate

Reported by the design reviewer of TRDD-BIARK6KN, NOT reproduced by me yet. The one-line guard in setTrddField checks only C0 controls, and the write gate's line view drops lines that end in certain Unicode line terminators, so a record-only field can be written past the gate; a DEL in a title makes the header unparseable and hides the card. Detail stays out of this card: design_dev/BIARK6KN, sink-validator-review report. Fix belongs to the sink-validator phase of BIARK6KN (one shared character class, checks before any move).

## Acceptance

- [x] I reproduced it on a scratch card under /tmp before the fix is built
- [x] set refuses these characters in field names and values, and the card is byte-identical
- [x] a test fails on HEAD and passes after

## Notes

2026-12-12 reproduced by me: I ran the reviewer's kept script design_dev/BIARK6KN/repro2-cli-codepoints.mjs (built CLI, scratch corpus under the system temp folder, fake HOME) and read its output. Plain, no-break space and next-line values are refused (exit 2); values ending in the two Unicode line or paragraph separators exit 0 and the file line keeps that last character; approved stays false and the column is unchanged in all rows. I did not read the script line by line before running it, and the typed value is a gray-matter proxy. Effect on readers not read. Output copy: /tmp/repro2-out.txt.
- 2026-12-23: Run on 2026-12-23 on a scratch card with the released 0.2.4 and with this branch: two line separators, a next-line character and DEL are written by 0.2.4 and refused by the branch. Held by tests/write-text-holes.test.mjs and tests/biark-lifecycle-sinks.test.mjs.

## Approval log

- 2026-12-12T19:19:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T20:32:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is ticked; the complete run on a5ef728e passed (1641 tests).
