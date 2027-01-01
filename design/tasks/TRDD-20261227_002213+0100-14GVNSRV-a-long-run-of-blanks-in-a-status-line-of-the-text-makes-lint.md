---
trdd-id: 14GVNSRV
title: a long run of blanks in a Status line of the text makes lint take seconds
column: testing
status: tasked
created: 2026-12-27T00:22:13+0100
updated: 2026-12-27T13:41:59+0100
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
approval-datetime: 2026-12-27T00:22:13+0100
---

# a long run of blanks in a Status line of the text makes lint take seconds

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. The split in bodyClaimKey (src/lib/trdd-vocabulary.ts) is quadratic: 30,000 blanks after a claim cost 1.2 s of processor time here, 100,000 cost 12 s by the measurement of the reviewer. The line is also printed whole, 30,000 characters long.

## Acceptance

- [x] 200,000 blanks cost no more than a line without a claim, held by a test in the way of the other speed tests
- [x] a finding shows at most 200 characters of the claim, held by a test

## Notes

The figure for 100,000 blanks is the one of the reviewer; the main agent measured 30,000 alone.

## Approval log

- 2026-12-27T00:22:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:05+0100 — column → testing by main-agent@3-pillars-tasks-management. built in 99da066c; waits for the full suite of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
