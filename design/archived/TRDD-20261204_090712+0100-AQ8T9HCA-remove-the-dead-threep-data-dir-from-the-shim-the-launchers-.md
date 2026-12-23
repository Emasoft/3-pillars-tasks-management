---
trdd-id: AQ8T9HCA
title: remove the dead THREEP_DATA_DIR from the shim, the launchers and their tests
column: complete
status: archived
created: 2026-12-04T09:07:12+0100
updated: 2026-12-04T20:33:21+0100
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
approval-datetime: 2026-12-04T09:07:12+0100
implementation-commits: [9bec1ac]
---

# remove the dead THREEP_DATA_DIR from the shim, the launchers and their tests

## Task

THREEP_DATA_DIR is dead since TRDD-XIVKGKWM increment 4 (0f1dc5a): the bash launchers no longer read it, and in the .mjs launchers dataDirOf still loops over it but only to fill a `data` field nothing reads. Remove it everywhere it is still produced or tested:
- the <DATA>/bin shim text: scripts/install-rules.mjs (shimText) and the plugin-setup mod code that writes the shim (the mods agent finds where; the claim that hooks/plugin-setup/rules-io.ts names it is unverified: a grep of hooks/ found it only in hooks/tests);
- the `data` field and the THREEP_DATA_DIR loop of dataDirOf in bin/*.mjs (keep showInherited);
- the tests that set it: tests/data-bin-shim.test.mjs, tests/launcher-entry.test.mjs, tests/launcher-node.test.mjs, hooks/tests/plugin-setup-{logic,io,rules-io}.test.ts;
- the stale case names in tests/launcher-entry.test.mjs ("a stale .node-abi stamp adds no --no-index" and the --no-index cases fed by THREEP_DATA_DIR).

Mod code is developed only by the mods-expert-developer agent.

## Acceptance

- [x] No tracked file under bin, scripts, hooks or tests names THREEP_DATA_DIR, except a dated comment saying it was removed.
- [x] The launcher, shim and plugin-setup test files pass on Node 22 and 26.

## Approval log

- 2026-12-04T09:07:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

2026-12-04T17:46:20+0100 — Partial state: optional shim export implemented in setup and obsolete export removed from legacy installer/launchers. Workers reported focused shim, launcher and parity passes on Node 22/26. Hook typecheck stopped before compilation because generated declarations did not match the installed CLI; matching declarations must be generated in isolation before hook verification. No reload or bypass.
- 2026-12-04T20:33:21+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column todo).

## Notes

2026-12-04T20:31:00+0100 — Acceptance evidence. Box 1: `git grep -n THREEP_DATA_DIR -- bin scripts hooks tests` exits 1; the only tracked hits are three design cards. Box 2: on the uncommitted tree, `node --test tests/data-bin-shim.test.mjs tests/launcher-entry.test.mjs tests/launcher-node.test.mjs tests/plugin-setup-config.test.mjs` is 66/66 on Node v22.23.5 and on Node v26.13.1; `node scripts/test-hooks.mjs` is 544 pass, 0 fail, 13 files on both Node versions. `node scripts/check-bundles.mjs` exits 0 (4 bundles, 1366526 bytes). The hook typecheck stopped before this turn on stale 2.1.332 declarations; it now compiles green against matching 2.1.336 declarations in an isolated scratch root (0 error lines, 38 of 38 hook files checked), with the scratch sources byte-identical to the checkout and a planted type error returning exit 1 as the control.
