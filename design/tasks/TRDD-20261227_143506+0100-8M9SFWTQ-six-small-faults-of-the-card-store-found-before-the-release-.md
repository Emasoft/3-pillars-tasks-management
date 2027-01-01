---
trdd-id: 8M9SFWTQ
title: six small faults of the card store found before the release after 0.5.0
column: testing
status: tasked
created: 2026-12-27T14:35:06+0100
updated: 2026-12-27T20:39:26+0100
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
approval-datetime: 2026-12-27T14:35:06+0100
---

# six small faults of the card store found before the release after 0.5.0

Found by the review of the release candidate on 2026-12-27.

## Acceptance

- [x] a long run of blanks behind a date in the header costs lint no more than a short one, held by a test
- [x] SQLITE_PROTOCOL, a lost race for the lock, does not count as damage, nor do codes without a name of their own that say nothing about the file, held by a test
- [x] updated with a month or day of one digit is read as before and gives no false finding, held by a test
- [x] set approval-tier --unset takes the old field away, held by a test
- [x] the help says nothing of a change on an archived card (done in b938df92)
- [x] without a git program a LOCAL TRDD moves and is renamed as in 0.5.0, and any other one is still refused, also an untracked one that 0.5.0 moved, because without git nobody can tell whether it is followed; the refusal says that git is missing; a LOCAL TRDD that git follows against the rule (lint: LOCAL-CARD-TRACKED) is then moved unstaged; held by a test

## Approval log

- 2026-12-27T14:35:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:01:00+0100 — column → dev by main-agent@3-pillars-tasks-management. a fix found by the release review or issue 78, small enough to need no design round. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch (--allow-skip).
- 2026-12-27T20:39:26+0100 — column → testing. built; the single test files pass, the full suites run on the release copy.
