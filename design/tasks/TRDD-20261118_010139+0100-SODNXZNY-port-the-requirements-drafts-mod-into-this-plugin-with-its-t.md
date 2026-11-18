---
trdd-id: SODNXZNY
title: Port the requirements-drafts mod into this plugin with its tests
column: design
status: tasked
created: 2026-11-18T01:01:39+0100
updated: 2026-11-18T01:06:55+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T01:01:39+0100
parent-trdd: N1WOZXB3
derived: true
derived-kind: npt
---

# Port the requirements-drafts mod into this plugin with its tests

## ⏵ STATE — READ THIS FIRST ON RESUME (authoritative; supersedes the body) — 2026-11-18

Derived card of TRDD-N1WOZXB3 (step 1 of its plan). It has no derived cards of its own: further work found here becomes a sibling card under TRDD-N1WOZXB3.

Nothing is built yet. NEXT ACTION: a read-only design dispatch to the mods-expert-developer agent answers the design questions below. Its answers are written into this card, then the port itself is dispatched.

## Task

Port the requirements-drafts mod from the mods-expert-developer plugin into this plugin, with its tests, behaviour unchanged. In this step the mod still saves to `~/.claude/requirements-drafts/`; step 2 (a sibling card) changes the destination.

## Port source

Three versions of the mod exist in the mods-expert-developer repository, read on 2026-11-18:

- Release 0.6.2 (tag `v0.6.2`, commit 6b5ab73, 2026-11-03): the copy installed on the authoring machine, and the oldest of the three.
- Branch `requirements/integrated-mod-controls` (commit ad3ee69), the checked-out branch. Its newest commit on the mod files is 6460dc4 (2026-11-03). The line counts in the parent card (logic.ts 1143, register.ts 395) are of this version.
- Local branch `main` (commit 238df8e, 2026-11-12, not pushed; its merge commits call it the 0.7.0 release line): the newest. By its commit subjects, only this version has the registry of function switches (150a6f6), the masked debug log (9d4ca09), the secret-shield style labels (f2722c5) and the masking fixes (1067e38). Between the branch and main the mod files differ by 170 added and 456 removed lines over four files.

Proposed source, to be confirmed by the design dispatch: `main` at 238df8e, because the USER's rules for mods require the switches and the redacted debug log, and by the commit subjects only that version has them. Open point: commit 6460dc4 ("repair activation startup regressions") is on the branch and is not an ancestor of main; whether main holds the same fix was not checked.

Files of the mod: `hooks/requirements-drafts/logic.ts`, `register.ts` and `footprint-plan.txt`; `hooks/tests/requirements-drafts.test.ts`; `skills/mods-requirements-drafts-list/` (SKILL.md, agents/openai.yaml, scripts/drafts.py); `skills/mods-requirements-drafts-search/` (SKILL.md, agents/openai.yaml); `tests/test_requirements_drafts.py`. At commit ad3ee69 these other files name the mod: `hooks/index.ts`, `hooks/self-command/pane.ts`, `hooks/tests/logic.test.ts`, the skills menu and its catalog, and three Python tests. At that commit the two modules import only types from `claude-code`; the imports at 238df8e were not read.

## Design questions (answered before any file is written)

1. Which version is the source, and whether main holds the fix of 6460dc4.
2. How a plugin hosts and builds a hooks module, and the exact files this plugin must add. Today `hooks/` holds only `hooks.json`, with two SessionStart command hooks.
3. Which shared code the mod uses at the source commit (switch registry, debug log, masking, the pane of the self command, `hooks/index.ts`) and how each piece comes along. The plugin stays self-contained (TRDD-QOTJU5XU): nothing is imported from the mods-expert plugin.
4. `drafts.py` is Python: kept as it is, or ported.
5. How the tests of the port run in this repository as single files, writing to a temporary drafts folder.

## Constraints

- No file of the mods-expert-developer repository is edited, staged or committed. Removing the mod there is a sibling card and waits for the USER.
- No MCP server. Native mod libraries are preferred to skills and external scripts.
- Every function of the mod keeps its on/off switch, and the debug log stays redacted of secrets.
- A test never writes to `~/.claude/requirements-drafts/` and never triggers a live save. The ported mod is not enabled while the mod of the installed mods-expert plugin is on, or a message is saved twice.
- Tests are run as single files. The full suite of this repository had 32 failing tests on 2026-11-11 (TRDD-QOTJU5XU, not measured again).

## Acceptance

- [ ] The design questions are answered in this card.
- [ ] Each ported file is byte-identical to its source at the pinned commit, or each difference is listed in this card with its reason.
- [ ] The ported test files pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.
- [ ] No import from the mods-expert plugin and no MCP server.
- [ ] Each switch and the debug log work in the ported copy.

## Approval log

- 2026-11-18T01:01:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
