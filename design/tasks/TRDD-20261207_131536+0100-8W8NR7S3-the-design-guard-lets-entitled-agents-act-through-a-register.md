---
trdd-id: 8W8NR7S3
title: the design guard lets entitled agents act through a registered guarantor
column: blocked
status: tasked
created: 2026-12-07T13:15:36+0100
updated: 2026-12-19T10:21:19+0100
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
approval-datetime: 2026-12-07T13:15:36+0100
npt: []
relevant-rules: [66, 67]
blocked-by: [BKF4CA49]
pre-block-column: backburner
blocker-probe: grep -cE '^column:[[:space:]]+(complete|completed|published|live|superseded|cancelled)$' design/tasks/TRDD-20261119_002518+0100-BKF4CA49-a-guarantor-contract-lets-any-agent-identity-system-vouch-fo.md
blocker-holds-if: not-match:^[1-9]
---

# the design guard lets entitled agents act through a registered guarantor

Gap of the design guard (fb530ff, TRDD-SIADVR8L), from the builder report (reports_dev/mods-expert/20261207_113548+0100-design-guard.md, private). Golden rule 66 lets an entitled agent (MANAGER, CHIEF-OF-STAFF, ORCHESTRATOR) invoke automations in a harness with a registered guarantor; the guard has no guarantor check, so no such agent is recognised. Depends on the guarantor contract TRDD-BKF4CA49.

## Notes

- 2026-12-07 main agent: TRDD-BKF4CA49 moved from npt to blocked-by. As an npt it gave TRDD-BKF4CA49 two parents (lint GRAPH-TWO-PARENTS); this card waits on it, so by golden rule 83 it sits in blocked.
## Approval log

- 2026-12-07T13:15:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T14:13:14+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
