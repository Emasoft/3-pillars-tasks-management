---
trdd-id: L9U9N03E
title: Remove the orphans the dead-export removals left behind
column: complete
status: archived
created: 2026-12-04T03:19:27+0100
updated: 2026-12-04T03:22:05+0100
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
approval-datetime: 2026-12-04T03:19:27+0100
implementation-commits: [6734367]
---

# Remove the orphans the dead-export removals left behind

## Task

The dead-export removals 31567ac and 44ae42a (TRDD-XZ9YG6EU, closed) left orphans behind: the doc comments of readyQueue (trdd-doctor.ts), readTrdd (trdd-store.ts) and startPillarIndexVerifyWatchdog (end of index-verify.ts); the watchdog-only names VerifyWatchdogOptions, DEFAULT_INTERVAL_MS, DEFAULT_INITIAL_DELAY_MS and runIndexVerifyTick (index-verify.ts, each referenced only by the others); and the imports TRDD_ZONES, listTrddFiles and parseTrddFile in trdd-graph.ts, which only loadTrddGraph used. Found by the advisor review of 2026-12-04 and confirmed by grep the same day.

## Acceptance

- [x] The orphans above are removed in one commit; build, check:bundles and typecheck pass, and the index test files pass.

## Approval log

- 2026-12-04T03:19:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-04T03:22:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column dev).
