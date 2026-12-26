---
trdd-id: C106YRB9
title: Provide the build-from-source fallback
column: superseded
status: archived
created: 2026-11-09T23:15:32+0100
updated: 2026-12-25T12:35:14+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:32+0100
labels: [kanbangrep, kgrep-e10]
superseded-by: [0L8OPJFX]
---

# Provide the build-from-source fallback

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K90.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] a developer-only skill rebuilds kanbangrep from source; the install path never compiles and a missing binary exits 2 with a hint (2026-12-04 amendment on TRDD-0L8OPJFX)

## Approval log

- 2026-11-09T23:15:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:35:14+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Notes

2026-12-04 main agent: targets changed by the amendment of 2026-12-04 on TRDD-0L8OPJFX (TRDD-4V5O7D0L, USER rule ship-plugins-with-precompiled-binaries.md): 8 targets incl. glibc, musl and Windows x64/arm64; read it before working this card.
