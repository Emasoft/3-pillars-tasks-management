---
trdd-id: LMWUIMEM
title: a read-only kanban viewer shows the board of the current project
column: design
status: tasked
created: 2026-11-19T22:37:01+0100
updated: 2026-11-19T22:37:01+0100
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
approval-datetime: 2026-11-19T22:37:01+0100
---

# a read-only kanban viewer shows the board of the current project

## Issue
The USER asked for a viewer on 2026-11-10 (verbatim on TRDD-QOTJU5XU): "this plugin must work as a self-contained, self-sufficient task management system. a drop in task manager to install in any claude (localky or user scope) that will automatically handle the task management for the user. from the requirements to the trdds. and a nice kanban viewer (not editor for now)". TRDD-QOTJU5XU box 6 asks for it as a separate card. No card held it until now (title search of every card for viewer, 2026-11-19).
## Task
Design, then build, a read-only kanban viewer for the current project's board as a mod of this plugin. Only the mods-expert-developer agent builds mod code (PRRD rule of this project). Data source: `bin/trddgrep --porcelain` today (path, id, column, zone, title per row); the kanbangrep snapshot of TRDD-0L8OPJFX can replace it once it ships. Read-only: no write verb is reachable from the viewer. The design step decides the surface (a mod pane beside the chat is the default candidate) and the refresh rule.
## Acceptance
- [ ] A design section on this card names the surface, the data source call, the refresh rule and the switch, and the main agent approves it.
- [ ] The viewer shows every board column of the current project with the id and title of each card, and no control in it writes a card.
- [ ] A trddgrep move shows in the viewer without a session restart, within the time the design names.
- [ ] The viewer has an on/off switch like every mod function of this plugin.
- [ ] The mod's tests pass alone, and one live check in a probe session is recorded here.

## Approval log

- 2026-11-19T22:37:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
