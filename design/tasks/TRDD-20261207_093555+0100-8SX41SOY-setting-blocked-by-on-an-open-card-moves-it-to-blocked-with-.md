---
trdd-id: 8SX41SOY
title: setting blocked-by on an open card moves it to blocked with its pre-block column
column: backburner
status: tasked
created: 2026-12-07T09:35:55+0100
updated: 2026-12-07T09:36:18+0100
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
approval-datetime: 2026-12-07T09:35:55+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
---

# setting blocked-by on an open card moves it to blocked with its pre-block column

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. set <id> blocked-by [...] on a todo card exits 0 and leaves column todo; only lint reports GRAPH-BLOCKED-NOT-BLOCKED afterwards (src/lib/trdd-graph.ts:624). Fix: the write verb moves the card to blocked and records pre-block-column, or refuses with the move to run.

## Approval log

- 2026-12-07T09:35:55+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
