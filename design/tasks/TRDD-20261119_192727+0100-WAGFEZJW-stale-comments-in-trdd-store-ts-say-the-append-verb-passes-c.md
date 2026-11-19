---
trdd-id: WAGFEZJW
title: stale comments in trdd-store.ts say the append verb passes create false to appendToSection
column: todo
status: tasked
created: 2026-11-19T19:27:27+0100
updated: 2026-11-19T19:27:27+0100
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
approval-datetime: 2026-11-19T19:27:27+0100
---

# stale comments in trdd-store.ts say the append verb passes create false to appendToSection

## Issue
Read by the main session 2026-11-19: the comment in appendToSection (src/lib/trdd-store.ts near line 606) says only the CLI append verb opts out by passing create: false, and the doc comment of appendTrddSection (near line 1817) says it defaults to create: false. The code differs: appendTrddSection refuses a missing heading itself (status 400) unless opts.create is set, and then always calls appendToSection with create: true, so appendToSection never receives create: false and its SectionNotFoundError branch is dead for every current caller.
## Task
Make both comments say what the code does, and decide whether the dead create: false branch of appendToSection stays (a library option) or goes.
## Acceptance
- [ ] Both comments match the code; the decision on the dead branch is recorded here.

## Approval log

- 2026-11-19T19:27:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
