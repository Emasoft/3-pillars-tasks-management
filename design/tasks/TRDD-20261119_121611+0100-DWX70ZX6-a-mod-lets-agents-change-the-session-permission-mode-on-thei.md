---
trdd-id: DWX70ZX6
title: a mod lets agents change the session permission mode on their own
column: todo
status: tasked
created: 2026-11-19T12:16:11+0100
updated: 2026-11-19T19:21:56+0100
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

## Design (2026-11-19)

Main agent, from the docs read in reports/fast-worker/20261119_191020+0100-mod-api-for-DWX70ZX6-8JXC8AJL.md (third-party copy of the mods docs 1.0.1; nothing run yet). No documented mods call sets the mode directly. The one documented route: a classic.PermissionRequest answer {behavior: allow, updatedPermissions: [{type: setMode, mode, destination}]} (types 8958-8997, hooks 2116). It fires only when a permission dialog would appear, so it cannot leave bypassPermissions (no dialogs there) and cannot switch on demand. setMode bypassPermissions is a no-op unless the session launched with bypass available, and it is never persisted (hooks 2121-2123).
Ruling 1, settings: the mod switches only the SESSION mode (destination session) and never writes a settings file, so it does not edit permission settings; this settles the Notes question about the USER rule ask_allows_if_blocked, which is about settings files. Ruling 2, shape: the mod registers one tool for the model (set_mode {mode, reason}), keeps the requested mode in mod state, logs every request and every switch (old mode, new mode, reason) with ui.log and a log file, and offers userConfig fields: enabled (boolean, default true), allowedModes (default all six, as the USER ordered).
Next step, a live probe by the mods-expert-developer agent before any build (verify_assumptions): (a) $.config.list() on the terminal and in Desktop, looking for a row that holds the permission mode; (b) $.command.run of each built-in that can change the mode, if one exists; (c) the PermissionRequest setMode answer, with destination session, from default to acceptEdits, to plan, and to bypassPermissions in a session launched with --allow-dangerously-skip-permissions. If only (c) works, the mod switches at the next permission request and the card records that it cannot switch on demand or out of bypassPermissions; the USER decides whether that is enough.
