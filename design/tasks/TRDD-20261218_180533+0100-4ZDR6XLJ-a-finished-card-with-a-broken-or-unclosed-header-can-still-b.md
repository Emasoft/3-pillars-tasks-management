---
trdd-id: 4ZDR6XLJ
title: a finished card with a broken or unclosed header can still be changed through edit
column: todo
status: tasked
created: 2026-12-18T18:05:33+0100
updated: 2026-12-18T18:05:33+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-18T18:05:33+0100
---

# a finished card with a broken or unclosed header can still be changed through edit

Found 2026-12-18 while fixing GitHub issue 62. Reproduced: with no closing fence the body is writable. By the repair rule of TRDD-XTWFDBEX, unguarded header fields can change while a header stays broken (read from the rule, not run). The fence part is fixed within XTWFDBEX; close this card when that is verified and the field exposure is decided.

## Approval log

- 2026-12-18T18:05:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
