---
trdd-id: DOS2IZ6H
title: set and edit refuse to write the recorded column fields
column: backburner
status: tasked
created: 2026-12-11T14:57:48+0100
updated: 2026-12-11T15:04:41+0100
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
approval-datetime: 2026-12-11T14:57:48+0100
---

# set and edit refuse to write the recorded column fields

Design on TRDD-I4Y21VED. pre-block-column and pre-fail-column join RECORD_ONLY_FIELDS in src/lib/pillar/trdd-candidate.ts, which set and edit already refuse. Without this a rewritten record lets a card skip columns with no override once TRDD-KU91EW63 is built.

## Acceptance

- [ ] set and edit refuse both fields, and move still writes them, held by tests

## Notes

- Prerequisites: none. Independent of TRDD-FMHX7E2W; both come before TRDD-KU91EW63.

## Approval log

- 2026-12-11T14:57:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
