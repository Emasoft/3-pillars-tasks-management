---
trdd-id: 3I95CV38
title: the shipped kanban rule and its column reference define columns by ai-maestro roles and ai-maestro PRRD rules
column: todo
status: tasked
created: 2026-11-18T23:55:55+0100
updated: 2026-11-18T23:55:55+0100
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
approval-datetime: 2026-11-18T23:55:55+0100
---

# the shipped kanban rule and its column reference define columns by ai-maestro roles and ai-maestro PRRD rules

## Issue
Read by the main session 2026-11-18 while listing the columns: `rules/references/universal-kanban-3p300-columns.md` defines the 3.0.0 columns from the ai-maestro spec (`governance-rules` head `c8b0e9cb`) and cites ai-maestro `PRRD G3.1`-`G10.1`; `design_ai_review` is "reviewed by the COS or the MANAGER", `approval` names chief-of-staff or manager as approvers, and `plan` cites ai-maestro `PRRD G10.1`. Those are roles and rules of another product. A standalone install has one Claude and the USER (as `rules/universal-kanban.md` itself says in its mono-agent section). TRDD-QOTJU5XU has an open box to reconcile the installed rules with the removed agent code; this card is that point for the kanban rule and its reference.
## Task
Define each column by what must be true of the card, with the standalone actors (the project Claude and the USER), and cite only this plugin's own spec or PRRD; keep the column names and order unchanged.
## Acceptance
- [ ] Neither file names an ai-maestro role or rule as part of a column definition.

## Approval log

- 2026-11-18T23:55:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
