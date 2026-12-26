---
trdd-id: 951WLVZB
title: the Exit button of the kanban page in Herdr is tried with 0.5.0
column: backburner
status: tasked
created: 2026-12-26T21:57:47+0100
updated: 2026-12-26T22:03:46+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T21:57:47+0100
---

# the Exit button of the kanban page in Herdr is tried with 0.5.0

A correction to TRDD-DNFV62OL, archived too early on 2026-12-26: its second box speaks of the close button. The measurement (everything gone after 2.6 s) ended the view by a script, and the USER did close the page at 21:47 after a click on the Kanban button, by the report of the Herdr session, which did not see whether by Exit or by a key. The state coming is not named by a test title that was read; whether a test holds it is to be checked.

## Acceptance

- [ ] the page was closed with the Exit button of Herdr and nothing of it was left
- [x] a test holds the answer coming, or gets written

## Notes

2026-12-26: the state coming had a test in the helper and for --stop, none for a second call that asks for the page; tests/realtime-kanban-open.test.mjs has one now, 21 of 21 pass.

## Approval log

- 2026-12-26T21:57:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
