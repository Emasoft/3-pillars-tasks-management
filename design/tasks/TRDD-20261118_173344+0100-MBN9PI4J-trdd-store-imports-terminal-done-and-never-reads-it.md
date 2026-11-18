---
trdd-id: MBN9PI4J
title: trdd-store imports TERMINAL_DONE and never reads it
column: backburner
status: tasked
created: 2026-11-18T17:33:44+0100
updated: 2026-11-18T17:33:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T17:33:44+0100
---

# trdd-store imports TERMINAL_DONE and never reads it

## Issue
`src/lib/trdd-store.ts:32` imports `TERMINAL_DONE` from `./trdd-vocabulary` and never reads it: tsc with `noUnusedLocals` reports TS6133 on it (run by the worker of step 0 of TRDD-N5LFRS19 on 2026-11-18, report `reports_dev/sonnet-worker/20261118_172918+0100-N5LFRS19-step0.md`; the import line read by the main session). The only other mentions in the file are comments at line 1874. The twin finding, the unused `parseDecisionBlocker` import of `src/lib/trdd-edit-guard.ts:37`, is already a box of TRDD-YTMZIMXM.
## Task
Remove `TERMINAL_DONE` from the import list of `src/lib/trdd-store.ts`, keep the comments that name it, rebuild the bundles, and run the type-check.
## Acceptance
- [ ] `TERMINAL_DONE` is no longer imported by `src/lib/trdd-store.ts`, tsc with `noUnusedLocals` reports no TS6133 on that file, and `node scripts/typecheck.mjs` shows no new error.
- [ ] `node scripts/check-dist.mjs` passes after the rebuild.

## Approval log

- 2026-11-18T17:33:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
