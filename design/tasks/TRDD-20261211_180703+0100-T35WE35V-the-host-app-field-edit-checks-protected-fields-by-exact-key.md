---
trdd-id: T35WE35V
title: the host app field edit checks protected fields by exact key name only
column: backburner
status: tasked
created: 2026-12-11T18:07:03+0100
updated: 2026-12-11T18:07:03+0100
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
approval-datetime: 2026-12-11T18:07:03+0100
---

# the host app field edit checks protected fields by exact key name only

Read from source on 2026-12-11, not run. editTrdd and the shared field writer do not normalise the keys and values they are given. setFrontmatterField has callers at trdd-store.ts lines 667, 1021, 1473 and 1758 whose arguments were not traced to see which carry caller text. Related: TRDD-BIARK6KN, which has a different cause.

## Acceptance

- [ ] a test runs the editTrdd route and every spelling that would write a protected field is refused
- [ ] each caller of setFrontmatterField that passes caller text is listed and covered

## Approval log

- 2026-12-11T18:07:03+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
