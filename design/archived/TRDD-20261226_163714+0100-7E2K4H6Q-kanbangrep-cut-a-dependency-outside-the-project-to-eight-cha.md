---
trdd-id: 7E2K4H6Q
title: kanbangrep cut a dependency outside the project to eight characters
column: complete
status: archived
created: 2026-12-26T16:37:14+0100
updated: 2026-12-26T16:37:30+0100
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
approval-datetime: 2026-12-26T16:37:14+0100
implementation-commits: [0368bcb6, 94122392]
---

# kanbangrep cut a dependency outside the project to eight characters

Found by the review bot of pull request 73 on 2026-12-26. The export read depends-on, blocked-by and parent-trdd with refList, which keeps eight characters of each entry, so other-project:TRDD-ZZZZ0009 became OTHER-PR and a decision lost its text. Real cards were hit. No release had it: kanbangrep is new in 0.5.0.

## Acceptance

- [x] every reference outside the project is exported as it is written, in each format with fields; ids of this project keep their short form in either case; held by a test that failed before

## Approval log

- 2026-12-26T16:37:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T16:37:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the test failed before and passes. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
