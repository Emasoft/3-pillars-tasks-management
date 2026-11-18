---
trdd-id: FIZ2IRFV
title: 28 src modules of the ai-maestro identity stack are in no bundle
column: complete
status: archived
created: 2026-11-18T20:49:54+0100
updated: 2026-11-18T21:03:22+0100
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
approval-datetime: 2026-11-18T20:49:54+0100
---

# 28 src modules of the ai-maestro identity stack are in no bundle

## Issue
By the audit (DEAD section), 28 files under `src/lib` and `src/types` (agent-registry, governance, signed-ledger, session-auth, host-keys, argon2 and others) are in none of the four bundles and are imported only by each other; `tests/bundle-no-aimaestro-stack.test.mjs` asserts they stay absent from the bundles. `argon2` is a devDependency only. Not checked: references by a dynamic string.
## Task
Remove the 28 files and the devDependency they alone need, keep or rewrite the absence test so it still guards the bundles, and run typecheck and lint. This comes before the code change of the registry card, per the rule that dead code goes first in its own commit.
## Acceptance
- [x] The 28 files are gone, typecheck and lint are clean, the bundles build byte-identical, and the absence test passes run alone.

## Approval log

- 2026-11-18T20:49:54+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T21:03:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the 28 dead modules are removed with typecheck, build and the named tests checked; the devDependency removal is TRDD-B3Y50GQ6.

## Result (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_205524+0100-FIZ2IRFV-dead-modules.md`. The worker found no live importer in the build scripts or tests, removed the 28 files with `git rm`, and emptied `tests/typecheck-baseline.txt` (its 27 lines all named the deleted files; checked by the main session with `comm`; the brief allowed editing a baseline). Checked by the main session: `npm run typecheck` exit 0, "0 baseline errors remain"; `npm run build` exit 0 and `git status -- dist` empty, so the bundles are byte-identical; run alone, `tests/bundle-no-aimaestro-stack.test.mjs` 1 of 1, `tests/installer.test.mjs` 26 of 26, `tests/data-bin-shim.test.mjs` 19 of 19, `tests/uninstall-rules.test.mjs` 13 of 13; a grep of hooks, skills, commands and the plugin manifest for the module names finds one plain word in `commands/3p-uninstall-rules.md`. Not done: lint, because `package.json` defines no lint script; `typecheck:hooks`, which exits 2 before and after (no types folder). The devDependency part of the Task moved to TRDD-B3Y50GQ6, because the lock must change with it; two stale comments are TRDD-4CWMPU9T.
