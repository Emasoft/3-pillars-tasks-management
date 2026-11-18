---
trdd-id: 16ARL81Y
title: the trddgrep parity harness compares read verbs only and the bundle reorder of K94 was never run on write paths
column: backburner
status: tasked
created: 2026-11-18T19:06:09+0100
updated: 2026-11-18T19:06:09+0100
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
approval-datetime: 2026-11-18T19:06:09+0100
---

# the trddgrep parity harness compares read verbs only and the bundle reorder of K94 was never run on write paths

## Issue
Commit a7c5ef9 (TRDD-8ZVBIW66) changed `dist/trddgrep.mjs` by a module reorder: `state-dir.ts`, `index-decision.ts` and `registry.ts` now come before the card-graph module, with three new init calls. The worker read the whole bundle diff and found the module bodies the same text, and the parity harness `scripts_dev/n5lfrs19-parity.sh` gave 23 of 23 calls the same; but those 23 calls are read verbs run with `--no-index` (board, porcelain, column, next, roots, why, unblocks, show, search, lint, validate). The registry write (`observeCorpus`), the index build and every write verb (new, set, append, check-box, move, edit, archive, fix) were not run against the baseline bundle. The harness is a gitignored scratch script, so this check lives nowhere in the repository.
## Task
Extend the parity check to the write paths: run the baseline bundle and the current one on two equal copies of a design dir with a temporary HOME, once with the index (no `--no-index`) and once per write verb on a fixed card, and compare stdout, stderr, exit code and the resulting files (design copy, registry, index state). Decide whether the harness becomes a tracked test or stays a script, and record why.
## Acceptance
- [ ] A run shows the current `dist/trddgrep.mjs` and the baseline agree on the registry write, the index build and each write verb, or names every difference with its cause.
- [ ] The harness lives in a tracked file, or this TRDD records why it stays in `scripts_dev/`.

## Approval log

- 2026-11-18T19:06:09+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
