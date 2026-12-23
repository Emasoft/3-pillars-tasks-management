---
trdd-id: C46VJHN8
title: the shipped rules describe only the header fields of the spec
column: complete
status: archived
created: 2026-12-23T03:38:16+0100
updated: 2026-12-23T07:24:41+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T03:38:16+0100
---

# the shipped rules describe only the header fields of the spec

rules/trdd-design-tasks.md and its full reference call the schema open and lack depends-on and keywords. The fields they describe are the binding schema (USER, 2026-12-23) and stay. See design/specs/3p-trdd-fields-v1.md.

## Acceptance

- [x] the rules and their references name only fields of the spec, say that the schema is closed and that only the USER changes it, and send the reader to the spec; a test holds it
- [x] the rules describe depends-on, blocked-by and key-phrases in the words of 3P-FLD-200 to 202 and 300

## Approval log

- 2026-12-23T03:38:16+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-23T07:24:41+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; see the commits that name this TRDD.
