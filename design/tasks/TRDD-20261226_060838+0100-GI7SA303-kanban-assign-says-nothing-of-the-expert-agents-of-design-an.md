---
trdd-id: GI7SA303
title: kanban-assign says nothing of the expert agents of design and plan
column: backburner
status: tasked
created: 2026-12-26T06:08:38+0100
updated: 2026-12-26T11:08:19+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T06:08:38+0100
---

# kanban-assign says nothing of the expert agents of design and plan

hooks/kanban-assign/logic.ts gives the columns design, design_ai_review and plan to the main agent (order of the USER of 2026-11-19). Since the golden rules of 2026-12-07 an expert agent writes the design and the plan and another expert reviews them, and the main agent spawns them, decides, and is the fallback. The table can stay, but the message of the mod names no expert. Found by the check of TRDD-2VWB5W24, which was closed without this note.

## Acceptance

- [ ] the message for these three columns says that an expert agent writes or reviews and that the main agent is the fallback, held by a test

## Notes

- 2026-12-26: the sentence for the three columns is built and tested (expertNote in hooks/kanban-assign/logic.ts). The mod shows no line to anyone yet: that is step 2 of TRDD-8JXC8AJL, which has to use it. The box stays open until then.

## Approval log

- 2026-12-26T06:08:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
