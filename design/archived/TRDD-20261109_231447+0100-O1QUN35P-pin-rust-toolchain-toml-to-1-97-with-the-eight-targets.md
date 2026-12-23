---
trdd-id: O1QUN35P
title: Pin rust-toolchain.toml to 1.97 with the eight targets
column: complete
status: archived
created: 2026-11-09T23:14:47+0100
updated: 2026-12-04T22:11:32+0100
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
blocked-by: []
pre-block-column: 
implementation-commits: [403439948542618e1dbc3c670b37f8db9dd1d3f9]
---

# Pin rust-toolchain.toml to 1.97 with the eight targets

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card K11, npt derived: Pin rust-toolchain.toml to 1.97 with the four targets.
## Done when
- [x] Pin rust-toolchain.toml to 1.97 with the eight targets of the 2026-12-04 amendment on TRDD-0L8OPJFX

## Approval log

- 2026-11-09T23:14:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T03:16:17+0100 — column → blocked by main-agent@3-pillars-tasks-management. target list waits on TRDD-4V5O7D0L (precompiled-binaries rule of 2026-12-03)
- 2026-12-04T04:05:17+0100 — column → todo by main-agent@3-pillars-tasks-management. targets settled by the 2026-12-04 amendment on TRDD-0L8OPJFX Cleared blocked-by (--clear-blocker override).
- 2026-12-04T22:11:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. pin file landed in 4034399 only (A native/kanbangrep/rust-toolchain.toml), commit blob 37d134d6 identical to working tree blob.

## Notes

2026-12-04 main agent: targets changed by the amendment of 2026-12-04 on TRDD-0L8OPJFX (TRDD-4V5O7D0L, USER rule ship-plugins-with-precompiled-binaries.md): 8 targets incl. glibc, musl and Windows x64/arm64; read it before working this card.
- 2026-12-04 evidence (scoped, by fast-worker): native/kanbangrep/rust-toolchain.toml readback shows exactly `channel = "1.97"` and the eight targets of the 2026-12-04 amendment (aarch64/x86_64-apple-darwin, x86_64/aarch64-unknown-linux-gnu, x86_64/aarch64-unknown-linux-musl, x86_64/aarch64-pc-windows-msvc); tomllib parse of that file returns channel "1.97" and those 8 targets in that order.
- Rustup evidence (independent run from the actual crate directory native/kanbangrep, with RUSTUP_TOOLCHAIN unset and RUSTUP_AUTO_INSTALL=0): `rustup show active-toolchain` exit 0 names the project TOML as the override source (`1.97-aarch64-apple-darwin (overridden by .../native/kanbangrep/rust-toolchain.toml)`); `rustup run 1.97 rustc --version` exit 0 resolves rustc 1.97.1 (8bab26f4f 2026-07-14).
- Validator evidence (main-session run on 2026-12-04, command shown relative to the repository root: `./bin/trddgrep --design-dir "$(pwd -P)/design" --no-index validate`): exit 1, five corpus errors, zero diagnostics for O1QUN35P and TO7GP4VC.
- Handoff evidence: the TO7GP4VC card was read back in full and its Steps are verified as text only — prerequisite verification first (step 1), then `rustup run 1.97 cargo init --bin --vcs none --edition 2024 --name kanbangrep native/kanbangrep` and the `--manifest-path native/kanbangrep/Cargo.toml` tree/build commands. NO crate was created, NO build was run, and no targets were cross-linked or built; only the card text was checked.
- Status as of 2026-12-04: the pin file native/kanbangrep/rust-toolchain.toml is UNCOMMITTED (git status shows `?? native/`); on that date this card stays in `todo` with its acceptance box unticked and no `implementation-commits:` entry.
- Card integrity: the TOML readback and the TO7GP4VC Steps above were read and re-read after the Notes were written.
