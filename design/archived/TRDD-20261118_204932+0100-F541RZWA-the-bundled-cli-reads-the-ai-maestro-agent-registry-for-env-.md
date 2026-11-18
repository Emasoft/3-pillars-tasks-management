---
trdd-id: F541RZWA
title: the bundled CLI reads the ai-maestro agent registry for env and for the writer identity of new move and archive
column: complete
status: archived
created: 2026-11-18T20:49:32+0100
updated: 2026-11-18T23:45:01+0100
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
- [x] No bundle reads the ai-maestro agent registry or resolves the writer from `AID_AUTH` (a grep of `dist/*.mjs` for `registry.json` and for reads of `AID_AUTH` prints nothing; help and message text naming them is removed or reworded in the same change), typecheck is clean (no lint script exists in `package.json`), and the changed test files pass run alone.

## Approval log

- 2026-11-18T20:49:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T23:45:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the CLI reads no ai-maestro state and resolves no AID_AUTH; checked by typecheck, build, a dist grep and twelve test files run alone.

## Result (2026-11-18)

Worker report `reports_dev/sonnet-worker/20261118_211158+0100-F541RZWA-registry.md` and its addendum `reports_dev/sonnet-worker/f541rzwa/followup.md`; the src diff read whole by the main session. Deleted `src/lib/ecosystem-constants.ts`, `src/lib/session-secret.ts`, `src/lib/pillar/environment.ts` (no caller left). `src/lib/trdd-identity.ts`: the writer is the flag value, else `main-agent@<project-id>`, else a refusal when the PRRD declares no project-id; no registry, no `AID_AUTH`. `env` of all three tools prints the corpus, how it was found and (trddgrep) the index, with no mode line. `archive` lost its two refusals (an agent resolved by `AID_AUTH`, and a self-declared `--approver name#uuid`): BEHAVIOUR CHANGE, a self-declared identity is now recorded as given, and on a machine that hosts ai-maestro a call with no flag is no longer refused but takes `main-agent@<project-id>`. Tests rewritten to the new behaviour: no-aimaestro-writes (now asserts that `~/.aimaestro` stays byte-identical and the default identity is used), bundle-no-aimaestro-stack (the two modules added to FORBIDDEN), move-gate (help text), index-location-gaps (env lines), prrd-init (a removed workaround). Checked by the main session: `npm run typecheck` exit 0, 0 baseline errors; `npm run build` exit 0 and a second build byte-identical; the dist grep prints nothing; run alone after both workers stopped: no-aimaestro-writes 4/4, bundle-no-aimaestro-stack 1/1, move-gate 23/23, index-location-gaps 25/25, prrd-init 35/35, data-bin-shim 19/19, installer 26/26, index-location 19/19, scope-classifier 4/4, registry 12/12, positional-args 30/30, uninstall-rules 13/13. Not run: the full suite. Left, with their own TRDDs: the help citing ai-maestro PRRD G12.1 (TRDD-GU5IJEI2), the `aimaestro-trdd.sh` text (TRDD-CEZSHEZI). Also left: `(ai-maestro#NNN)` issue references in comments and one message, and the comment at `src/lib/json-io.ts` 101. The worker broke its brief by writing scratch with heredocs under /tmp and using the Read tool; repo files went through fastedit.
