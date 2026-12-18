---
trdd-id: IGH43G4R
title: header guard message can offer edit where the edit gate refuses
column: todo
status: tasked
created: 2026-12-18T20:07:41+0100
updated: 2026-12-18T20:07:41+0100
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
approval-datetime: 2026-12-18T20:07:41+0100
---

# header guard message can offer edit where the edit gate refuses

From review of TRDD-XTWFDBEX, not run: the verb mode refusal in src/lib/pillar/trdd-header-guard.ts picks the edit wording from finished column lines alone. finishedRepairOf also checks the archived zone and the repairable header end. Make both use one test. Wording only, no write is let through.

## Approval log

- 2026-12-18T20:07:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
