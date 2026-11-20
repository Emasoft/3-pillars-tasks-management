---
trdd-id: ZOX9GUVB
title: json-io.ts comments still cite cards, modules and functions of the codebase it was ported from
column: complete
status: archived
created: 2026-11-20T02:59:50+0100
updated: 2026-11-20T05:01:32+0100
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
approval-datetime: 2026-11-20T02:59:50+0100
---

# json-io.ts comments still cite cards, modules and functions of the codebase it was ported from

## Issue
src/lib/json-io.ts was ported from another codebase, and after TRDD-4WTWEE0C fixed its header its other comments still cite things that do not exist in this plugin (checked by the main session 2026-11-20, find over design/ and grep over src/, scripts/, hooks/):
- card ids with no card here: TRDD-CS25TA6W (line 2), TRDD-K71FV649 (36), TRDD-RYFP030K (143), TRDD-ZT3P02PO (150); others in the file (DQ6XN2VP, TS4G74XA, HF2DY4VT) not yet checked;
- THE GATE block (143-165) says "ai-maestro already had these guarantees", names a `lib/json-io.ts` twin, and says `withSettingsLock` "now delegates here"; no `withSettingsLock` exists outside this file;
- lines 40-41 name `InstallElement`, PG01 and the registry `corePluginMissing`, which are not part of this plugin.
A reader of this plugin cannot resolve those references, and the delegation claim is false here.
## Task
Make every comment in src/lib/json-io.ts state only what holds in this plugin: keep each WHY, drop or mark as ported history every reference to a card, module or function that is not here. Comments only, no code change.
## Acceptance
- [x] Every TRDD id cited in src/lib/json-io.ts resolves to a card in this repository, or is marked as a card of the codebase the module was ported from; no comment says a function outside this plugin delegates here.

## Approval log

- 2026-11-20T02:59:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T04:43:09+0100 — column → dev by main-agent@3-pillars-tasks-management. comment fix dispatched to a worker.
- 2026-11-20T05:01:32+0100 — COMPLETE by main-agent@3-pillars-tasks-management. comments fixed in fbc40d9; esbuild output identical to HEAD; dist carries none of the cited ids.
