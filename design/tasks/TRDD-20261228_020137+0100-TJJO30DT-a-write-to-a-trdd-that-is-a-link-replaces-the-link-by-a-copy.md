---
trdd-id: TJJO30DT
title: a write to a TRDD that is a link replaces the link by a copy
column: backburner
status: tasked
created: 2026-12-28T02:01:37+0100
updated: 2026-12-28T02:01:37+0100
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
approval-datetime: 2026-12-28T02:01:37+0100
---

# a write to a TRDD that is a link replaces the link by a copy

Found on 2026-12-28 by the simulations of TRDD-PA2DC9T1, in 0.5.0 and not tried on the code of today: a card in design/tasks that is a link to a file elsewhere was a file of its own after set, and the file it had led to was left as it was. Two cards with one id and different text are the result.

## Acceptance

- [ ] it is tried on the code of today, and either the file behind the link is written or the write is refused with the reason, held by a test

## Approval log

- 2026-12-28T02:01:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
