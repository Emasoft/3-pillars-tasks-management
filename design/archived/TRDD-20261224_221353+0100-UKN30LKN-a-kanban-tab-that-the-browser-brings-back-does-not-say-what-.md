---
trdd-id: UKN30LKN
title: a kanban tab that the browser brings back does not say what happened
column: complete
status: archived
created: 2026-12-24T22:13:53+0100
updated: 2026-12-25T12:47:37+0100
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
approval-datetime: 2026-12-24T22:13:53+0100
---

# a kanban tab that the browser brings back does not say what happened

## Problem

On 2026-12-24 Safari was quit five seconds after the page had opened and started again half a minute later. After that a tab said only "No access to this page: run /show-realtime-kanban to open it", beside the page that a second call had opened: very likely the old tab, brought back without its session cookie.
What the system log shows: Safari was told to end at 19:00:30, restored its window at 19:00:59, and new connections to the port of the page came from 19:01:02 on. It does not show which tab made them. That the refused tab was the restored one is therefore very likely and not proven; the line on TRDD-3YR4FPV5, which is closed, states it as a fact.

## Acceptance

- [x] such a tab says that it has no access, why that happens, and what to do; held by a test
- [x] the cookie stays a cookie of the browser session, so that no access to the page is kept on the disk by the browser

## Evidence

- 2026-12-24, built for the release after 0.3.0; tests/realtime-kanban-server.test.mjs holds the text, and the Error Handling of the skill names the case.
- 2026-12-25: released with 0.4.0.

## Approval log

- 2026-12-24T22:13:53+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-24T23:54:57+0100 — column → dev by main-agent@3-pillars-tasks-management. built on 2026-12-24 for the release after 0.3.0.
- 2026-12-24T23:55:01+0100 — column → testing by main-agent@3-pillars-tasks-management. waits for the release after 0.3.0.
- 2026-12-25T12:47:34+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:37+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
