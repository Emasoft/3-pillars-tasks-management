---
trdd-id: H5DXW3EL
title: the silver rules S63-S65 may hold USER orders that the 2026-11-20 statement makes golden
column: backburner
status: tasked
created: 2026-11-20T02:19:54+0100
updated: 2026-11-20T02:19:54+0100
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
approval-datetime: 2026-11-20T02:19:54+0100
---

# the silver rules S63-S65 may hold USER orders that the 2026-11-20 statement makes golden

## Issue
The silver rules S63-S65 of design/requirements/PRRD.md were written by hand by an agent on 2026-11-19 (commit e56aea4) from the USER's mod orders on TRDD-DWX70ZX6 and TRDD-8JXC8AJL. The USER statement of 2026-11-20 (verbatim on TRDD-RJS52J9V) says a rule whose provenance is the USER is golden, and a silver rule is one the agent derives on its own. Some of S63-S65 may therefore be golden rules filed as silver. Not checked yet: which words of each rule are the USER's.
## Task
Read the USER quotes on DWX70ZX6 and 8JXC8AJL. For each of S63-S65, record whether its text states a USER order or a derived rule. Promote a rule that states a USER order with prrdgrep promote --user (the USER asked for it in those orders); leave a derived rule silver and make it cite the golden rule it supports.
## Acceptance
- [ ] Each of S63-S65 is golden if it states a USER order, or silver and citing the golden rule it supports, with the reason on this card.

## Approval log

- 2026-11-20T02:19:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
