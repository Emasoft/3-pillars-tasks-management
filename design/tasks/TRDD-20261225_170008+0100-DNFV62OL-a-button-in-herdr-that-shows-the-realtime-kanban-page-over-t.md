---
trdd-id: DNFV62OL
title: a button in Herdr that shows the realtime kanban page over the whole window
column: backburner
status: tasked
created: 2026-12-25T17:00:08+0100
updated: 2026-12-25T17:00:08+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: manager
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-25T17:00:08+0100
---

# a button in Herdr that shows the realtime kanban page over the whole window

Order of the USER, 2026-12-25, verbatim: "wheen you finished all other tasks, send a message to the HERDR SUPERVISOR claude instance, via sendmessage, and ask it how you can create an herder mod that add a button to display the kanban html page full window (replacing everything, and with a close button, to ensure that when closed it will not keep running in background and consuming cpu)."

What the answer has to settle: how a Herdr mod adds a button, how it shows a web page over the whole window, how its close button ends the page so that nothing goes on running, and what a mod may start and stop. The page has one helper on the whole machine, which ends 10 minutes after the page is closed; the skill opens it with a grant for one caller (`POST /open`).

## Acceptance

- [ ] the HERDR SUPERVISOR session is asked by message, after all other tasks are done, and its answer stands here
- [ ] a button shows the page over the whole window, and its close button ends the page: nothing of it runs or uses the processor afterwards, measured
- [ ] the rule of one helper and one page on the machine holds with it

## Approval log

- 2026-12-25T17:00:08+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
