---
trdd-id: Y2GGSXD0
title: eht and unblock-when are read by next and the board
column: backburner
status: tasked
created: 2026-12-07T09:35:58+0100
updated: 2026-12-07T09:36:23+0100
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
approval-datetime: 2026-12-07T09:35:58+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
---

# eht and unblock-when are read by next and the board

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. eht edges are indexed but not read (BLOCKER_FIELDS src/lib/trdd-graph.ts:327, src/lib/pillar/index-open.ts:87), so a parent shows READY while its eht cards are open; unblock-when is neither indexed nor evaluated by trddgrep.

## Approval log

- 2026-12-07T09:35:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
