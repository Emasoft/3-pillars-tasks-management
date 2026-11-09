---
trdd-id: R0FLSUA4
title: Exit on EPIPE, parent death or signals, never on stdin
column: backburner
status: tasked
created: 2026-11-09T23:15:29+0100
updated: 2026-11-09T23:16:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:29+0100
labels: [kanbangrep, kgrep-e9]
---

# Exit on EPIPE, parent death or signals, never on stdin

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K82.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] with stdin closed at start the watcher stays up; it exits within 2 s of its parent's death; signals exit cleanly (W5, W6, C13)
Edge cases (plan section 5 ids): W5, W6

## Approval log

- 2026-11-09T23:15:29+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
