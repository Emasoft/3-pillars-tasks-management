---
trdd-id: ZIJRB96K
title: installer.test.mjs tests install-rules.mjs as a program that no hook runs after 5d
column: complete
status: archived
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T19:44:23+0100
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
approval-datetime: 2026-11-28T18:14:14+0100
implementation-commits: [48d6295]
---

# installer.test.mjs tests install-rules.mjs as a program that no hook runs after 5d

Found 2026-11-28 in the 5d sweep of TRDD-P0F9IGRW (mods agent report reports_dev/mods-expert-developer-agent/20261128_180307+0100-p0f9-inc5d-paused.md). After 5d no session-start hook runs scripts/install-rules.mjs; only the uninstaller imports it. tests/installer.test.mjs still runs it as a program. Decide: keep the tests that cover what the uninstaller imports, and drop or move the rest. Parent work TRDD-P0F9IGRW.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-28T19:44:23+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in 48d6295; installer 23, uninstall-rules 16, data-bin-shim 19 run by the main agent; follow-up for the test-only install() is its own card.

## Acceptance

- [x] scripts/install-rules.mjs has no program entry, and installer.test.mjs, uninstall-rules.test.mjs and data-bin-shim.test.mjs call install() in-process instead of running it as a program.
