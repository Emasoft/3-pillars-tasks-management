---
trdd-id: 1CABUJ1U
title: nineteen of thirty-two components are named by no test
column: todo
status: tasked
created: 2026-11-29T09:11:52+0100
updated: 2026-11-29T09:11:58+0100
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

## Acceptance
- [ ] Each listed path is either covered by a test or recorded here with the reason it needs none.
- [ ] The hooks/tests helpers question is settled; if CPV miscounts them, an issue is filed on Emasoft/claude-plugins-validation.

## Approval log

- 2026-11-29T09:11:52+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-29T09:11:58+0100 — column → todo by main-agent@3-pillars-tasks-management. found by CPV --strict at 35a4285; standalone project, main agent approves.
