---
trdd-id: JPFV4UDB
title: the bypassPermissions and Desktop legs of the permission-mode mod
column: blocked
status: tasked
created: 2026-11-19T20:25:10+0100
updated: 2026-12-23T07:13:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T20:25:10+0100
npt: [DWX70ZX6]
depends-on: [TRDD-DWX70ZX6]
blocked-by: [TRDD-DWX70ZX6]
pre-block-column: todo
---

# the bypassPermissions and Desktop legs of the permission-mode mod

## USER order (2026-11-19, 12:12 local, verbatim, quoted whole on TRDD-DWX70ZX6)
- 1 mod that allows the agents to change the current mode autonomously, including bypass permissions

## Task
Split on 2026-11-19 from TRDD-DWX70ZX6 (acceptance boxes 1 and 4), after review. Two legs of the permission-mode mod that an agent cannot test alone: (1) switching into and out of bypassPermissions. The probe found that a session launched with --allow-dangerously-skip-permissions stops at startup on the bypass warning dialog, and accepting it writes the user config, which no agent may touch. (2) The Desktop app: no agent has probed it so far.

## Acceptance
- [ ] With the USER present, in a session the USER started with bypass available, set_mode moves the session into bypassPermissions and back out, each with one log line (old mode, new mode, reason).
- [ ] In the Desktop app, set_mode switches the session mode through the mod, for each mode the API allows there.

## Approval log

- 2026-11-19T20:25:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:25:37+0100 — column → approval by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:39+0100 — column → design by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:39+0100 — column → design_ai_review by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:41+0100 — column → todo by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-12-23T07:13:24+0100 — column → blocked. Set by fix from depends-on.

## Design review (2026-11-19)

Main agent ~20:35, the review the ~20:25 walk to todo stood for. Security, recorded for the USER: set_mode can be reached by any text that steers the model, a prompt injection in a tool result included. The nonce marker proves only that the request came through the model, not that the USER wanted it. With bypassPermissions in allowedModes, such text could move a session that was launched with bypass available into bypassPermissions with no human step. Interim default, set by the main agent, which owns security under the USER's column table, after reading the plan and the probe results (no separate review was run): allowedModes defaults to default, acceptEdits, plan, auto and dontAsk; bypassPermissions works only after the USER adds it to the plugin config. QUESTION for the USER: keep that default, put bypassPermissions in the default as the order's wording suggests, or require a USER confirmation on every switch into bypassPermissions.
Main agent ~20:40, risk widened after review: the same injection path reaches every mode that widens what runs without a dialog, not only bypassPermissions. acceptEdits accepts file edits with no dialog, and auto lets the classifier approve calls; both are in the interim default. dontAsk and plan narrow what runs, and default restores the prompts. QUESTION for the USER, widened: which modes may an agent enter through set_mode on its own: (a) all modes, bypassPermissions included, as the order says; (b) the interim default (all except bypassPermissions); (c) only modes that narrow what runs (plan, dontAsk, default), with acceptEdits, auto and bypassPermissions needing a USER confirmation each time.
