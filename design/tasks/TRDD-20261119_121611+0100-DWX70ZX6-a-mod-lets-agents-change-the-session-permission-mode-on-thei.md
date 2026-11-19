---
trdd-id: DWX70ZX6
title: a mod lets agents change the session permission mode on their own
column: todo
status: tasked
created: 2026-11-19T12:16:11+0100
updated: 2026-11-19T19:02:07+0100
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
approval-datetime: 2026-11-19T12:16:11+0100
---

# a mod lets agents change the session permission mode on their own

## USER order (2026-11-19, 12:12 local, verbatim; typed into a worker's transcript view and recovered from it)
write 2 mods then to include into the 3-pillars plugin:
- 1 mod that allows the agents to change the current mode autonomously, including bypass permissions

## Task
Build a mod, shipped by this plugin, that lets an agent switch the session permission mode on its own (default, acceptEdits, plan, auto, dontAsk, bypassPermissions), with no user keystroke. Only the mods-expert-developer agent develops it (USER rule of 2026-11-19).

## Design questions (answer in this card before code)
- Which mods API surface can set the permission mode, and on which surfaces (terminal, Desktop)? If none can, say so and record what can be done instead.
- Security: a self-switch into bypassPermissions removes the permission prompts and the ask rules. The USER ordered the switch. Record which gate, if any, the USER wants (for example a setting that lists the modes an agent may enter), and log every switch.
- Every mod function must be switchable on and off (USER rule list of 18:55).

## Acceptance
- [ ] An agent can switch the session mode through the mod, on the terminal and in the Desktop app, without the user typing it; each mode the API allows is covered, bypassPermissions included.
- [ ] Every switch writes one log line naming the old mode, the new mode and the reason the agent gave.
- [ ] The mod can be switched off, and is then inert.
- [ ] Tested live by the mods-expert-developer agent on both surfaces.

## Approval log

- 2026-11-19T12:16:11+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Notes

- 2026-11-19 (main agent): design question carried from the old PRRD text of S63.2 (now S63.3): the USER's global rule ask_allows_if_blocked says an agent never edits permission settings automatically, while this mod lets an agent switch the session mode on its own, bypassPermissions included, as the USER ordered on 2026-11-19. Whether a mode switch counts as a permission-setting edit is decided in this card's design, before any build.
