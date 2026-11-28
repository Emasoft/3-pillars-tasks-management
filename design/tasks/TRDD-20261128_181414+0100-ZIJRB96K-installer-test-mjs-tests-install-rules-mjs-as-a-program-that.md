---
trdd-id: ZIJRB96K
title: installer.test.mjs tests install-rules.mjs as a program that no hook runs after 5d
column: todo
status: tasked
created: 2026-11-28T18:14:14+0100
updated: 2026-11-28T18:14:14+0100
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
---

# installer.test.mjs tests install-rules.mjs as a program that no hook runs after 5d

Found 2026-11-28 in the 5d sweep of TRDD-P0F9IGRW (mods agent report reports_dev/mods-expert-developer-agent/20261128_180307+0100-p0f9-inc5d-paused.md). After 5d no session-start hook runs scripts/install-rules.mjs; only the uninstaller imports it. tests/installer.test.mjs still runs it as a program. Decide: keep the tests that cover what the uninstaller imports, and drop or move the rest. Parent work TRDD-P0F9IGRW.

## Approval log

- 2026-11-28T18:14:14+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
