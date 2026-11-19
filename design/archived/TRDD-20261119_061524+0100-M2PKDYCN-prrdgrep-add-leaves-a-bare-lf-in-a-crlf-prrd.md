---
trdd-id: M2PKDYCN
title: prrdgrep add leaves a bare LF in a CRLF PRRD
column: complete
status: archived
created: 2026-11-19T06:15:24+0100
updated: 2026-11-19T06:57:24+0100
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
approval-datetime: 2026-11-19T06:15:24+0100
implementation-commits: [88884c2]
---

# prrdgrep add leaves a bare LF in a CRLF PRRD

## Issue
Seen 2026-11-19 while building TRDD-1GCB15D1 (commit 2f7cc8b). `prrdgrep add` on a CRLF PRRD leaves exactly one bare LF line ending in the file. A comparison run of the HEAD dist before 2f7cc8b and of the new dist gave 1 bare LF each, so the defect predates 2f7cc8b, by the worker's report reports_dev/sonnet-worker/20261119_052007+0100-1GCB15D1.md. The CRLF test in tests/prrd-add-edit.test.mjs was narrowed to the record line because of it.
## Task
Find which line `add` writes with a bare LF (the inserted rule line, or a blank line around it), make it keep the document's line ending, and widen the CRLF test to assert no bare LF anywhere in the file.
## Acceptance
- [x] No bare LF after `add` on a CRLF PRRD.
- [x] The CRLF test asserts it over the whole file.

## Approval log

- 2026-11-19T06:15:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T06:57:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. fix landed in 88884c2.
