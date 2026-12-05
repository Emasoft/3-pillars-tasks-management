---
trdd-id: 568JG6ZJ
title: Add the fmt and clippy check script
column: complete
status: archived
created: 2026-11-09T23:14:47+0100
updated: 2026-12-05T03:35:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:14:47+0100
labels: [kanbangrep, kgrep-e2]
implementation-commits: [e179eba]
---

# Add the fmt and clippy check script

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K11, eht derived: Add the fmt and clippy check script.
## Done when
- [x] Add the fmt and clippy check script

## Approval log

- 2026-11-09T23:14:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-05T03:35:27+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fmt+clippy check script landed in e179eba and verified offline (real run, fixture clean+defect, pin guard negatives, ShellCheck, UBS).

## Verification

- 2026-12-05 — Commit e179eba. Verification evidence, all OFFLINE (CARGO_NET_OFFLINE=true RUSTUP_AUTO_INSTALL=0, warmed cache, no downloads). (1) Real run of `scripts/check-kanbangrep.sh` from outside the repo (/tmp) with CARGO_TARGET_DIR=reports_dev/cheap-worker/kanbangrep-check-target: exit 0. (2) Disposable fixture copy (script, Cargo.toml, Cargo.lock, rust-toolchain.toml, src/main.rs) run from /tmp: clean exit 0; after a formatting defect introduced in the fixture src/main.rs, exit 1 with the rustfmt `Diff in /private/tmp/.../src/main.rs` pointing at that fixture main — not the repo. (3) Toolchain guard negatives: fixture without rust-toolchain.toml exits 1 ("crate toolchain override not applied"); an exported RUSTUP_TOOLCHAIN=nonexistent-xyz-999 is neutralised (exit 0). (4) ShellCheck `-s sh` exit 0 (no findings); scoped UBS exit 0 (Critical 0, Warning 0); `sh -n` clean. The script uses `rustup run <selected>` for both cargo fmt --check and cargo clippy --locked --all-targets -- -D warnings.
