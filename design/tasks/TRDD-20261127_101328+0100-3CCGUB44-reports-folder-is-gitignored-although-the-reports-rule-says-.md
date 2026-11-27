---
trdd-id: 3CCGUB44
title: reports folder is gitignored although the reports rule says it is tracked
column: backburner
status: tasked
created: 2026-11-27T10:13:28+0100
updated: 2026-11-27T10:13:28+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-27T10:13:28+0100
---

# reports folder is gitignored although the reports rule says it is tracked

The tracked .gitignore line 3 ignores reports/, while the reports-and-memory rule says reports/ is git-tracked (final, sanitized reports) and reports_dev/ is the ignored one. Kept ignored for the first public release of TRDD-P3A58658 so nothing unreviewed ships. Decide: track reports/ and sanitize each report before commit, or record why this project keeps it ignored.

## Approval log

- 2026-11-27T10:13:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
