---
trdd-id: KVALLACC
title: the kanban helper leaves no trace of why it ended
column: backburner
status: tasked
created: 2026-12-24T20:12:41+0100
updated: 2026-12-24T20:12:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
key-phrases: [kanban-page]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-24T20:12:41+0100
---

# the kanban helper leaves no trace of why it ended

On 2026-12-24 a helper of the installed 0.3.0, started at 19:11:57, was gone by 19:14 at the latest, with its run file, while its page had been open at 19:12:06. Its idle timer is 10 minutes, so that did not end it. Its output goes nowhere, so nothing says whether it was a signal from outside or an error of its own. No Claude Code session of that day holds a record of ending it. Three other starts of the same day ended only by a kill of the main agent or by the idle timer, one of them after 43 minutes with a log attached; a repeat of the same command did not bring it back.

## Acceptance

- [ ] a helper that ends writes when and why into its folder: the idle timer, the name of the signal, or the first lines of the error; readable by the user alone, no path and no token in it
- [ ] the skill says it when it has to start a new helper less than 10 minutes after the last one ended with a page open
- [ ] tests hold each of the three reasons

## Approval log

- 2026-12-24T20:12:41+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
