---
trdd-id: MBN9PI4J
title: trdd-store imports TERMINAL_DONE and never reads it
column: complete
status: archived
created: 2026-11-18T17:33:44+0100
updated: 2026-12-25T19:12:14+0100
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
- [x] `TERMINAL_DONE` is no longer imported by `src/lib/trdd-store.ts`, tsc with `noUnusedLocals` reports no TS6133 on that file, and `node scripts/typecheck.mjs` shows no new error.
- [x] `node scripts/check-dist.mjs` passes after the rebuild.

## Evidence

- 2026-12-25: src/lib/trdd-store.ts names TERMINAL_DONE only in a comment; scripts/typecheck.mjs reports no error, and the bundles were built from the source the same day. The check script is called scripts/check-bundles.mjs now.

## Approval log

- 2026-11-18T17:33:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-25T19:12:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. found done when all open TRDDs were checked against the code. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
