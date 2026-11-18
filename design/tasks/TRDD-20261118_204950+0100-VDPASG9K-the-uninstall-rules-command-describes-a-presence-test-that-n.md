---
trdd-id: VDPASG9K
title: the uninstall-rules command describes a presence test that no script runs
column: todo
status: tasked
created: 2026-11-18T20:49:50+0100
updated: 2026-11-18T20:49:50+0100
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
approval-datetime: 2026-11-18T20:49:50+0100
---

# the uninstall-rules command describes a presence test that no script runs

## Issue
Audit row I10. `commands/3p-uninstall-rules.md` line 17 says both plugins run a presence test reading `installed_plugins.json` and `settings.json`; by the audit grep no script under `scripts/` reads either, and commit 29a7301 removed the presence gate (TRDD-QOTJU5XU).
## Task
Describe what the uninstaller does today.
## Acceptance
- [ ] The command text matches `scripts/uninstall-rules.mjs`.

## Approval log

- 2026-11-18T20:49:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
