---
trdd-id: EQVOUH97
title: a subagent cannot force a compaction that writes a handoff into design
column: backburner
status: tasked
created: 2026-12-07T13:15:36+0100
updated: 2026-12-07T13:15:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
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
---

# a subagent cannot force a compaction that writes a handoff into design

Gap of the design guard (fb530ff, TRDD-SIADVR8L), from the builder report (reports_dev/mods-expert/20261207_113548+0100-design-guard.md, private). A subagent that floods the main conversation may push it into auto-compaction, and the handoff saved then passes as the main conversation's. Not checked live.

## Approval log

- 2026-12-07T13:15:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
