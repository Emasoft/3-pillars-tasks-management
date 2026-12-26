---
trdd-id: V67D7N1S
title: CPV skillaudit reports 7 MAJOR findings in the bin/lib bundles after the move from dist
column: complete
status: archived
created: 2026-11-28T08:07:49+0100
updated: 2026-12-25T19:29:48+0100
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
- 2026-12-25T19:29:48+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the findings are gone. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Notes

2026-11-28 main agent: a tldr regex search of run.txt for ENV_RECON, RC-BUILD-OUTPUT, SHIPS-SOURCE and DESERIALIZ returned 0 results, so neither earlier MAJOR appears at any severity in this run. The earlier dist/ runs used CPV 5.23.2 and this one the CPV git head (5.29.x), so the new findings may come from the move, from a newer skillaudit, or both; not separated. CPV session answer: TOOL_SHADOW and A2A_DATA_LEAK here are false positives, filed as Emasoft/claude-plugins-validation#294 (all 7 locations); the fix goes into the detectors and is not in 5.29.0. CPV has no way to mark a path as generated or third-party and will not get one (owner rule: no plugin-side flag may relax a CPV rule), so a bundle finding is fixed in the scanner or at its source. The eslint MAJOR is judged on a tree with node_modules (CI installs them first); on this tree npx eslint . --quiet exits 0. DECISION: wait for the CPV release that carries #294, then re-run CPV strict; the TOOL_SHADOW lines are js-yaml code and cannot be changed at source. The A2A pattern was not read (the skillaudit source was not found in the CPV repo or the uv cache), so no reword of the cli.ts message is made on a guess. This blocks the publish (TRDD-P3A58658), not the setup-mod work.
2026-11-28 main agent: gh issue view 294 --repo Emasoft/claude-plugins-validation shows it OPEN, created 2026-11-28T07:08:27Z, title 'skillaudit TOOL_SHADOW and A2A_DATA_LEAK fire on js-yaml defineProperty and on a CLI refusal string in bundled .mjs'. The skillaudit source was not found by the searches tried (tldr regex for A2A_DATA_LEAK over the CPV repo in python, yaml and json; jgrep, which answered 'No text files found', a tool failure, not an absence; find in the uv cache to depth 6), so its A2A pattern stays unread.
2026-11-28 main agent: a second CPV false positive waits with #294. The new node entries bin/{trddgrep,prrdgrep,specgrep}.mjs:34 draw MINOR 'Absolute path found: /opt/homebrew/opt/node@22/bin/node' (POSIX_CANDIDATES). CPV session reading of cpv_validation_common.py: a system path becomes INFO only when it starts with one of _SYSTEM_BINARY_PREFIXES (/usr/bin/, /usr/local/bin/, /opt/homebrew/bin/, /bin/, /sbin/, /usr/sbin/), and Homebrew's keg-only /opt/homebrew/opt/<formula>/ is not in that list; the .py copy of the list is cleared by a Python-only inert-literal check. Filed as 295 OPEN 2026-11-28T08:07:46Z Absolute-path MINOR on Homebrew keg-only path /opt/homebrew/opt/<formula>/bin, a fixed system location. Decision: no rewrite of the Node discovery to dodge it (CPV advice too); wait for the CPV release carrying #294 and #295, then re-run CPV strict.

## Evidence

- 2026-12-25: the strict validator (CPV 5.32.1) reported 0 critical, 0 major, 0 minor and 0 nit on the tree of release 0.4.0; issues 294 and 295 of the validator are closed.

## Acceptance

- [x] what this TRDD asks for is there
