---
trdd-id: QNL9DV1E
title: Implement watch --daemon with leases
column: backburner
status: tasked
created: 2026-11-09T23:15:30+0100
updated: 2026-11-09T23:16:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:30+0100
eht: [VA4LMET2]
labels: [kanbangrep, kgrep-e9]
---

# Implement watch --daemon with leases

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K137.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] it exits within 1 min of its last lease turning 10 min stale; a second daemon exits 0 with `leader already running` (W7)
Edge cases (plan section 5 ids): W7

## Approval log

- 2026-11-09T23:15:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
