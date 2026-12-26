---
trdd-id: WSJZJBMS
title: Launchers refuse Node 26 and do not check the native module ABI
column: cancelled
status: archived
created: 2026-11-04T14:17:58+0100
updated: 2026-12-26T03:20:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-04T14:17:58+0100
implementation-commits: [8d48815]
blocked-by: []
---

# Launchers refuse Node 26 and do not check the native module ABI

## Approval log

- 2026-11-04T14:17:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-19T06:50:22+0100 — column → backburner. decision obsolete: better-sqlite3 is gone. Cleared blocked-by (--clear-blocker override).
- 2026-12-26T03:20:22+0100 — CANCELLED by main-agent@3-pillars-tasks-management. the native module is gone.

## Checklist

- [x] Measure Node 26 install of pinned better-sqlite3 (prebuild or source) and in-memory open
- [x] Measure ABI-mismatch behaviour of src loader and bin/trddgrep under Node 26
- [x] One picker pick_node MIN MAX; installer/uninstaller use MIN 18; find-node18.sh moved to scripts_dev
- [x] Native range decision per measurement
- [x] ensure-deps.sh writes .node-abi; launchers compare and fall back to no-index mode
- [x] tests/launcher-node.test.mjs written, each assertion seen failing once
- [x] launcher-node, installer, uninstall-rules tests pass on Node 22

## Findings

- 2a: Node 26.12.1 + better-sqlite3 12.11.1 used the cached v147 prebuild (~/.npm/_prebuilds); in-memory db opened. Native range widened to 22-26. 2b: an ABI-127 build under Node 26 makes trddgrep fall back to the walk loudly (exit 0, same 43 rows). prrdgrep/specgrep never load better-sqlite3 and refuse --no-index.
- Regression caught and fixed in this card: with 26 in range, a PATH-first Node 26 beat the keg Node 22 that built node_modules, so tests/index-location.test.mjs went 10 pass 9 fail. pick_node now prefers the Node matching the .node-abi stamp or, in a dev checkout, the one that loads the build.
- Out of scope follow-ups: package.json engines <26.0.0 and the 22-25 messages in its build/test/typecheck scripts; src/lib/pillar/sqlite-loader.ts:57 says Node 22-25; src/scripts/trddgrep.mjs:740 says it hard-caps at Node 25; test-file comments say Node 22-25.

## Round 2 (after review of 730f5d6)

- [x] W1 package.json engines node >=22.0.0 <27.0.0 (+ lock packages[""].engines), scripts say 22-26
- [x] W2 no extra node spawn per launcher call: pick_node_abi prints path<TAB>abi; bin/* and ensure-deps.sh use it; test counts probes
- [x] W3 22-25 -> 22-26 in tests comments/messages (skip files modified by another worker)
- [x] W4 verify scripts_dev/find-node18.sh equals 4700f92 version; launcher-node tests all use hostEnv isolating helper (report only)

## Done when

- [x] under a Node 26 test run, tests/launcher-node.test.mjs:141 fails (the PATH-first Node 26 ran although the stamp names the 22 ABI): diagnose launcher vs test assumption, fix, and re-run under both Nodes
- [x] tests/index-location-gaps.test.mjs:84 cannot run under a Node whose directory also holds git (Node 26 at /opt/homebrew/bin): make the precondition independent of the Node dir
- Evidence 2026-11-05: both boxes were fixed in 8d48815, whose message records the diagnosis (test defects, not launcher defects). The :141 PATH-first fake carried the literal ABI 147, which equals REAL_ABI under Node 26; :84 (DD2) used dirname(NODE) as PATH, which holds git when Node sits beside it. Its gate (2026-11-04): launcher-node 19/19 and index-location-gaps 26/26 on Node 22 and Node 26. Re-measured 2026-11-05 under the gate's Node 26: launcher-node 19/19 and DD2 ok; index-location-gaps fails only :386 and :470, with ERR_DLOPEN_FAILED from the one node_modules better-sqlite3 binding, built for ABI 127 (Node 22) per the dlopen error (scripts/ensure-dev-binding.sh rebuilds that single binding for whichever Node npm test picks).
- [ ] a direct node --test run under Node 22 and under Node 26 both load better-sqlite3 (decide: one binding per ABI, or the per-card gate runs npm test under each Node); today npm test rebuilds the single node_modules binding for the Node it picks, so the other Node then fails with ERR_DLOPEN_FAILED

## Notes

- 2026-12-19 main agent: the open box asks how to load better-sqlite3 under two Node ABIs. package.json and src no longer use it (the loader is node:sqlite), so there is no binding to build and the decision is obsolete.
- 2026-12-26: the last box asks for a binding of better-sqlite3 for each Node. The index uses node:sqlite, which is built into Node, and better-sqlite3 is in neither package.json nor the lock file.
