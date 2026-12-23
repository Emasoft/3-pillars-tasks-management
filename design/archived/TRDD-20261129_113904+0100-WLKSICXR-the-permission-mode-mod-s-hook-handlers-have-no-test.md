---
trdd-id: WLKSICXR
title: the permission-mode mod's hook handlers have no test
column: complete
status: archived
created: 2026-11-29T11:39:04+0100
updated: 2026-11-29T12:17:41+0100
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
implementation-commits: [fd8e0b2, 8ed49f7]
---

# the permission-mode mod's hook handlers have no test

## Issue
Found 2026-11-29 for TRDD-1CABUJ1U. hooks/permission-mode/register.ts is reached by tests only through its switch registration (hooks/tests/switches.test.ts:498-529 expects the sw-mod-permission-mode switch). Its handlers have no test: tool-call (lines 136-168, the set_mode tool), tool-check (171-197), permission-request (200-215) and turn-complete (219-244). hooks/tests/permission-mode-logic.test.ts covers only the pure logic file.
Done 2026-11-29: hooks/tests/permission-mode.test.ts (fd8e0b2, written by the mods-expert-developer agent; report reports/mods-expert-developer-agent/20261129_120456+0100-wlksicxr-permission-mode-test.md, 8ed49f7) holds 20 kit tests of set_mode, the tool-check gate, permission-request, turn-complete and the switch log line. The main session ran the file alone through the agent's scratch runner (same git file set, chmod and claude plugin test as scripts/test-hooks.mjs, other test files skipped): 20 pass; typecheck:hooks exit 0. Mutation copies of register.ts (real file untouched): removing tool-check, permission-request, turn-complete or the observers, or loosening either marker check, turns the targeted tests red; removing tool-call fails every test at load; ignoring allowedModes (register.ts:145) fails the 2 refusal tests, which then get no refusal. Left for a live check: the engine passing the mod's ask on to classic.PermissionRequest, and the ask tests rely on the kit passing approver through tool.check, which ToolCheckArgs does not declare.

## Acceptance
- [x] A kit test (hooks/tests/permission-mode.test.ts) starts a session and asserts: set_mode accepts an allowed mode and refuses one outside allowedModes; the tool-check gate; the permission-request and turn-complete paths; the switch log line.
- [x] The test fails on a copy of register.ts with one handler removed.

## Approval log

- 2026-11-29T11:39:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T11:39:08+0100 — column → todo by main-agent@3-pillars-tasks-management. found for TRDD-1CABUJ1U; standalone project, main agent approves.
- 2026-11-29T12:17:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. kit test committed; 20 pass alone; mutants including allowedModes go red.
