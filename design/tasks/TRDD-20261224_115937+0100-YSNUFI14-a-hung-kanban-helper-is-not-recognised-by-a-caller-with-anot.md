---
trdd-id: YSNUFI14
title: a hung kanban helper is not recognised by a caller with another home folder
column: testing
status: tasked
created: 2026-12-24T11:59:37+0100
updated: 2026-12-24T15:00:55+0100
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

- [x] a hung helper is recognised by every caller of the account, whatever HOME says, held by a test
- [x] a foreign program that takes the call and never answers still does not stop the page

## Evidence

- 2026-12-24: the run file stands under the home folder of the account, which the system knows, and no longer under HOME. The test stops a helper with SIGSTOP and starts another one with a HOME of its own and a second free port: on the code before it took that port and stayed, now it ends. A foreign program that answers nothing still sends the helper to the next port (test of TRDD-3YR4FPV5). 12 tests of the helper and the 13 of the launcher pass; the whole file of the helper was not run again.

## Approval log

- 2026-12-24T11:59:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T15:00:44+0100 — column → dev. a small fix, built while the release runs.
- 2026-12-24T15:00:55+0100 — column → testing. waits for one full suite run.
