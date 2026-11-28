---
trdd-id: XA9KN265
title: The launchers fall back to a .deps folder in the plugin root that nothing fills after 5d
column: complete
status: archived
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T19:33:19+0100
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
implementation-commits: [0dd1e00]
---

# The launchers fall back to a .deps folder in the plugin root that nothing fills after 5d

Found 2026-11-28 in the 5d sweep of TRDD-P0F9IGRW. bin/<tool> and bin/<tool>.mjs look for better-sqlite3 in <root>/.deps when DATA has none. Only a manual run of scripts/ensure-deps.sh ever filled it, and that script is retired in 5d. Decide whether the fallback is still needed (a development checkout runs npm install at the root) and remove it or document what fills it.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T19:33:19+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fallback removed in 0dd1e00; launcher-entry 21, launcher-node 22, data-bin-shim 19 run by the main agent.

## Acceptance

- [x] The launchers no longer fall back to <root>/.deps: a dev checkout with no named data dir has no data dir, adds no NODE_PATH entry and reads no stamp, and a test covers it.
