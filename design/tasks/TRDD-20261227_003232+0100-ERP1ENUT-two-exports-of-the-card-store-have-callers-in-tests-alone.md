---
trdd-id: ERP1ENUT
title: two exports of the card store have callers in tests alone
column: testing
status: tasked
created: 2026-12-27T00:32:32+0100
updated: 2026-12-27T13:42:37+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-27T00:32:32+0100
---

# two exports of the card store have callers in tests alone

Found by the review for TRDD-4RA6VW47 on 2026-12-27, read in the code and not run. editTrdd, the only caller of validateTrddFieldEdits, and SectionNotFoundError with its branch create false (src/lib/trdd-store.ts).

## Acceptance

- [x] each is removed with its tests, or the card says who uses it

## Approval log

- 2026-12-27T00:32:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:19+0100 — column → testing by main-agent@3-pillars-tasks-management. built in 99da066c; waits for the full suite of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
