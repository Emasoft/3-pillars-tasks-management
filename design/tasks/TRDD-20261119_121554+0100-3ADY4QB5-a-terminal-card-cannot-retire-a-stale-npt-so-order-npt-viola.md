---
trdd-id: 3ADY4QB5
title: a terminal card cannot retire a stale npt so ORDER-NPT-VIOLATED never clears
column: todo
status: tasked
created: 2026-11-19T12:15:54+0100
updated: 2026-11-19T12:15:54+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T12:15:54+0100
---

# a terminal card cannot retire a stale npt so ORDER-NPT-VIOLATED never clears

## Issue
Reported 2026-11-19 by the llm-externalizer session, about its archived card SWNIIFTF (column complete, in the llm-externalizer corpus), whose npt names two cards still in todo. That card's own dated note says those cards are no longer needed for its box. `trddgrep validate` reports ERROR ORDER-NPT-VIOLATED, and `trddgrep fix --dry-run` finds nothing to repair. ORDER-NPT-VIOLATED (src/lib/trdd-doctor.ts, about lines 1449-1468) fires while an npt card is not in TERMINAL_DONE, which is complete|completed|published|live|superseded (src/lib/trdd-vocabulary.ts:41); cancelled is not in it. Step 12 of the TRDD rules freezes a terminal card except for updated: and superseded-by:, and move refuses an archived card. So when the npt cards still carry live work of their own, nothing can clear the error.

## Task
Design and build a structured way for a terminal card to retire an npt entry, with a reason recorded in its Approval log, allowed by step 12, and honoured by ORDER-NPT-VIOLATED. Never key the rule on the wording of a prose note.

## Acceptance
- [ ] A trddgrep verb or flag retires one npt id on a terminal card, writes an Approval log line with the reason, and is refused on a non-terminal card.
- [ ] ORDER-NPT-VIOLATED skips a retired id, and a test covers both the retired and the not-retired case.
- [ ] The step-12 exception list in the shipped TRDD rules text names the retirement.

## Approval log

- 2026-11-19T12:15:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
