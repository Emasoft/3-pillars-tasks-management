---
trdd-id: 1CABUJ1U
title: nineteen of thirty-two components are named by no test
column: complete
status: archived
created: 2026-11-29T09:11:52+0100
updated: 2026-11-29T11:39:21+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-29T09:11:52+0100
---

# nineteen of thirty-two components are named by no test

## Issue
CPV --strict on 2026-11-29 at 35a4285 reports RC-TEST-COVERAGE: 19 of 32 testable components are referenced by no test: hooks/debug-log/logic.ts, hooks/debug-log/register.ts, hooks/kanban-assign/logic.ts, hooks/mod-manager/files.ts, hooks/mod-manager/logic.ts, hooks/permission-mode/register.ts, hooks/real-path.ts, hooks/requirements-converter/logic.ts, hooks/requirements-drafts/register.ts, hooks/switch-followers.ts, hooks/switches/logic.ts, hooks/switches/register.ts, hooks/tests/engine-answers.ts, hooks/tests/masters.ts, hooks/tests/plugin-setup-world.ts, hooks/tests/switch-world.ts, skills/mods-requirements-drafts-search/SKILL.md, skills/rebuild-binaries/SKILL.md, commands/3p-uninstall-rules.md. The four hooks/tests/*.ts files are test helpers, so counting them as components may be a CPV false positive.
Classes, 2026-11-29 (sonnet-worker read of each path and of CPV 5.32.1 check_test_coverage; the needle code at validate_plugin.py 7259-7332 was read by the main session). Covered by tests that CPV does not credit (12): hooks/debug-log/logic.ts, hooks/debug-log/register.ts, hooks/kanban-assign/logic.ts, hooks/mod-manager/files.ts, hooks/mod-manager/logic.ts, hooks/real-path.ts, hooks/requirements-converter/logic.ts, hooks/requirements-drafts/register.ts, hooks/switches/logic.ts, hooks/switches/register.ts, skills/mods-requirements-drafts-search/SKILL.md, commands/3p-uninstall-rules.md. They are reached by relative imports, by .mjs tests CPV never reads, by paths built from segments, or only through hooks/index.ts; mod-manager/files.ts and mod-manager/logic.ts have no direct assertion. Test helpers, not components (4): hooks/tests/engine-answers.ts, masters.ts, plugin-setup-world.ts, switch-world.ts. No test needed (2): hooks/switch-followers.ts (its function body is empty until a timer-governing switch exists) and skills/rebuild-binaries/SKILL.md (it only runs scripts/build_tools.py, which tests/test_build_tools.py tests). Partly tested (1): hooks/permission-mode/register.ts, its handlers go to TRDD-WLKSICXR. The matcher defects are filed as Emasoft/claude-plugins-validation#310. Not done on purpose: writing literal paths into test comments only to satisfy CPV.

## Acceptance
- [x] Each listed path is either covered by a test or recorded here with the reason it needs none.
- [x] The hooks/tests helpers question is settled; if CPV miscounts them, an issue is filed on Emasoft/claude-plugins-validation.

## Approval log

- 2026-11-29T09:11:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:58+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
- 2026-11-29T11:39:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every path classed; matcher defects filed as CPV#310; the one real gap is TRDD-WLKSICXR.
