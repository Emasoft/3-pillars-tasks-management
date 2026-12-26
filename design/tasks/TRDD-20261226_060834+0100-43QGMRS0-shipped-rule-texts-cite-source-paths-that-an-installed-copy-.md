---
trdd-id: 43QGMRS0
title: shipped rule texts cite source paths that an installed copy does not have
column: backburner
status: tasked
created: 2026-12-26T06:08:34+0100
updated: 2026-12-26T06:08:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T06:08:34+0100
---

# shipped rule texts cite source paths that an installed copy does not have

Reported on 2026-12-26 by the workers of the small fixes, seen by the main agent. rules/trdd-design-tasks.md line 35 and rules/references/trdd-design-tasks-full.md lines 1152 and 1191 name files under src/. The rules are installed into the rules folder of the user, where nobody can open those paths. TRDD-4LVR2DP8 corrected the kanban rule alone.

## Acceptance

- [ ] no file under rules/ cites a path under src/ of this repository, held by a test over the whole folder

## Approval log

- 2026-12-26T06:08:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
