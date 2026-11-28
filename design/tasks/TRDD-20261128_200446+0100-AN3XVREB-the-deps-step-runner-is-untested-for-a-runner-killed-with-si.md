---
trdd-id: AN3XVREB
title: The deps step runner is untested for a runner killed with SIGKILL and for a step that ignores SIGTERM
column: backburner
status: tasked
created: 2026-11-28T20:04:46+0100
updated: 2026-11-28T20:04:46+0100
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
approval-datetime: 2026-11-28T20:04:46+0100
---

# The deps step runner is untested for a runner killed with SIGKILL and for a step that ignores SIGTERM

Found 2026-11-28 in change E of TRDD-P0F9IGRW (TRDD-F4POR8CA). The step runner DEPS_STEP_RUN (hooks/plugin-setup/logic.ts) names its own pid in the deps lock owner record and relays SIGTERM, SIGINT and SIGHUP to its step. Measured: SIGKILL to claude leaves the runner and step running to the end and the next session breaks the lock after (run N3); SIGTERM, /exit and a closed tmux end the step (K2 to K4, N4); a step timeout of $.process.run ends the runner, and SIGTERM reached a two-level grandchild through npm (T1, T2). Not covered: (a) the runner itself killed with SIGKILL while its step runs on, so the record names a dead step pid and a dead session and the lock is broken at once under a live installer; (b) a step that ignores SIGTERM; (c) deeper levels such as node-gyp and make. The 10-minute age rule still breaks such a lock. Decide whether (a) needs the step's own pid in the record or a process-group kill, with a measured run for each. Mod code: only the mods-expert-developer agent changes it (PRRD G53.1).

## Approval log

- 2026-11-28T20:04:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
