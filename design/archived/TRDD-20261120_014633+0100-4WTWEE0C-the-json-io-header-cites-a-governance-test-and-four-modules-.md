---
trdd-id: 4WTWEE0C
title: the json-io header cites a governance test and four modules that do not exist in this plugin
column: complete
status: archived
created: 2026-11-20T01:46:33+0100
updated: 2026-11-20T02:59:57+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-20T01:46:33+0100
implementation-commits: [39ded6f]
---

# the json-io header cites a governance test and four modules that do not exist in this plugin

## Issue
The module header of src/lib/json-io.ts (about line 38) says `tests/governance/one-json-io-implementation.test.ts` fails if a fifth copy of the JSON read/write pair is hand-written. No such file exists in this repository: not in git ls-files, not on disk under tests/ (found by the TRDD-XZ9YG6EU worker on 2026-11-20 and checked by the main session). The header table also names ai-maestro modules (services/element-management-service.ts and three more) that are not in this plugin. The comment claims a guard that does not run.

## Task
Either add the governance test (a test that fails when a second loadJsonSafe or updateJson copy appears under src), or change the header so it states only what holds in this plugin. Decide which, record why, and make the header true.

## Acceptance
- [x] The json-io header names no test and no module that does not exist in this repository, or the named test exists and fails on a planted fifth copy.

## Approval log

- 2026-11-20T01:46:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-20T01:46:53+0100 — column → todo by main-agent@3-pillars-tasks-management. a comment claims a guard test that does not exist (git ls-files and find over tests, 0 hits).
- 2026-11-20T02:59:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. 39ded6f: the json-io header names no missing test or module; checked by the main session (grep 0 hits for element-management, one-json-io, MAJ-01; typecheck and check:dist 0); the rest of the file is TRDD-ZOX9GUVB.

## Result

2026-11-20 main agent: 39ded6f makes the header true instead of adding the guard test: no code here writes a second copy, and the test would be a feature the card does not need. The header now says the module was ported, names no missing test or module, and asks that every settings-shaped JSON read and write stay in this module. The rest of the file still cites cards, functions and modules of the codebase it was ported from (THE GATE block and others): split to its own card, minted the same day.
The remaining references are TRDD-ZOX9GUVB.
