---
trdd-id: XA9KN265
title: The launchers fall back to a .deps folder in the plugin root that nothing fills after 5d
column: todo
status: tasked
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T18:14:14+0100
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
approval-datetime: 2026-11-28T18:14:14+0100
---

# The launchers fall back to a .deps folder in the plugin root that nothing fills after 5d

Found 2026-11-28 in the 5d sweep of TRDD-P0F9IGRW. bin/<tool> and bin/<tool>.mjs look for better-sqlite3 in <root>/.deps when DATA has none. Only a manual run of scripts/ensure-deps.sh ever filled it, and that script is retired in 5d. Decide whether the fallback is still needed (a development checkout runs npm install at the root) and remove it or document what fills it.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
