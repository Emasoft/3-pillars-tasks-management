---
trdd-id: F541RZWA
title: the bundled CLI reads the ai-maestro agent registry for env and for the writer identity of new move and archive
column: todo
status: tasked
created: 2026-11-18T20:49:32+0100
updated: 2026-11-18T20:54:55+0100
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
approval-datetime: 2026-11-18T20:49:32+0100
---

# the bundled CLI reads the ai-maestro agent registry for env and for the writer identity of new move and archive

## Issue
Found by the self-containment audit of 2026-11-18 (worker report `reports_dev/sonnet-worker/20261118_204119+0100-selfcontained-audit.md`, rows R1 to R4; R4 text checked by the main session at `dist/trddgrep.mjs` 10816 and 10865). All three bundles carry ai-maestro-derived code that reads `~/.aimaestro/agents/registry.json`: the `env` verb uses it to print mode agent or standalone (`src/lib/pillar/environment.ts`, `src/lib/ecosystem-constants.ts`; `dist/trddgrep.mjs` 9785-9889, the same body in `dist/prrdgrep.mjs` and `dist/specgrep.mjs` 5442-5480 by diff). `new`, `move` and `archive` resolve the writer from env `AID_AUTH` and that registry (`src/lib/trdd-identity.ts`, `src/lib/session-secret.ts`): on a machine whose registry has rows they refuse to default the identity ("on a machine that hosts the ai-maestro harness"), so the plugin behaves differently when another product is installed. The owner ordered the plugin independent of ai-maestro (TRDD-QOTJU5XU, 2026-11-10; again 2026-11-18). TRDD-TJ5EON8O (complete) handled the archive write path under AID_AUTH; read it before changing that branch.
## Task
Remove the registry read and `AID_AUTH` resolution: `env` reports the corpus only, and the writer identity is the flag value or `main-agent@<project-id>`. Delete the modules left unused, rebuild the three bundles, and rewrite the tests that assert the removed behaviour.
## Acceptance
- [ ] No bundle reads the ai-maestro agent registry or resolves the writer from `AID_AUTH` (a grep of `dist/*.mjs` for `registry.json` and for reads of `AID_AUTH` prints nothing; help and message text naming them is removed or reworded in the same change), typecheck and lint are clean, and the changed test files pass run alone.

## Approval log

- 2026-11-18T20:49:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
