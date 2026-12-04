---
trdd-id: 0RWVGI1F
title: Write the build script
column: todo
status: tasked
created: 2026-11-09T23:15:31+0100
updated: 2026-12-04T04:04:53+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:31+0100
labels: [kanbangrep, kgrep-e10]
---

# Write the build script

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K86.
Template: T-INFRA (plan rev 3, section 8)
Order (plan section 10): after K10.
## Done when
- [ ] the 8 targets of the 2026-12-04 amendment on TRDD-0L8OPJFX built by the per-target method listed there, CARGO_BUILD_JOBS=4, cross dirs removed after, `du -sh` recorded

## Approval log

- 2026-11-09T23:15:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

2026-12-04 main agent: targets changed by the amendment of 2026-12-04 on TRDD-0L8OPJFX (TRDD-4V5O7D0L, USER rule ship-plugins-with-precompiled-binaries.md): 8 targets incl. glibc, musl and Windows x64/arm64; read it before working this card.
