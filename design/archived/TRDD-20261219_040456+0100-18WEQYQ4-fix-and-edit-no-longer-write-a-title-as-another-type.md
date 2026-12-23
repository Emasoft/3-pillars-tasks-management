---
trdd-id: 18WEQYQ4
title: fix and edit no longer write a title as another type
column: complete
status: archived
created: 2026-12-19T04:04:56+0100
updated: 2026-12-20T13:11:39+0100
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
approval-datetime: 2026-12-19T04:04:56+0100
---

# fix and edit no longer write a title as another type

Follow-up of TRDD-Z3M0IOWY. fixCorpus writes title lines from the heading in trdd-doctor.ts without the titleSurvivesHeader check, and the edit verb was not checked. Read from the code, not reproduced.

## Notes

- 2026-12-19 main agent: fix reproduced writing title 123 from a heading, it now quotes such a title at both places. 145 of 145 in title-scalar, write-verbs-parse-error and biark-header-routes. The edit verb is still unchecked.
- 2026-12-19 main agent: edit did write title 123, now refused. Both title writes of fix are tested. 219 of 219 in title-scalar, write-verbs-parse-error, biark-header-routes and frozen-card-writes.
- 2026-12-19 main agent: edit checks the parsed title of the new header and each added title line. The library writer editTrdd has no title check, read from a search and not run.
- 2026-12-19: edit on a non-archived card now refuses to remove the line starting title:, and refuses a title that stops being text (title : 123 over a quoted 123 passed before). title-scalar 9/9; typecheck, lint, check-bundles clean. Remaining gaps are on TRDD-BBYHCPLX.
- Narrows the note above: the refusals cover the cases tested, not every title that stops being text; see BBYHCPLX. Lint ran before the last edits to title-scalar.test.mjs and is owed again.
- The subject of commit 043466f overstates the fix: edit refuses the tested ways only. Cases still open are on TRDD-BBYHCPLX.
- The fix spans commits 635c3e6 (title line and type checks) and 043466f (removal refusal); a revert or history rewrite must take both. Lint ran clean after the removal fix, and title-scalar passes 10/10.
- Commit 3200377 also changes this guard: a revert or rewrite must take 635c3e6, 043466f and 3200377.
- 2026-12-20 fresh run: title-scalar 14/14 at HEAD. Live probes on a scratch card: edit of the title line to 123 exit 2 (would be read as a number); edit replacing the title line with another key exit 2 (card must keep a title: line). editTrdd still has no title check (unprobed); BBYHCPLX stays parked.

## Acceptance

- [x] fix and the edit verb refuse to write a title that is read as another type, and edit refuses to drop the title line, held by title-scalar (box added 2026-12-20 by the main agent, the card had none; the library writer editTrdd and the wider cases on TRDD-BBYHCPLX are NOT covered)

## Approval log

- 2026-12-19T04:04:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T04:56:33+0100 — column → testing. fix built, related test files pass.
- 2026-12-20T13:11:39+0100 — COMPLETE by main-agent@3-pillars-tasks-management. title-scalar 14/14 and live edit probes; editTrdd and BBYHCPLX cases not covered, disclosed.
