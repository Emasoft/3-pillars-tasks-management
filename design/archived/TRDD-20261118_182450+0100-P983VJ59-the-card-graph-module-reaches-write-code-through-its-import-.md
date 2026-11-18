---
trdd-id: P983VJ59
title: the card graph module reaches write code through its import of trdd-store
column: complete
status: archived
created: 2026-11-18T18:24:50+0100
updated: 2026-11-18T18:39:37+0100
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
- [x] The library bundle of TRDD-N5LFRS19 step 2 either imports no module that holds a write verb, or a test shows that importing it writes nothing on a copy of `design/`, and this TRDD records which.

## Approval log

- 2026-11-18T18:24:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T18:39:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. its box is met by the guard test of commit b5daea3; the remaining gap is recorded on the card and in the test header.

## Result (2026-11-18)

The second branch, by commit b5daea3: the read functions were not moved out of `src/lib/trdd-store.ts`, because esbuild's tree shaking already leaves every write function out of `dist/card-graph.mjs` (none of the write names in its text, by the step 2 worker's sweep), so a move would change source and no shipped byte. Tree shaking is not a contract, so `tests/card-graph-bundle-read-only.test.mjs` pins the result: no write or process name in the bundle text, and an import plus one call of each reader, with HOME, TMPDIR and the XDG folders inside one temp folder and a copy of five cards, leaves that folder unchanged. The workers' mutation runs: a copy that writes into the temp folder fails both tests; one that writes beside itself fails the text test; one with a built-up name writing into HOME fails the sandbox test; one with a built-up name writing outside the sandbox passes both, a gap written in the test header. Only cutting the import path (moving the readers into a module with no write import) would close it; that is not needed for an accidental regression, which would use plain names.
