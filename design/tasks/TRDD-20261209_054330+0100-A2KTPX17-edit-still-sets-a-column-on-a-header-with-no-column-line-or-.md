---
trdd-id: A2KTPX17
title: edit still sets a column on a header with no column line or two column lines
column: backburner
status: tasked
created: 2026-12-09T05:43:30+0100
updated: 2026-12-09T05:43:42+0100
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
approval-datetime: 2026-12-09T05:43:30+0100
---

# edit still sets a column on a header with no column line or two column lines

## Description

Left open by TRDD-QY8C91GH (2026-12-07, main agent): edit refuses a changed column on a header with exactly one column: line, but a header with no column: line (v1 status fallback) or with two or more column: lines can still be given a column by edit, with no npt check and no zone move. The two-line case is today the only repair route for a broken header, so a fix needs a legal repair path (for example fix or a named repair verb) before edit may refuse it. Acceptance: a test per header shape (none, one, two lines) and a repair path that still works.
## Approval log

- 2026-12-09T05:43:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
