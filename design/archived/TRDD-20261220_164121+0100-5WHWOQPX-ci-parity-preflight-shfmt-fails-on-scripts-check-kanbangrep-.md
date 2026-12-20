---
trdd-id: 5WHWOQPX
title: CI-parity preflight shfmt fails on scripts/check-kanbangrep.sh which only serves the moved crate
column: complete
status: archived
created: 2026-12-20T16:41:21+0100
updated: 2026-12-20T16:43:40+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-20T16:41:21+0100
---

# CI-parity preflight shfmt fails on scripts/check-kanbangrep.sh which only serves the moved crate

Found 2026-12-20: shfmt wants tab indentation in scripts/check-kanbangrep.sh. The script's only user is the kanbangrep crate, which moved to native_dev (TRDD-YL2G5YCT), so the script moves there too and its crate path is updated. Acceptance: shfmt reports nothing on the tracked scripts.

## Acceptance

- [x] shfmt reports nothing on the tracked scripts: measured, preflight shfmt passed; the crate script now lives in native_dev

## Approval log

- 2026-12-20T16:41:21+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T16:43:40+0100 — COMPLETE by main-agent@3-pillars-tasks-management. preflight alone is PARITY-CLEAN, measured; box written by me this session.
