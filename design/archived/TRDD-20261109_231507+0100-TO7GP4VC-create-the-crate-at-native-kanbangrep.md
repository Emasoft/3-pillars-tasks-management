---
trdd-id: TO7GP4VC
title: Create the crate at native/kanbangrep
column: complete
status: archived
created: 2026-11-09T23:15:07+0100
updated: 2026-12-06T12:27:13+0100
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
implementation-commits: [5c83c1f]
---

# Create the crate at native/kanbangrep

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K11.
Template: T-INFRA (plan rev 3, section 8)
## Done when
- [x] From the repo root, `rustup run 1.97 cargo build --locked --manifest-path native/kanbangrep/Cargo.toml` passes, edition 2024, Cargo.lock committed
## Steps
- (1) BEFORE init, verify the eight-target prerequisite TRDD-O1QUN35P with the existing environment guard: from the crate directory, with RUSTUP_TOOLCHAIN unset and auto-install off (RUSTUP_AUTO_INSTALL=0), `rustup show active-toolchain` names native/kanbangrep/rust-toolchain.toml as the override source, and that file names channel 1.97 and exactly the 8 targets.
  Gate: the override source is the project rust-toolchain.toml and tomllib reads channel "1.97" with exactly the 8 targets.
- (2) From the repo root, `rustup run 1.97 cargo init --bin --vcs none --edition 2024 --name kanbangrep native/kanbangrep`; add the dependencies chosen so far.
  Gate: from the repo root, `rustup run 1.97 cargo tree --manifest-path native/kanbangrep/Cargo.toml` lists only the approved crates.

## Approval log

- 2026-11-09T23:15:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-06T12:27:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Acceptance box ticked on commit 5c83c1f; prerequisite O1QUN35P and effect card 568JG6ZJ are archived; the plan wording drift is carded as LSMGG83Y.

## Verification

- 2026-12-05 — Commit 5c83c1f. Acceptance box 1 ticked on a LOCKED OFFLINE build: `cargo build --locked` on rustc 1.97.1 (8bab26f4f 2026-07-14), host aarch64-apple-darwin (macOS arm64), with a warmed dependency cache (offline; no network fetch). Cross-target builds and the K07 checks are UNVERIFIED. EHT TRDD-568JG6ZJ is complete and archived in f9f3995.
- 2026-12-05 — Historical verification (pre-existing; the two commands are distinct). Host build: `CARGO_NET_OFFLINE=true RUSTUP_AUTO_INSTALL=0 CARGO_TARGET_DIR="$PWD/reports_dev/cheap-worker/kanbangrep-review-target" rustup run 1.97 cargo build --locked --offline --manifest-path "$PWD/native/kanbangrep/Cargo.toml"` — the HOST target was LINKED on a locked offline build. Musl target: `CARGO_NET_OFFLINE=true RUSTUP_AUTO_INSTALL=0 CARGO_TARGET_DIR="$PWD/reports_dev/kanbangrep/target" rustup run 1.97 cargo check --locked --offline --target x86_64-unknown-linux-musl --manifest-path native/kanbangrep/Cargo.toml` — musl COMPILE (check) ONLY, NOT linked. Runtime and the K07 checks remain UNVERIFIED, and the remaining six targets remain unverified.
