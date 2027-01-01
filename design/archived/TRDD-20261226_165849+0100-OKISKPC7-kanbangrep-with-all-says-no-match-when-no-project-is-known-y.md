---
trdd-id: OKISKPC7
title: kanbangrep with all says no match when no project is known yet
column: complete
status: archived
created: 2026-12-26T16:58:49+0100
updated: 2026-12-26T17:00:04+0100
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
approval-datetime: 2026-12-26T16:58:49+0100
implementation-commits: [6c3fc26d]
---

# kanbangrep with all says no match when no project is known yet

Seen on 2026-12-26 in a probe with an empty home folder. The registry held no project, and kanbangrep --all printed: no TRDD matches. That reads like an empty board. The reason is that a project is listed only once a 3-pillars tool has run in it, and never when it lies in a temp folder.

## Acceptance

- [x] with --all and no known project the message says so and how a project gets on the list; the exit code stays 1; held by a test

## Approval log

- 2026-12-26T16:58:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T17:00:04+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the test failed before and passes; it comes with the release after 0.5.0. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
