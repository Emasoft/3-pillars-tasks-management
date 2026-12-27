---
trdd-id: 1PQMSP36
title: The janitor heartbeat prints a branch-protection failure line in a repository that has no remote
column: cancelled
status: archived
created: 2026-11-18T13:01:32+0100
updated: 2026-12-27T17:04:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:01:32+0100
---

# The janitor heartbeat prints a branch-protection failure line in a repository that has no remote

## Issue

Seen by the main session on 2026-11-18 in the output of a janitor heartbeat in this repository: `⟦branch_protection_lib⟧ detect_default_branch rc=1 stderr=gh: Not Found (HTTP 404): gh`. This repository has 0 remotes and nothing is pushed, so a detector that asks GitHub for the default branch has nothing to ask about, and the line can come back at every full fire. The detector belongs to the janitor plugin, another project; the recorded standing order covers one thing only, that the janitor is not messaged about the removal of fixtures; that the same holds for this line is a reading of the main session and not a USER ruling.

Not established: whether the line comes at every full fire or only at some, and what the detector asks for in a repository with no remote (the 404 names `gh`, not a repository).

## Task

1. Record two more fires with and without the line, with the time, to say how often it comes.
2. Put the observation before the USER, who decides whether it goes to the owner of the janitor plugin.

## Acceptance

- [ ] How often the line comes is stated from recorded fires.
- [ ] The USER has the observation and the route question.

## Approval log

- 2026-11-18T13:01:32+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T17:04:41+0100 — CANCELLED by main-agent@3-pillars-tasks-management. The premise is gone: on 2026-11-18 this repository had no remote, today origin is its GitHub repository. The detector belongs to the janitor plugin.
