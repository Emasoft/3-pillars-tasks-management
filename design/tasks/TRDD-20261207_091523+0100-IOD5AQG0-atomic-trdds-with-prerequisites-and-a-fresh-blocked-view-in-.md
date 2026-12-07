---
trdd-id: IOD5AQG0
title: Atomic TRDDs with prerequisites and a fresh blocked view in trddgrep and the index
column: backburner
status: tasked
created: 2026-12-07T09:15:23+0100
updated: 2026-12-07T09:15:23+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T09:15:23+0100
---

# Atomic TRDDs with prerequisites and a fresh blocked view in trddgrep and the index

USER, 2026-12-07, verbatim: "another rule: always break down a task into smaller tasks and create TRDDs for each subtasks, instead of one monolitic and big TRDD file. TRDD must be focused and single task, when possible. this will enforce a strong and constant verification of each TRDD dependency from the others TRDD, but that is integrated in the TRDD design from the beginning. every TRDD always reports the TRDD that are needed to be completed before it can be put in development. And the blocked column of the kanban exist to keep track of all the TRDD waiting for other TRDD to complete, so that those blockers will be given priority. Audit the current system and make sure the trddgrep and the kanban tools report those informations updated and fresh every time via the indexer."

## Approval log

- 2026-12-07T09:15:23+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
