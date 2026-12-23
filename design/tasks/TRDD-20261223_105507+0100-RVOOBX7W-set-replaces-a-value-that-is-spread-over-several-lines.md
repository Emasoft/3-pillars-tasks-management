---
trdd-id: RVOOBX7W
title: set replaces a value that is spread over several lines
column: backburner
status: tasked
created: 2026-12-23T10:55:07+0100
updated: 2026-12-23T10:55:07+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [trdd-field-writes]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:07+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
---

# set replaces a value that is spread over several lines

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). set and move replaced only the key line and left the rows under it. A list written one entry per line made them refuse, and set labels x reported success while the reader got the old entries joined to x.

## Acceptance

- [ ] set and move replace the whole value, and set refuses when the reader would see another value than the one it reports
- [ ] a test that failed before holds each

## Approval log

- 2026-12-23T10:55:07+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
