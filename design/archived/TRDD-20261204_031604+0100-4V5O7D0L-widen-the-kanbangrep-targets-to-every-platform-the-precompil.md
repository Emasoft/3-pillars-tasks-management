---
trdd-id: 4V5O7D0L
title: Widen the kanbangrep targets to every platform the precompiled-binaries rule names
column: complete
status: archived
created: 2026-12-04T03:16:04+0100
updated: 2026-12-04T04:04:59+0100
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
approval-datetime: 2026-12-04T03:16:04+0100
---

# Widen the kanbangrep targets to every platform the precompiled-binaries rule names

## Task

The kanbangrep plan (TRDD-0L8OPJFX, plan rev 3, design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md) builds 4 targets: the two darwin slices joined by lipo (K87) and two static musl Linux targets (K10, A24). The USER rule of 2026-12-03 asks for every supported OS, CPU and libc, Windows included. Revise the target list, the launcher (K85) and the build script (K86) before TRDD-O1QUN35P pins "the four targets" in rust-toolchain.toml.

## USER rule (verbatim, ~/.claude/rules/ship-plugins-with-precompiled-binaries.md, 2026-12-03)

"Ship every native binary precompiled for every supported OS, CPU and libc (macOS arm64/x64, Linux x64/arm64 glibc and musl, Windows x64/arm64), in the plugin itself. (A plugin user must never need a compiler, build tools or install scripts.)"

## Open points

- Whether a static musl binary counts for glibc hosts (it runs there) or the rule wants separate glibc builds: ask the USER if the plan keeps static musl only.
- Windows x64 and arm64 targets, and a launcher entry that runs without Git Bash (the bash launcher of K85 does not; TRDD-P0F9IGRW item 12 chose a node entry for the JS tools).
- Toolchain: the plan pins rustc 1.97; this host has stable and 1.100.0 installed (rustup toolchain list, 2026-12-04).
- 2026-12-04 main agent default (advisor): the rule lists glibc and musl separately, so the plan takes it literally (separate glibc and musl builds per Linux CPU) unless the USER says a static musl binary is enough; the kanbangrep chain is not parked on that question.

## Acceptance

- [x] Plan rev 4 (or a dated amendment on 0L8OPJFX) lists every target the rule names, with the build method per target, and TRDD-O1QUN35P, K85 and K86 cards cite it.

## Approval log

- 2026-12-04T03:16:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T04:04:59+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).
