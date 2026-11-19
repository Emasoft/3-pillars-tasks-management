---
trdd-id: PWDVM0ON
title: the plugin ui.render hook ran past its 30s budget and the hooks worker crashed in a live probe
column: dev
status: tasked
created: 2026-11-19T14:36:56+0100
updated: 2026-11-19T14:53:15+0100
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
approval-datetime: 2026-11-19T14:36:56+0100
parent-trdd: N1WOZXB3
derived: true
derived-kind: npt
---

# the plugin ui.render hook ran past its 30s budget and the hooks worker crashed in a live probe

## Issue
Found on 2026-11-19 in the live probe of TRDD-SODNXZNY (probe session probe-runner-9xknolxj, Claude Code 2.1.328, only this plugin loaded with --plugin-dir, 14:30 to 14:32; host load average about 72 on 14 cores at the time, by the janitor heartbeat). After the steps that switched requirements-drafts.debug-log off, ran /mods-switches and asked for DONE, the session printed two system lines from this plugin: "ui.render hook skipped: ran past its 30s budget" and "3-pillars-tasks-management was unloaded: it crashed the hooks worker". /mods-switches showed nothing in the pane. Once unloaded, the plugin is gone for the rest of the session (inferred from the unload line; the probe ended right after it), so every switch, the save button and the debug log stop.

## Task
Find which ui.render hook of this plugin ran past the budget and why, reproduce it, and fix it so that a render ends well inside the budget even on a loaded host and never takes the hooks worker down. Only the mods-expert-developer agent changes mod code (PRRD G53.1).

## Acceptance
- [ ] The card names the hook and the cause, with the measurement that shows it.
- [ ] A probe that runs /mods-switches and the switch steps of the 14:30 probe ends with no ui.render overrun and no unload line.
- [ ] A test covers the cause where a mod test can reach it, or the card says why none can.

## Approval log

- 2026-11-19T14:36:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T14:53:15+0100 — column → dev by main-agent@3-pillars-tasks-management. the mods-expert-developer agent is diagnosing and fixing it now
