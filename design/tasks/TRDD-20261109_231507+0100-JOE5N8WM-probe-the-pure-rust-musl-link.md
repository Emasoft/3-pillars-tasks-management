---
trdd-id: JOE5N8WM
title: Probe the pure-Rust musl link
column: todo
status: tasked
created: 2026-11-09T23:15:07+0100
updated: 2026-11-09T23:16:18+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:07+0100
labels: [kanbangrep, kgrep-e1]
---

# Probe the pure-Rust musl link

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K10.
Template: T-SPIKE (plan rev 3, section 8)
## Done when
- [ ] rule: use `linker = "rust-lld"` if a hello crate links statically for both musl targets; else upgrade cargo-zigbuild to 0.24.1 and repeat
## Steps
- (1) The hello crate.
  Gate: `file` says statically linked, for both targets.
- (2) Run both in alpine and busybox:glibc under the limits.
  Gate: exit 0 and the expected output.

## Approval log

- 2026-11-09T23:15:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
