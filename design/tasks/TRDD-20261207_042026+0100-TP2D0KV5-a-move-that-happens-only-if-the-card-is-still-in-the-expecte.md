---
trdd-id: TP2D0KV5
title: A move that happens only if the card is still in the expected column
column: backburner
status: tasked
created: 2026-12-07T04:20:26+0100
updated: 2026-12-07T04:20:26+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T04:20:26+0100
---

# A move that happens only if the card is still in the expected column

Asked by the Overseer session, 2026-12-07. Two sessions can each read a column and then move the same TRDD, and the second move overwrites the first without a message. For any other field the edit verb already compares the whole line under the document lock before it writes; move has no such check.

## Acceptance

- [ ] move takes the expected current column and, when it differs, exits non-zero and writes nothing; a test holds it

## Approval log

- 2026-12-07T04:20:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
