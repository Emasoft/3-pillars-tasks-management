---
trdd-id: Q1A5NRW0
title: Guard reading of a protected block that is the last header entry may differ from the reader
column: todo
status: tasked
created: 2026-12-18T15:31:50+0100
updated: 2026-12-18T15:32:27+0100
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
approval-datetime: 2026-12-18T15:31:50+0100
---

# Guard reading of a protected block that is the last header entry may differ from the reader

BIARK6KN 2026-12-18. Named as open by the implementation worker, direction unknown. One case run, a last entry written as |+ followed by a stray line, emptying that line is accepted and show --json reads the value as before plus nothing extra (user and one newline). Other directions not probed.

## Approval log

- 2026-12-18T15:31:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
