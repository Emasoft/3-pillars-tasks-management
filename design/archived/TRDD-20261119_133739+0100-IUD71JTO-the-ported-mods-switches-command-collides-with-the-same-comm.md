---
trdd-id: IUD71JTO
title: the ported mods-switches command collides with the same command of the mods-expert-developer plugin
column: complete
status: archived
created: 2026-11-19T13:37:39+0100
updated: 2026-11-28T06:50:57+0100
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
approval-datetime: 2026-11-19T13:37:39+0100
parent-trdd: N1WOZXB3
derived: true
derived-kind: npt
---

# the ported mods-switches command collides with the same command of the mods-expert-developer plugin

## Issue
Live probe of 2026-11-19, run from the main session with the probe tool of mods-expert-developer-plugin, with this plugin and the cache copy of mods-expert-developer-plugin 1.0.1 both loaded. At session start the transcript shows: `mods-expert-developer-p…: mods-switches: start failed: HooksError: mods-expert-developer-plugin: $.command.register: "/mods-switches" refused: the plugin 3-pillars-tasks-management registered it already`. Both plugins register `/mods-switches`, and the plugin that registers second loses its switches command; here that was the mods-expert-developer plugin. That plugin is installed at user scope on the authoring machine, so installing this plugin beside it breaks its switches. The same probe saved the requirement message once (one first-save notice, one row button); it ended before its third and fourth steps ran, so the draft file count and the old drafts command were not checked there.

## Task
Rename every command, pane and tool name this plugin registers that the mods-expert-developer plugin also registers, so both plugins load side by side. The port came from that plugin (TRDD-SODNXZNY), so check every name, not only this one. Only the mods-expert-developer agent changes the mod (USER rule of 2026-11-19).

## Acceptance
- [x] A list of every command, pane and tool name that each plugin registers (this plugin, and mods-expert-developer-plugin 1.0.1), with no name in both.
- [x] With both plugins loaded in one probe session, no "registered it already" error appears, and the switches command of each plugin opens its own pane.
- [x] The switches tests pass, each test file run alone.

## Approval log

- 2026-11-19T13:37:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:20:57+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. collision measured live (Issue); plan = the Task; dispatched to mods-expert-developer agent, haiku high
- 2026-11-19T20:20:57+0100 — column → plan by main-agent@3-pillars-tasks-management. collision measured live (Issue); plan = the Task; dispatched to mods-expert-developer agent, haiku high
- 2026-11-19T20:20:58+0100 — column → dispatch by main-agent@3-pillars-tasks-management. collision measured live (Issue); plan = the Task; dispatched to mods-expert-developer agent, haiku high
- 2026-11-19T20:20:58+0100 — column → dev by main-agent@3-pillars-tasks-management. collision measured live (Issue); plan = the Task; dispatched to mods-expert-developer agent, haiku high
- 2026-11-28T06:50:57+0100 — column → testing. box 2 met by the 2026-11-28 live session; the main agent read the debug-log lines itself; USER order 2026-11-28: complete the open cards.
- 2026-11-28T06:50:57+0100 — column → ai_review. box 2 met by the 2026-11-28 live session; the main agent read the debug-log lines itself; USER order 2026-11-28: complete the open cards.
- 2026-11-28T06:50:57+0100 — column → human_review. box 2 met by the 2026-11-28 live session; the main agent read the debug-log lines itself; USER order 2026-11-28: complete the open cards.
- 2026-11-28T06:50:57+0100 — COMPLETE by main-agent@3-pillars-tasks-management. box 2 met by the 2026-11-28 live session; the main agent read the debug-log lines itself; USER order 2026-11-28: complete the open cards.

## Plan (2026-11-19)

Main agent ~20:30, the plan the ~20:20 move to plan should have recorded first: 1. list every command, pane and tool name that this plugin's hooks and mods-expert-developer-plugin 1.0.1 register; 2. rename each overlapping name of THIS plugin to one prefix this plugin owns, and update the code, tests, skills, commands and README that name it; 3. hooks/hooks.json and hooks/permission-mode/ are not touched; 4. run the switches tests and each changed test file alone, then the hooks typecheck; 5. live probe with both plugins loaded, held by the main agent until the SODNXZNY probe reports (host load 75 on 14 cores at 20:23).

## Results (2026-11-19)

mods-expert-developer agent (haiku high), report reports/mods-expert-developer-agent/20261119_202840+0100-IUD71JTO-rename.md, diff read whole by the main agent: overlap was the command mods-switches, the pane mods-switches and the tool switches; all three renamed to pillars-switches (hooks/switches/logic.ts constants, register.ts literals and matchers, the requirements-drafts toast texts, four test files). Module log labels 'mods-switches:' kept (no API registers them). Name lists of both plugins and the empty overlap: in the report (the other plugin's list came from a grep, so its non-overlapping rows may be imprecise). Tests, each file alone in a staged copy: switches 33/33, requirements-drafts 50/50, debug-log 21/21, handoffs 46/46; mutation of the command matcher and of the tool matcher each turns switches.test.ts red; typecheck:hooks exit 0; claude plugin validate passed. Box 2 (live probe with both plugins loaded) NOT run: held by the main agent at host load 75-104. Not swept: design cards (SODNXZNY D1 still names the old tool; a historical record). Open, not changed: both panes are titled 'Mods switches'.
Main agent ~20:50: the tool rename is confirmed and noted on SODNXZNY under D1. Box 2 stays open until the live probe with both plugins loaded runs (held for host load). Open point, not part of this card: both plugins title their pane 'Mods switches'.
2026-11-27 main agent: box 2 still unverified. Two live probes with both plugins loaded (this repo at 9860492, mods-expert-developer-plugin 1.0.1 cache, Claude Code 2.1.332): probe-runner-l5tv9iz3 (steps /pillars-switches, /mods-switches, DONE; load about 22) ran 334 s and wrote no transcript, its pane showed an empty bordered box (the probe tool cuts bordered-pane contents) and no 'registered it already' line on screen, which proves nothing; the retry (a model turn first) was aborted by the probe tool at 600 s ($.process.run python3 still running), load 4 to 22. Next: one probe once the probe tool's hang is understood, or a manual check in a real session.
2026-11-28 main agent: box 2 met in one live tmux session (Claude Code with this repo by --plugin-dir and mods-expert-developer-plugin from the user-scope install; report reports_dev/sonnet-worker/20261128_064932+0100-iud71-box2.md). Read by the main agent in the session debug log (3997 lines): 0 matches for "registered it already|already registered|start failed|HooksError"; line 2989 "ui.open 3-pillars-tasks-management pillars-switches (asked, 220 columns): placed" and line 3335 "ui.open mods-expert-developer-plugin mods-switches (asked, 220 columns): placed". One run only; a load-order race was not exercised.
