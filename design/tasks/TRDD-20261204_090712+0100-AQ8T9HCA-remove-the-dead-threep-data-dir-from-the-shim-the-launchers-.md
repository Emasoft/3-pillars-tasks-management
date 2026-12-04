---
trdd-id: AQ8T9HCA
title: remove the dead THREEP_DATA_DIR from the shim, the launchers and their tests
column: todo
status: tasked
created: 2026-12-04T09:07:12+0100
updated: 2026-12-04T09:07:12+0100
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

- [ ] No tracked file under bin, scripts, hooks or tests names THREEP_DATA_DIR, except a dated comment saying it was removed.
- [ ] The launcher, shim and plugin-setup test files pass on Node 22 and 26.

## Approval log

- 2026-12-04T09:07:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
