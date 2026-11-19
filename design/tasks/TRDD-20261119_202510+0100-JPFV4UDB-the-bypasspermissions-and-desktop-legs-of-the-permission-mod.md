---
trdd-id: JPFV4UDB
title: the bypassPermissions and Desktop legs of the permission-mode mod
column: todo
status: tasked
created: 2026-11-19T20:25:10+0100
updated: 2026-11-19T20:25:41+0100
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
---

# the bypassPermissions and Desktop legs of the permission-mode mod

## USER order (2026-11-19, 12:12 local, verbatim, quoted whole on TRDD-DWX70ZX6)
- 1 mod that allows the agents to change the current mode autonomously, including bypass permissions

## Task
Split on 2026-11-19 from TRDD-DWX70ZX6 (acceptance boxes 1 and 4), after review. Two legs of the permission-mode mod that an agent cannot test alone: (1) switching into and out of bypassPermissions. The probe found that a session launched with --allow-dangerously-skip-permissions stops at startup on the bypass warning dialog, and accepting it writes the user config, which no agent may touch. (2) The Desktop app: no agent drives it in this repo.

## Acceptance
- [ ] With the USER present, in a session the USER started with bypass available, set_mode moves the session into bypassPermissions and back out, each with one log line (old mode, new mode, reason).
- [ ] In the Desktop app, set_mode switches the session mode through the mod, for each mode the API allows there.

## Approval log

- 2026-11-19T20:25:10+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:25:37+0100 — column → approval by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:39+0100 — column → design by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:39+0100 — column → design_ai_review by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
- 2026-11-19T20:25:41+0100 — column → todo by main-agent@3-pillars-tasks-management. split from the USER-ordered TRDD-DWX70ZX6; task and acceptance are specific; waits on its npt DWX70ZX6 and on the USER
