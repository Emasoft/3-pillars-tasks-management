---
trdd-id: BBYHCPLX
title: edit title check misses some cards with a respelled title key
column: complete
status: archived
created: 2026-12-19T05:53:11+0100
updated: 2026-12-25T19:13:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-19T05:53:11+0100
---

# edit title check misses some cards with a respelled title key

A card whose header already spells the key another way (title with a space before the colon, or a quoted key) has no line starting title:, so edit's line checks skip it. The parsed type check refuses a change to a number or boolean there, but by reading the code not a plain title cut at a space-hash. Not probed. Also not checked: whether edit on an archived card can change a header title line (the archived branch of edit-guard.ts runs archivedCorrectionVerdict and guardHeader only). Related: TRDD-18WEQYQ4.

## Notes

- By reading, not probed: on a card with a respelled title key, edit may also delete or rename that line. The line check is skipped, the type check needs a title still present, and title is not among the header guard's listed keys as far as read (RECORD_ONLY_FIELDS and WRITE_ONCE_FIELDS not expanded). Also the two duplicate-line tests are refused by the older header guard, so the new rules' handling of a second line is untested.
- Closed 2026-12-19: removal of a respelled title was accepted (probed), and edit now refuses it (title-scalar 10/10). Still open: a cut at space-hash on a respelled key, archived cards, and second title lines under the new rules.
- Closed 2026-12-19: the space-hash cut under a respelled key was accepted (probed); edit now refuses a changed title that no added line starting title: carries (title-scalar 11/11). Still open: archived cards, second title lines under the new rules.
- A respelled title rewritten on a line starting title: is accepted (title-scalar 12/12). The 16 edit files passed 620 of 620 on commit 3200377.
- Checked: on a completed card in the archive, edit refused all three title changes tried (number, respelled key, new text). Still open: second title lines under the new rules.
- 2026-12-19 second title lines: a test (title-scalar 14/14, commit 3c0ca6a) shows a second title line added on a damaged card is type-checked. A healthy card cannot hold two title keys (the older header guard refuses it). Card stays in backburner; nothing open here beyond that.

## Evidence

- 2026-12-25: the notes close every open point, the last one on 2026-12-19; tests/title-scalar.test.mjs holds the cases.

## Acceptance

- [x] what this TRDD asks for is there

## Approval log

- 2026-12-19T05:53:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:13:38+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
