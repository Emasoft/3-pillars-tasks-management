---
trdd-id: WIUABHX2
title: scripts/cpv_network_resilience.py is mode 100644 with a shebang, waiting on the canon fix of CPV issue 307
column: backburner
status: tasked
created: 2026-11-29T11:00:43+0100
updated: 2026-11-29T11:00:43+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T11:00:43+0100
---

# scripts/cpv_network_resilience.py is mode 100644 with a shebang, waiting on the canon fix of CPV issue 307

## Issue
Moved here on 2026-11-29 from box 5 of TRDD-I22EFJHJ. CPV --strict warns that scripts/cpv_network_resilience.py has a shebang but git mode 100644. It is a canon file, so the fix comes with the next canon sync after Emasoft/claude-plugins-validation#307 is fixed, not from a local chmod. Pick this up when #307 is closed; it lives in another repo, so nothing here clears it automatically.

## Acceptance
- [ ] After Emasoft/claude-plugins-validation#307 is closed, the file is synced from the canon and CPV --strict no longer warns on it.

## Approval log

- 2026-11-29T11:00:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
