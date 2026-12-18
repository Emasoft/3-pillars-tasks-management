---
trdd-id: LE34YA5F
title: set updated writes the current time while reporting the given date
column: todo
status: tasked
created: 2026-12-18T16:14:18+0100
updated: 2026-12-18T16:14:18+0100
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
approval-datetime: 2026-12-18T16:14:18+0100
---

# set updated writes the current time while reporting the given date

Probed 2026-12-18 on a scratch corpus: set <id> updated 2020-01-01T00:00:00+0100 printed that value as written, exit 0, and the file held the current time. The set handler in src/lib/trdd-store.ts writes the field and then stamps updated: over it unless --no-bump is passed. Fix together with TRDD-XTWFDBEX: no automatic stamp when the field being set is updated.

## Approval log

- 2026-12-18T16:14:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
