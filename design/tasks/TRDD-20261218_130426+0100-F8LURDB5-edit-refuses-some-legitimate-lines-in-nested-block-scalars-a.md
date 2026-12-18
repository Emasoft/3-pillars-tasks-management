---
trdd-id: F8LURDB5
title: Edit refuses some legitimate lines in nested block scalars and flow lists
column: todo
status: tasked
created: 2026-12-18T13:04:26+0100
updated: 2026-12-18T13:04:26+0100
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
approval-datetime: 2026-12-18T13:04:26+0100
---

# Edit refuses some legitimate lines in nested block scalars and flow lists

Found by the BIARK6KN code review 2026-12-18 (observed). The line shape rule excuses block scalar bodies of top level keys only, and refuses an edit of the first line of a multi line flow list. It also lets a list item become multi line.

## Approval log

- 2026-12-18T13:04:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
