---
trdd-id: Y2T0RS1K
title: the refusal and the help name the accepted form of an obsolete acceptance box
column: backburner
status: tasked
created: 2026-12-22T21:57:36+0100
updated: 2026-12-22T22:54:04+0100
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
approval-datetime: 2026-12-22T21:57:36+0100
---

# the refusal and the help name the accepted form of an obsolete acceptance box

GitHub issue 66, reported by the jev-auto-allow project on 2026-12-20. The move gate says that an obsolete box "must be struck through with its reason" and does not say how. The reporter tried three shapes; the one that passed only stopped being a box. The gate already accepts the mark ~ between the brackets (acceptanceBoxes and countAcceptanceBoxes in src/lib/trdd-body.ts), but only a code comment says so. The gate itself does not change.

## Acceptance

- [x] the refusal of move, the lint finding and the help of check-box all show the form that the gate accepts
- [x] a test runs that form through edit and move and the card completes

## Approval log

- 2026-12-22T21:57:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
