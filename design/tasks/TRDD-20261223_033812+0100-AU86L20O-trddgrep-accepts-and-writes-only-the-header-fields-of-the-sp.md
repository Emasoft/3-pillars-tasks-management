---
trdd-id: AU86L20O
title: trddgrep accepts and writes only the header fields of the spec
column: backburner
status: tasked
created: 2026-12-23T03:38:12+0100
updated: 2026-12-23T03:38:12+0100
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
approval-datetime: 2026-12-23T03:38:12+0100
---

# trddgrep accepts and writes only the header fields of the spec

Implements design/specs/3p-trdd-fields-v1.md (3P-FLD-01 to 05, 41 to 49, 80 to 84). USER, 2026-12-23: "the specs are NORMATIVE, so if something is not in the specs, it must be removed."

## Acceptance

- [ ] a write that adds a field outside the spec is refused and leaves the file byte-identical, and lint reports one on an open TRDD as an error; the list is read from one table that a test holds against the spec
- [ ] blocked-by takes TRDD-id, project-id:TRDD-id and project-id, and refuses an issue, a decision, a date and free text
- [ ] a TRDD is in blocked if and only if blocked-by is not empty; review-after, unblock-when and the labels hub-blocked and fleet-ask have no effect
- [ ] fix removes the retired fields of an open TRDD and touches no archived one

## Approval log

- 2026-12-23T03:38:12+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
