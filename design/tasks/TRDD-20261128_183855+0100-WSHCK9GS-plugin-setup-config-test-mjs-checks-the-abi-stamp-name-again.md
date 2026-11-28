---
trdd-id: WSHCK9GS
title: plugin-setup-config.test.mjs checks the ABI stamp name against a literal instead of the launchers that read it
column: todo
status: tasked
created: 2026-11-28T18:38:55+0100
updated: 2026-11-28T18:38:55+0100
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
approval-datetime: 2026-11-28T18:38:55+0100
---

# plugin-setup-config.test.mjs checks the ABI stamp name against a literal instead of the launchers that read it

Found 2026-11-28 by the read-only review of the 5d tests. With ensure-deps.sh retired, tests/plugin-setup-config.test.mjs compares deps.abiStamp with a literal. bin/trddgrep.mjs and the bash launchers still read the stamp, so the test can assert that they name CONFIG.deps.abiStamp, which keeps the mod and the launchers from drifting apart.

## Approval log

- 2026-11-28T18:38:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
