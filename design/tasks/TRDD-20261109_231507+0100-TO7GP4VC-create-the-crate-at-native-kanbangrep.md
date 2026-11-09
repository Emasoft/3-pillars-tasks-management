---
trdd-id: TO7GP4VC
title: Create the crate at native/kanbangrep
column: todo
status: tasked
created: 2026-11-09T23:15:07+0100
updated: 2026-11-09T23:16:18+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:07+0100
npt: [O1QUN35P]
eht: [568JG6ZJ]
labels: [kanbangrep, kgrep-e2]
---

# Create the crate at native/kanbangrep

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K11.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [ ] `cargo build --locked` passes, edition 2024, Cargo.lock committed
## Steps
- (1) `cargo new --name kanbangrep`; add the dependencies chosen so far.
  Gate: `cargo tree` lists only the approved crates.
- (2) rust-toolchain.toml at 1.97 with the 4 targets.
  Gate: `rustup show` inside the dir picks it.

## Approval log

- 2026-11-09T23:15:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
