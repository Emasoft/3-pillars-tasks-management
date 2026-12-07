---
trdd-id: 25SA1EEV
title: the board shows blocked cards and their blockers first with a holds-up count
column: backburner
status: tasked
created: 2026-12-07T09:35:57+0100
updated: 2026-12-07T09:36:21+0100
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
approval-datetime: 2026-12-07T09:35:57+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
---

# the board shows blocked cards and their blockers first with a holds-up count

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. The board (src/scripts/trddgrep.mjs:1392-1440) sorts columns by card count and shows no holds-up count; the blocked column is not pinned. Golden rule 83 wants blockers given priority.

## Approval log

- 2026-12-07T09:35:57+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
