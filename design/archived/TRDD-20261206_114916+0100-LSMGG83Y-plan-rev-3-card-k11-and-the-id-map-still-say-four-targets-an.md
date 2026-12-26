---
trdd-id: LSMGG83Y
title: Plan rev 3 card K11 and the id map still say four targets and cargo new
column: superseded
status: archived
created: 2026-12-06T11:49:16+0100
updated: 2026-12-25T12:37:25+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-06T11:49:16+0100
superseded-by: [0L8OPJFX]
---

# Plan rev 3 card K11 and the id map still say four targets and cargo new

design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md lines 502 to 506 say `cargo new` and "the 4 targets"; design/specs/proposals/20261109_232000+0100-kanbangrep-plan-id-map.md line 171 titles the prerequisite "with the four targets". The committed pin (4034399) has eight targets, after the owner order of 2026-12-03 that plugins ship precompiled for every platform, and the scaffold card TRDD-TO7GP4VC was reworded to `cargo init` and eight targets. Done when: the plan and id map state eight targets and the command actually used, or a dated note records why they are left as history.

## Approval log

- 2026-12-06T11:49:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T12:37:25+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the USER, 2026-12-25: the TRDDs are the kanban, the fourth tool "is just an aggregator, something to query all TRDDs at once"; it is built in Node on the reader of trddgrep, so the Rust crate, its cache, watcher, binaries and parity tests are not needed (Design on TRDD-0L8OPJFX).

## Done when

- [ ] the plan and id map state eight targets and the command actually used, or a dated note records why they stay as history
