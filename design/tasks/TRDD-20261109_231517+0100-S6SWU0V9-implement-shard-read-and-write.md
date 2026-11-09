---
trdd-id: S6SWU0V9
title: Implement shard read and write
column: todo
status: tasked
created: 2026-11-09T23:15:17+0100
updated: 2026-11-09T23:16:29+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:17+0100
eht: [0LQLN3NR]
labels: [kanbangrep, kgrep-e5]
---

# Implement shard read and write

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K42.
Template: T-FEAT (plan rev 3, section 8)
Order (plan section 10): after K03.
## Done when
- [ ] tmp plus rename under a per-shard File::lock; a corrupt shard is rebuilt with a warning; ENOSPC and EROFS keep the old files; stale tmp files of dead pids are removed (S3, S5, S7)
## Steps
- (1) Tests: a kill -9 mid-write, a truncated shard, a full disk (a tiny fixture disk image made with hdiutil, removed after), and a read-only store.
  Gate: they fail.
- (2) Implement.
  Gate: they pass, and the disk image is detached and deleted.
Edge cases (plan section 5 ids): S3, S5, S7

## Approval log

- 2026-11-09T23:15:17+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
