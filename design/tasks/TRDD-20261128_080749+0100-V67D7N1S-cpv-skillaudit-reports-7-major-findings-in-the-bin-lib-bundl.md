---
trdd-id: V67D7N1S
title: CPV skillaudit reports 7 MAJOR findings in the bin/lib bundles after the move from dist
column: backburner
status: tasked
created: 2026-11-28T08:07:49+0100
updated: 2026-11-28T08:07:49+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-28T08:07:49+0100
---

# CPV skillaudit reports 7 MAJOR findings in the bin/lib bundles after the move from dist

CPV strict on a git archive export of d4611a3 (run: scratchpad cpv1/run.txt lines 122-143; worker report reports_dev/fast-worker/20261128_080221+0100-cpv-strict-d4611a3.md): exit 2, CRITICAL 0, MAJOR 8, MINOR 8, NIT 0, WARNING 17. 0 DESERIALIZATION lines in the whole 817-line output. The earlier MAJORs ENV_RECON and RC-BUILD-OUTPUT-SHIPS-SOURCE no longer appear. 7 MAJOR come from skillaudit scanning the bundles, which it did not flag under dist/: TOOL_SHADOW at trddgrep.mjs:1433, prrdgrep.mjs:2725, specgrep.mjs:2725, card-graph.mjs:1277, each js-yaml's own Object.defineProperty(objectKeys, pairKey, { value: true }) (third-party library code); A2A_DATA_LEAK at trddgrep.mjs:10730, prrdgrep.mjs:6115, specgrep.mjs:6115, each our own UsageError text 'the block of a new rule is appended after the text' from src/lib/pillar/cli.ts (function at 806-877). MINOR: SHELL_EXEC x4 on gray-matter's javascript engine eval (disabled at run time by the engine override and the fence refusal of TRDD-COME41V8), REGEX_DOS x4 on PRRD_META_TAIL_RE (TRDD-FUPWC09X). The 8th MAJOR is eslint failing in the export because it has no node_modules (@eslint/js not found), the same artifact recorded on TRDD-GNP3YBVA. Next: send CPV the file:line evidence for each, ask whether skillaudit can recognize generated bundles of third-party code or whether a declared-generated path exists, and decide on verified facts whether the A2A message text in cli.ts is reworded.

## Approval log

- 2026-11-28T08:07:49+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
