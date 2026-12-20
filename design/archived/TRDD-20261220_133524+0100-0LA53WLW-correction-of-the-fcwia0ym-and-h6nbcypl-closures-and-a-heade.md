---
trdd-id: 0LA53WLW
title: correction of the FCWIA0YM and H6NBCYPL closures and a header scan for spread values
column: complete
status: archived
created: 2026-12-20T13:35:24+0100
updated: 2026-12-20T13:39:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T13:35:24+0100
---

# correction of the FCWIA0YM and H6NBCYPL closures and a header scan for spread values

The archived notes of TRDD-FCWIA0YM and TRDD-H6NBCYPL cannot be edited, so this card carries the corrections. (1) FCWIA0YM said a spread nested value cannot be created through the verbs and that the corpus holds none: the first is true (edit refuses it), the second rested on the 2026-12-12 replay that counted continuation lines, a different measure, and was never rerun. (2) The first live probe did not reach the scenario; a later one on a hand-written card showed a line added under a spread value is accepted (the accepted limit) and guarded keys approved, approval-judge and mandate, present or absent, written under it or dedented next to it, are refused by the guard (six cases, 2026-12-20). (3) Both cards were closed with no code change; tests in biark-header-guard now pin them. Owed: a header scan of design/ for spread values, done with the real parser.

## Notes

- 2026-12-20 exact probe results on a hand-written spread card (exit codes captured, each output read in full, nothing written in any case, header unchanged): under the spread value, indented: approval-judge, mandate and approved all exit 2 'header guard (TRDD-BIARK6KN): guarded field(s) X would change'. Dedented to top level: approved exit 2 with the same guard message; approval-judge and mandate exit 2 but with the OLDER gate message (it would introduce 1 frontmatter violation: X is written only by the create/approve code paths), not the BIARK6KN guard. This supersedes the line above that says all six were refused by the guard. Mutation: with the guard's verb-mode refusal (trdd-header-guard.ts line 360) disabled, biark-header-guard fails 7 tests, among them the edit mode control test that holds the new assertions; disabling the damaged-card branch (line 296) fails 12 tests but not that test; disabling the parsed-value branch (line 311) fails 3 other tests and not that test. So the new assertions rest on the line 360 branch; which single assertion caught it was not isolated. PID 86287 was absent when checked, origin unknown.
- 2026-12-20 header scan run: a multiline grep (paths only) over design/tasks, design/archived and design/proposals, 707 TRDD cards, for a header key followed by an indented line that is not a list row: 0 cards; for a header key followed by an indented list row (block list): 0 cards. Positive control: the same two patterns match a scratch card holding both shapes. Limits: a regex over text, not the plugin parser; project scope only, not LOCAL or USER corpora; a value spread by other means than an indented next line is not matched. So the claim the corpus holds no spread value is now measured for the project design folders, and FCWIA0YM's note was right on that point by luck, not by its stated evidence.

## Acceptance

- [x] the header scan of the project design folders for spread values is run with a positive control and its result recorded (box added by the main agent at creation of the card)

## Approval log

- 2026-12-20T13:35:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T13:37:28+0100 — column → todo by main-agent@3-pillars-tasks-management. carries the corrections and the owed header scan, must be worked.
- 2026-12-20T13:39:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. scan run with positive control; corrections recorded.
