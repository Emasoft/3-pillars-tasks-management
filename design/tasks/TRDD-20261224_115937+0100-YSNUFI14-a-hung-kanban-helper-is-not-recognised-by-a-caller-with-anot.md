---
trdd-id: YSNUFI14
title: a hung kanban helper is not recognised by a caller with another home folder
column: backburner
status: tasked
created: 2026-12-24T11:59:37+0100
updated: 2026-12-24T11:59:37+0100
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
approval-datetime: 2026-12-24T11:59:37+0100
---

# a hung kanban helper is not recognised by a caller with another home folder

## Problem

Left open on TRDD-3YR4FPV5 and shipped so in 0.3.0. A helper that does not answer is known by the run file, which is under the home folder. A caller of the same account whose HOME is another one does not find it, takes the holder of the port for a foreign program after 15 s and starts a second helper on the next port. The order of the USER is one helper on the whole system.

## Acceptance

- [ ] a hung helper is recognised by every caller of the account, whatever HOME says, held by a test
- [ ] a foreign program that takes the call and never answers still does not stop the page

## Approval log

- 2026-12-24T11:59:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
