---
trdd-id: ST0OLEZ4
title: the trddgrep index lives outside the design folder
column: blocked
status: tasked
created: 2026-12-07T09:36:00+0100
updated: 2026-12-07T09:44:55+0100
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
approval-datetime: 2026-12-07T09:36:00+0100
npt: []
relevant-rules: [66, 81, 82, 83, 84]
blocked-by: [decision:index-location]
pre-block-column: backburner
---

# the trddgrep index lives outside the design folder

Found by the audit of TRDD-IOD5AQG0 (report kept private in reports_dev/iod-audit/20261207_092757+0100-npt-blocked-freshness.md); golden rules 81 to 84. A plain read writes design/.gitignore and an index file inside design/, so a subagent read writes in design/ against golden rule 66, while golden rule 84 wants every read to go through the indexer. Moving the index out of design/ satisfies both. Decision of the USER pending.

## Approval log

- 2026-12-07T09:36:00+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T09:44:55+0100 — column → blocked. waits for the USER decision on where the index lives (rule 84 vs rule 66).
