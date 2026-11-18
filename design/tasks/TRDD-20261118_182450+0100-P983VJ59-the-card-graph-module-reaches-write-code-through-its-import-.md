---
trdd-id: P983VJ59
title: the card graph module reaches write code through its import of trdd-store
column: backburner
status: tasked
created: 2026-11-18T18:24:50+0100
updated: 2026-11-18T18:24:50+0100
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
approval-datetime: 2026-11-18T18:24:50+0100
---

# the card graph module reaches write code through its import of trdd-store

## Issue
Step 1 of TRDD-N5LFRS19 (commit dc67a84) moved the card reader, blocker graph and next feeder into `src/lib/pillar/card-graph.ts`. The module only calls read functions (`listTrddFiles`, `parseTrddFile`, `findTrddInSibling`), but it imports them from `src/lib/trdd-store.ts`, which also holds the write verbs and imports `./pillar/edit`. So the import graph of the module reaches write code, and a library bundle of it (box 3 of TRDD-N5LFRS19) carries that code. Read by the main session in the module header and its import line.
## Task
Show that importing the library bundle of step 2 runs no write code and writes nothing, or move the read functions out of `src/lib/trdd-store.ts` into a module that imports no write code, so that the card graph imports only that one. Pick one and record why.
## Acceptance
- [ ] The library bundle of TRDD-N5LFRS19 step 2 either imports no module that holds a write verb, or a test shows that importing it writes nothing on a copy of `design/`, and this TRDD records which.

## Approval log

- 2026-11-18T18:24:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
