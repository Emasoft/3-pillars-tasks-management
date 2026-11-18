---
trdd-id: ORBEZY77
title: the read-only guard of the card-graph bundle misses a write with a built-up name to a path outside its sandbox
column: backburner
status: tasked
created: 2026-11-18T18:40:58+0100
updated: 2026-11-18T19:09:35+0100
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
approval-datetime: 2026-11-18T18:40:58+0100
---

# the read-only guard of the card-graph bundle misses a write with a built-up name to a path outside its sandbox

## Issue
`tests/card-graph-bundle-read-only.test.mjs` (commit b5daea3, TRDD-P983VJ59) pins that `dist/card-graph.mjs` writes nothing with two tests: a name sweep of the bundle text, and an import run whose HOME, TMPDIR and XDG folders sit in one temp folder that must not change. A worker's mutation run (mutD, report `reports_dev/sonnet-worker/20261118_183620+0100-N5LFRS19-step2b.md`, read by the main session) showed that a copy which builds the name `'write'+'FileSync'` and writes to a path outside that temp folder passes both. The bundle is read-only today only because esbuild's tree shaking drops the write code that `src/lib/pillar/card-graph.ts` reaches through its import of `src/lib/trdd-store.ts` (which imports `./pillar/edit`). The header of the test names the gap.
## Task
Close the gap at its cause: move the read functions the module needs (`listTrddFiles`, `parseTrddFile`, `findTrddInSibling` and what they call) out of `src/lib/trdd-store.ts` into a module under `src/lib/pillar/` that imports no write code, re-export them from `trdd-store.ts` so no caller changes, and point `card-graph.ts` at it. A pure move: no output of any bundle changes except by bytes the move itself explains. Then add to the guard a check of the library bundle's esbuild input graph: none of its inputs may be a module that holds a write verb.
## Acceptance
- [ ] The esbuild input graph of `dist/card-graph.mjs` holds no module that defines a write verb or calls a write function of `fs`, and a test asserts it.
- [ ] The three CLI bundles keep their output on the parity harness of TRDD-N5LFRS19 (23 calls the same), and the two existing guard tests still pass.

## Approval log

- 2026-11-18T18:40:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Growth of the bundle's import graph (2026-11-18)

TRDD-8ZVBIW66 (commit a7c5ef9) re-exported `readyQueueFrom` from `src/lib/trdd-doctor.ts` and `parseFrontmatter`, `registryPath`, `projectDesignDirForLocal` through `src/lib/pillar/card-graph.ts`, so the esbuild inputs of `dist/card-graph.mjs` grew: `trdd-doctor.ts` and its init chain (first re-export), then `src/lib/pillar/registry.ts`, `index-decision.ts` and `state-dir.ts` (second, worker's metafile diff; `registry.ts` holds `observeCorpus`, which writes the registry, and imports `updateJson` of `json-io.ts`). The read-only guard still passes, so tree shaking keeps those writers out of the text; the gap of this card is now wider by those modules.
Correction: the modules added by the `readyQueueFrom` re-export were not measured with a metafile (only the bundle text grew by 129 lines); only the three of the second re-export come from a measured input-list diff.
