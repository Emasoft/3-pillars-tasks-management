---
trdd-id: GKQV3AF2
title: the design guard refuses commands that write only outside a design folder
column: backburner
status: tasked
created: 2026-12-26T06:08:37+0100
updated: 2026-12-26T06:08:37+0100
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
approval-datetime: 2026-12-26T06:08:37+0100
---

# the design guard refuses commands that write only outside a design folder

Reported on 2026-12-26 by the workers of the small fixes, seen by the main agent. The guard that stops a subagent from writing in a design folder refused two commands that wrote skill scripts and test files in a copy under /tmp; their text held the word design with a slash. With each path written out the same work passed. The exact commands are in the record of the worker, not here.

## Acceptance

- [ ] the refused shape is found and stands here
- [ ] a command that writes no file under design/ passes, held by a test, and no write into a design folder that is refused today passes

## Approval log

- 2026-12-26T06:08:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
