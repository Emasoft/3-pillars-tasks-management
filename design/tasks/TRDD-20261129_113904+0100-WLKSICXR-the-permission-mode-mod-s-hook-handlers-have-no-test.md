---
trdd-id: WLKSICXR
title: the permission-mode mod's hook handlers have no test
column: todo
status: tasked
created: 2026-11-29T11:39:04+0100
updated: 2026-11-29T11:39:08+0100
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
approval-datetime: 2026-11-29T11:39:04+0100
---

# the permission-mode mod's hook handlers have no test

## Issue
Found 2026-11-29 for TRDD-1CABUJ1U. hooks/permission-mode/register.ts is reached by tests only through its switch registration (hooks/tests/switches.test.ts:498-529 expects the sw-mod-permission-mode switch). Its handlers have no test: tool-call (lines 136-168, the set_mode tool), tool-check (171-197), permission-request (200-215) and turn-complete (219-244). hooks/tests/permission-mode-logic.test.ts covers only the pure logic file.

## Acceptance
- [ ] A kit test (hooks/tests/permission-mode.test.ts) starts a session and asserts: set_mode accepts an allowed mode and refuses one outside allowedModes; the tool-check gate; the permission-request and turn-complete paths; the switch log line.
- [ ] The test fails on a copy of register.ts with one handler removed.

## Approval log

- 2026-11-29T11:39:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:39:08+0100 — column → todo by main-agent@3-pillars-tasks-management. found for TRDD-1CABUJ1U; standalone project, main agent approves.
