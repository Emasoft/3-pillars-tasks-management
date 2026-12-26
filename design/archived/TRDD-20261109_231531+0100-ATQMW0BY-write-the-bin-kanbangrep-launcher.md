---
trdd-id: ATQMW0BY
title: Write the bin/kanbangrep launcher
column: superseded
status: archived
created: 2026-11-09T23:15:31+0100
updated: 2026-12-25T12:35:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:31+0100
eht: [F7EOK0Y3]
labels: [kanbangrep, kgrep-e10]
superseded-by: [0L8OPJFX]
---

# Write the bin/kanbangrep launcher

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K85.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] it picks the binary from `uname -s` and `-m` (one fork, or $OSTYPE and $HOSTTYPE when set); with a missing, non-executable, noexec or quarantined binary it exits 2 with the matching hint (K1, K3, K4, K5)
Edge cases (plan section 5 ids): K1, K3, K4, K5

## Approval log

- 2026-11-09T23:15:31+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:35:07+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes

2026-12-04 main agent: targets changed by the amendment of 2026-12-04 on TRDD-0L8OPJFX (TRDD-4V5O7D0L, USER rule ship-plugins-with-precompiled-binaries.md): 8 targets incl. glibc, musl and Windows x64/arm64; read it before working this card.
