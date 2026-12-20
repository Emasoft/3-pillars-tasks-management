---
trdd-id: TJODVJQR
title: new --column places a card at a later column with no order check
column: complete
status: archived
created: 2026-12-11T14:42:02+0100
updated: 2026-12-20T12:35:14+0100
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
approval-datetime: 2026-12-11T14:42:02+0100
---

# new --column places a card at a later column with no order check

Read from the source, not run: the new verb accepts a later column in --column with no order check, so it is the same skip as a move without a hop. It does check that the column is valid and fits the folder, and the command refuses blocked. The Approval log of TRDD-KU91EW63 records a card created straight into todo on 2026-11-18. Split off from TRDD-KU91EW63, which checks moves only.

## Acceptance

- [x] new refuses a column past the entry columns unless an explicit override is given, or the reason not to is recorded here, held by a test

## Notes

2026-12-19 main agent: decision. The entry columns of new are proposal, planned and backburner, because the shipped rules start a new card in backburner and todo is past the approval and design columns. An audit card may also start at live_auditing. Any other column needs --allow-skip with a one-line --reason, which is logged on the card. This changes new --column todo, which the main agent used to mint cards.
2026-12-19 main agent: corrects the note above. A card that lands in proposals records nothing, because it keeps column proposal and skips no column.
2026-12-19 main agent: verified after 17372c6 and 5c4d54f. The new test failed on the build before the change. Build, bundle check, typecheck and the test files that call new, found by a search for both quote styles, passed. The failed-write branch has no test. The full suite was not run. The card went from backburner to testing in one move.
2026-12-19 main agent: corrects the note above on what ran when. On the final bundle ran positional-args, archive-path-gate, frozen-card-writes, janitor-contracts, move-derived-flag-gate, new-no-prrd-warning, search-limit and biark-lifecycle-sinks. Twelve other files ran on the build before the atomic-write change, two of which (rules-text, trddgrep-unparsed-omission) were not found by the search for new.
- 2026-12-19 main agent: the other ten files run on the earlier build are end-of-options, new-author-preflight, lint-card-id, biark-header-routes, biark-approval-routes, authority-help, no-aimaestro-writes, prrd-init, local-card-move and index-location-gaps.
- 2026-12-20 main agent: full suite run 3 (/tmp/3p-staff/full-run3.txt): 98 groups passed, only hooks-kit failed, by timeouts at load above 150 (TRDD-IEYM490T). The test files this card names are Node groups inside the 98. Tests added after that run started are not in it. Closing on that evidence.

## Approval log

- 2026-12-11T14:42:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T00:49:27+0100 — column → testing. related test files pass, the full suite waits for the push.
- 2026-12-20T12:35:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box held by a test that failed before the change; full suite run 3 passed all Node groups.
