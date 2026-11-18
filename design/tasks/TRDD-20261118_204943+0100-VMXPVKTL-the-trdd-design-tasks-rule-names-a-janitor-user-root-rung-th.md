---
trdd-id: VMXPVKTL
title: the trdd-design-tasks rule names a janitor USER root rung that the code no longer has
column: todo
status: tasked
created: 2026-11-18T20:49:43+0100
updated: 2026-11-18T20:49:43+0100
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
approval-datetime: 2026-11-18T20:49:43+0100
---

# the trdd-design-tasks rule names a janitor USER root rung that the code no longer has

## Issue
Audit row I7, checked by the main session 2026-11-18: `rules/trdd-design-tasks.md` line 35 and `rules/references/trdd-design-tasks-full.md` line 1004 describe a rung (b), the janitor data folder `design/`, in the USER root resolution; `src/lib/pillar/user-design-root.ts` lines 5-6 resolve only `PILLARS_USER_DESIGN_DIR` and then `~/.claude/3-pillars/design`. The rule contradicts the shipped code and names another product path. Line 673 of the reference also lists that folder in a find command.
## Task
Remove rung (b) and the janitor folder from both rule texts, keeping the true resolution order.
## Acceptance
- [ ] Both rule texts give the resolution order of `user-design-root.ts` and name no janitor folder.

## Approval log

- 2026-11-18T20:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
