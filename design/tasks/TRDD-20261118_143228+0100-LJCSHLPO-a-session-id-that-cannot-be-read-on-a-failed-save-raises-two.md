---
trdd-id: LJCSHLPO
title: A session id that cannot be read on a failed save raises two debug lines for one dispatch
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

# A session id that cannot be read on a failed save raises two debug lines for one dispatch

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 12), and read by the main session in `hooks/handoffs/register.ts`: since TRDD-TH0E6PR9 the branch of a failed save reads `$.session.id()` before it passes the compaction on. When the save failed BECAUSE the session id cannot be read, that second read throws too; the hook then goes through its catch handler (which has its own budget), and one dispatch raises two debug lines: the failed save and the failed hook. The compaction is passed on once and nothing is refused (tested in `hooks/tests/handoffs.test.ts`, "a session id that cannot be read does not stop a compaction that is not a person's own").

## Task

Decide whether one line is wanted for that dispatch. If so, keep the session id read by the save (when it got that far) and skip the clearing when there is none, so the second read and the trip through the catch handler go away.

## Acceptance

- [ ] The decision is recorded here, and the wiring and its test follow it.

## Approval log

- 2026-11-18T14:32:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
