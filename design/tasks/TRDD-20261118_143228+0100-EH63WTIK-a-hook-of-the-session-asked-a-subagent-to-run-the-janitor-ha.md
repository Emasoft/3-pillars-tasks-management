---
trdd-id: EH63WTIK
title: A hook of the session asked a subagent to run the janitor handoff skill before an automatic compaction
column: backburner
status: tasked
created: 2026-11-18T14:32:28+0100
updated: 2026-11-18T14:32:28+0100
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
approval-datetime: 2026-11-18T14:32:28+0100
---

# A hook of the session asked a subagent to run the janitor handoff skill before an automatic compaction

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 11), told by the builder and not seen by the main session: while the builder (a subagent of this session) worked, a PreToolUse hook of the session asked it to run `/janitor-write-handoff` before an automatic compaction. The builder did not run it (its brief forbade a live handoff save) and kept a state file of its own under `reports_dev/mods-expert-developer-agent/0AL0B4Z0-inc3/PROGRESS-STATE.md`. A session-level handoff skill offered to a subagent writes the session's handoff from inside a worker, with the worker's view of the work.

The hook belongs to another project (the ai-maestro-janitor plugin, by the name of the skill). Nothing was changed there and nothing was sent from here. Not established: which hook raised the request, and whether it is meant to reach subagents.

## Task

Put the observation before the USER, who decides whether it goes to the owner of that plugin. For the handoffs mod of this plugin the matching rule already holds: a subagent that compacts its own transcript gets no handoff.

## Acceptance

- [ ] The USER has the observation and the decision (route to the owner or not).

## Approval log

- 2026-11-18T14:32:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
