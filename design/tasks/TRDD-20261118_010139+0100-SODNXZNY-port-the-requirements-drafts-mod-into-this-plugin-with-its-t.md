---
trdd-id: SODNXZNY
title: Port the requirements-drafts mod into this plugin with its tests
column: design
status: tasked
created: 2026-11-18T01:01:39+0100
updated: 2026-11-18T01:26:37+0100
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

Nothing is built yet. The design questions are answered in the section "Design answers" at the end of this card (2026-11-18); where it differs from the sections above, it wins. NEXT ACTION: dispatch the port to the mods-expert-developer agent.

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

- [x] The design questions are answered in this card.
- [ ] Each ported file is byte-identical to its source at the pinned commit, or each difference is listed in this card with its reason.
- [ ] The ported test files pass, run as single files.
- [ ] Type-check and lint of this repository report no new finding.
- [ ] No import from the mods-expert plugin and no MCP server.
- [ ] Each switch and the debug log work in the ported copy.

## Approval log

- 2026-11-18T01:01:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Design answers (2026-11-18)

Source of these answers: the report of the read-only design dispatch to the mods-expert-developer agent, 2026-11-18 (kept on the authoring machine, not in the repository). The dispatch ran nothing: no test, no build, no validation. Each answer is marked VERIFIED (the agent read the lines) or INFERRED.
* Q1, port source, VERIFIED: the local `main` of the mods-expert-developer repository at 238df8e5c6bee2d920d29bc9581f828bd53b2425. It holds the mod-file part of 6460dc4 in an equivalent form (a `tool.register` stub in the test). Only the mod files of main import the switch registry, the masked debug log and the masking fixes. The checkout of that repository is the branch, so a file copy takes the wrong version: each file is read with `git show 238df8e:<path>` and checked with `git hash-object` against its blob id below.
* Files copied byte-identical, with their blob id at 238df8e: hooks/requirements-drafts/logic.ts 6b5d30f5dc40d39163a6d5a56ed8c6b04b552b0e (1348 lines); hooks/requirements-drafts/register.ts 5b937f8a84df130fe303fae1f40084b29c0c2429 (443 lines); hooks/requirements-drafts/footprint-plan.txt 3c9ed12f1bb1521da8e4f1239dd073b73e40033b; hooks/tests/logic.test.ts f603301516900898f61656daa23b7b2770d3b45a (1138 lines, 45 tests; the unit suite of logic.ts, missing from the file list above); hooks/tests/engine-answers.ts 235ffe7cf6f318ae702b2c7dd2f1d2188cb6002a; hooks/debug-log/logic.ts 37edf94c8a2b52e924b93b03de48628b3adde54c; hooks/debug-log/register.ts 8c288023847db42517b445c80ce9e1073c86ad3f; hooks/tests/debug-log.test.ts 3046769f936794f212b3a397a67b3cbca6b14f0a; skills/mods-requirements-drafts-list/SKILL.md 19705cac2880e6964f0640814a16f7cf8554adef; skills/mods-requirements-drafts-list/agents/openai.yaml fcf9655e665fb7c0844ea32dcdc360fc180237ec; skills/mods-requirements-drafts-list/scripts/drafts.py 606f3b42cd540e5f741bfcd7a929943f89d5f5e4 (mode 100755); skills/mods-requirements-drafts-search/SKILL.md 9a6caf4067f94fd1337793ac503def736c590d70; skills/mods-requirements-drafts-search/agents/openai.yaml fcf9655e665fb7c0844ea32dcdc360fc180237ec; tests/test_requirements_drafts.py a47a61f45b5d10ed1194c4cdeee807b8611a8a0a.
* Files copied with listed edits (each edit replaces the plugin name of the source plugin, or an import of a mod that is not ported), with their source blob id: hooks/tests/requirements-drafts.test.ts 80d7326ee4c2aae4a357313e5a9ddba0cf9fafd4 (line 9, the PLUGIN constant); hooks/switches/logic.ts 223279902d34cc1b58e876fad22ba8d805cadc30 (lines 19 and 262); hooks/switches/register.ts 729b50210d6f7ec3e7b5ba455e3b02d402a4f952 (line 272, the tool matcher); hooks/tests/switch-world.ts b56ed10aae4a9da210ed7f26f227ed3f18141230 (line 10); hooks/tests/switches.test.ts 666171640df248f061f9af5e6fce610d3dfba925 (lines 32 to 33 and 324).
* New files written for this plugin: hooks/index.ts (the `register` export, with one session.start hook that starts the debug log, the switches and the mod in that order, each in its own try, and one prompt.submit hook that observes the sent message); hooks/mod-manager/logic.ts with only `printable`, `oneLine` and `fitLabel` (from blob 69d33db593b8eec5c45890c5203d87635e5af240); hooks/mod-manager/files.ts with only `homeFrom`, `homeFolder`, `configFrom` and `configFolder` (from blob ac258b4a8f956bda37d793736d83179839851175); hooks/switch-followers.ts with an empty `followSwitch`; hooks/tests/masters.ts with an empty MASTERS. The folder name hooks/mod-manager is kept so that every importer stays byte-identical; a rename is a separate change.
* Q2, hosting, read in the mods documentation and seen live in the installed mods-expert plugin 0.6.2 (its hooks/hooks.json holds `"modules": ["./index.ts"]` and its registered tools are present in this session; the five documentation chapters show `./register.js`), NOT exercised in this plugin: no build step and no manifest entry. `hooks/hooks.json` gets `"modules": ["./index.ts"]` beside the existing `hooks` object, and the two SessionStart command hooks stay. A hooks module is an ES module with static relative imports inside the plugin; its only bare import is `claude-code`; it uses no Node API, so the mod cannot import the `src/` code of this plugin. The folder `.claude-plugin/types/` is written by Claude Code when the mod is loaded once in an interactive session, and is gitignored. INFERRED: `npm run typecheck` does not see `hooks/`; a `hooks/tsconfig.json` that extends the generated one checks it.
* Q3, shared code, VERIFIED by the import lines: the import closure is the debug-log and switches modules plus 7 small functions of mod-manager. Nothing is imported from the mods-expert plugin. INFERRED: switch states do not carry over, because the store is per plugin; here the three functions start on and the debug log off.
* Q4, drafts.py, VERIFIED: kept byte-identical in this step, with both skills and its Python test (209 lines, standard library only, no network). Whether it becomes a native command is decided in step 2, which removes the machine-wide folder its project filter exists for.
* Q5, tests: the runner of the mod tests is `claude plugin test <dir>`. It has no file filter, so one test file is run from a staged temporary folder that holds the hooks, that one test and a hooks.json of its own with no command hook, under a fresh HOME and CLAUDE_CONFIG_DIR. A mod test has no file system, network or process (VERIFIED in the type definitions), so it cannot write a draft. The Python test runs with pytest and sets REQUIREMENTS_DRAFTS_DIR to a temporary folder in every test (VERIFIED). Neither command was run by the design dispatch.
* DECISION D1, taken by this session and open to a USER veto: the switches module registers a tool with `$.tool.register`. A session lists such a tool under MCP servers, named `mcp__<plugin>__switches`, although no server process and no manifest entry exist. The tool is KEPT. Reason: the USER's rule names a "claude mod native tool" among the things an MCP is converted to, and another rule of the USER asks that the agent can switch each function on and off, which this tool does. The other choice removes the tool and its tests; the person keeps the pane and the command, and the agent loses the switching.
* DECISION D2, default: the two skill folders keep their `mods-` names in this step, so they stay byte-identical. A rename is a later change.
* DECISION D3: the mod of the installed mods-expert plugin and the port register the same commands (requirements-drafts, requirements-drafts-save, requirements-drafts-pick) and both answer `command.run` without calling next, so one shadows the other, and both would record a prompt (INFERRED, not run). Until step 6 the port is loaded only in a session where the mods-expert plugin is disabled. No live save is made in this step.
* Answered for step 4, VERIFIED in the type definitions of Claude Code 2.1.316 and not run: a mod can run an external CLI with `$.process.run(argv, init)` (no shell; the CLI surface only, not Desktop; 30 seconds by default and 10 minutes at most) and can start a background Haiku subagent with `$.agent.spawn({ prompt, model: 'haiku' })`. One prompt with no tools is `$.model.complete`.
* Risks named by the design dispatch: the redaction fixtures of logic.test.ts hold fake secrets and may trip the pre-commit bug scanner; switches.test.ts and debug-log.test.ts were not read in full, so more of their assertions may name mods that are not ported; the documentation says that passing `$` to a function imported from another file fails validation while the source does it everywhere, so the port does not rewrite it and `claude plugin validate` settles it; the type definitions read are of 2.1.316 and 2.1.327 is installed.
* CORRECTION of the section "Port source": from the branch to main the mod files differ by 456 added and 170 removed lines; the numbers given there are of the opposite direction.
* REVISED 2026-11-18, after the review of the design report. (a) D1: the default of the design agent is to DROP the tool (the strict reading of the rule against MCP servers); this session keeps the tool for the reason given above, open to a USER veto. That a tool registered with `$.tool.register` counts as an MCP server is the reading of the agent, not stated in the type definitions. (b) Order of the port: every file lands first; the `modules` line of hooks/hooks.json is added last, in a commit of its own, because that line is what switches the mod on (D3). The staged tests write a hooks.json of their own and do not need it. (c) First check of the port, before anything else: `claude plugin validate` on a staged copy of this plugin that has the `modules` line; the hosting answer was never exercised. (d) The type-check line of the acceptance list cannot be closed by the port dispatch: the types folder is written only when the mod is loaded once in an interactive session in which the mods-expert plugin is disabled. (e) Read by this session with `git ls-tree` at 238df8e: the blob ids of hooks/requirements-drafts (3 files), hooks/debug-log (2 files), hooks/switches/logic.ts and register.ts, hooks/tests/logic.test.ts and hooks/tests/requirements-drafts.test.ts match the ids above; the import lines 32 to 35 of register.ts name only debug-log and switches. Every other statement of this section is by the report of the design agent.
