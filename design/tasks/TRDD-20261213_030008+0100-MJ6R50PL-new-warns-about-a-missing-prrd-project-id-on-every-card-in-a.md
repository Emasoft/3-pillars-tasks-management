---
trdd-id: MJ6R50PL
title: new warns about a missing PRRD project-id on every card in a project without a PRRD
column: testing
status: tasked
created: 2026-12-13T03:00:08+0100
updated: 2026-12-13T05:32:05+0100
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
approval-datetime: 2026-12-13T03:00:08+0100
implementation-commits: [9b7bdae]
---

# new warns about a missing PRRD project-id on every card in a project without a PRRD

GitHub issue 59. A missing PRRD never blocks work, so new stays silent when design/requirements/PRRD.md does not exist, and still warns when the file exists and gives no project-id. The card keeps no scope or project-id field then; an absent scope means project.

## Approval log

- 2026-12-13T03:00:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-13T03:23:41+0100 — column → dev. a worker is implementing the fix for GitHub issue 59; moved straight from backburner.
- 2026-12-13T05:32:05+0100 — column → testing. implemented and single test files pass; full suite runs before the push.
