---
trdd-id: Z3M0IOWY
title: A title such as 123 or true is read back as a number or boolean
column: complete
status: archived
created: 2026-12-18T12:01:48+0100
updated: 2026-12-20T12:46:04+0100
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
approval-datetime: 2026-12-18T12:01:48+0100
---

# A title such as 123 or true is read back as a number or boolean

Found 2026-12-18 during BIARK6KN (fc7f697). The round trip check in src/lib/trdd-create.ts compares String values only, so new accepts such a title. Readers using the typed parser (parseFrontmatter) then get a non-string; parseFrontmatterUntyped (show --json) types nothing. Read from the code, not reproduced.

## Notes

- 2026-12-19 main agent: reproduced on new and on set title, then fixed with one shared check in both. 143 of 143 in title-scalar, positional-args and write-verbs-parse-error. The edit verb was not checked for the same case.
- 2026-12-19 main agent: new now calls the same titleSurvivesHeader as set, which the note above claimed before it was true. 36 of 36 in title-scalar and positional-args. The fix and edit routes have their own follow-up card.
- 2026-12-19 main agent: corrects the note above. new does not call titleSurvivesHeader, it parses the whole minted card with the strict compare, so a header broken by another value is refused too. set calls titleSurvivesHeader. 178 of 178 in title-scalar, positional-args, write-verbs-parse-error and biark-header-routes.

## Acceptance

- [x] new and set refuse a title that YAML would not read back as the same text (numbers, true, null and so on), probed live on 2026-12-20 on the branch build in a scratch corpus: new --title 123 exits 2 and writes nothing, set title 123 exits 2. Held also by title-scalar, positional-args and write-verbs-parse-error, which passed in full run 3. The edit route is not covered by this box; it is tracked on TRDD-18WEQYQ4. Checklist added 2026-12-20 by the main agent: the card had none.

## Approval log

- 2026-12-18T12:01:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-18T12:04:17+0100 — column → todo. shortcoming found for the active goal, ready to work.
- 2026-12-19T03:55:06+0100 — column → testing. fix built, related test files pass.
- 2026-12-20T12:46:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. new and set refuse such titles, probed live; edit route tracked on 18WEQYQ4.
