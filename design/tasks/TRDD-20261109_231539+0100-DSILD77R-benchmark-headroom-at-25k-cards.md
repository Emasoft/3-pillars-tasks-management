---
trdd-id: DSILD77R
title: Benchmark headroom at 25k cards
column: blocked
status: tasked
created: 2026-11-09T23:15:39+0100
updated: 2026-12-23T07:12:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:39+0100
npt: [EELUMS9V]
labels: [kanbangrep, kgrep-e12]
depends-on: [TRDD-EELUMS9V]
blocked-by: [TRDD-EELUMS9V]
pre-block-column: backburner
---

# Benchmark headroom at 25k cards

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K109.
Template: T-AUDIT (plan rev 3, section 8)
## Done when
- [ ] query at most 150 ms; rebuild at most 1.5 s; shards under 4 MiB; lines under 256 KB
Edge cases (plan section 5 ids): D11

## Approval log

- 2026-11-09T23:15:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:12:07+0100 — column → blocked. Set by fix from depends-on.
