---
trdd-id: HW9KAZUN
title: the rules name janitor tools that this plugin does not ship
column: todo
status: tasked
created: 2026-11-18T20:49:46+0100
updated: 2026-11-18T20:49:46+0100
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
approval-datetime: 2026-11-18T20:49:46+0100
---

# the rules name janitor tools that this plugin does not ship

## Issue
Audit rows I8 and I9. `rules/trdd-design-tasks.md` line 96 tells agents to run `sanitize-reports`, a janitor tool; lines 136 and 144 and `rules/references/trdd-design-tasks-full.md` (227, 239, 251, 1023) say the drift checks are implemented today by the janitor `scripts/detectors/trdd-drift.py`. Neither ships in this plugin.
## Task
Reword each so the rule stands alone: name the behaviour, and say no checker ships here, or point to the plugin own tool where one exists.
## Acceptance
- [ ] No shipped rule tells an agent to run a janitor tool.

## Approval log

- 2026-11-18T20:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
