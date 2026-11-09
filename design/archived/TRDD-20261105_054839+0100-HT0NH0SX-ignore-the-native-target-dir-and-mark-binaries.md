---
trdd-id: HT0NH0SX
title: Ignore the native target dir and mark binaries
column: complete
status: archived
created: 2026-11-05T05:48:39+0100
updated: 2026-11-09T22:50:03+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-05T05:48:39+0100
labels: [kanbangrep, kgrep-p]
implementation-commits: 6aa6c32
---

# Ignore the native target dir and mark binaries

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P07.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [x] target/ is ignored and the binaries are marked binary
## Steps
- (1) Add `native/kanbangrep/target/` to .gitignore.
  Gate: `git check-ignore -v native/kanbangrep/target/x` names the line.
- (2) Add `bin/native/** binary -diff` to .gitattributes.
  Gate: `git check-attr binary bin/native/x/kanbangrep` says set.

## Approval log

- 2026-11-05T05:48:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-09T22:50:03+0100 — COMPLETE by main-agent@3-pillars-tasks-management. P07 delivered in 6aa6c32: both gates run and passing.
