---
trdd-id: 4LVR2DP8
title: no spec or PRRD rule owns the kanban column vocabulary and the installed kanban rule cites repo source paths
column: backburner
status: tasked
created: 2026-11-19T19:27:28+0100
updated: 2026-11-19T19:27:28+0100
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
approval-datetime: 2026-11-19T19:27:28+0100
---

# no spec or PRRD rule owns the kanban column vocabulary and the installed kanban rule cites repo source paths

## Issue
Found while closing TRDD-3I95CV38 (2026-11-19): after its rewrite, rules/universal-kanban.md and rules/references/universal-kanban-3p300-columns.md cite DEFAULT_STATUSES (src/types/task.ts, line 32) and VALID_COLUMNS (src/lib/trdd-vocabulary.ts, line 184) as the source of the columns. No spec or PRRD rule of this plugin defines the vocabulary. The rule is installed into the user rules folder, where a reader in another project cannot open those repo paths, and the line numbers drift with every edit of those files.
## Task
Give the vocabulary an owner this plugin ships (a PRRD rule or a spec under design/specs/), and have both rule files cite it instead of repo source lines.
## Acceptance
- [ ] One shipped source owns the 22 columns and the 27-value legal set, and both rule files cite it, not repo source lines.

## Approval log

- 2026-11-19T19:27:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
