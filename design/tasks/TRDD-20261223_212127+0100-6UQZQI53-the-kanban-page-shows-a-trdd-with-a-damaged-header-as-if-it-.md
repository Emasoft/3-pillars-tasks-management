---
trdd-id: 6UQZQI53
title: the kanban page shows a TRDD with a damaged header as if it were healthy
column: backburner
status: tasked
created: 2026-12-23T21:21:27+0100
updated: 2026-12-23T21:21:27+0100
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
approval-datetime: 2026-12-23T21:21:27+0100
---

# the kanban page shows a TRDD with a damaged header as if it were healthy

## Problem

The realtime kanban page reads a TRDD with a small reader of its own (`headerOf` in scripts/realtime-kanban/projects.mjs). Since TRDD-BIARK6KN trddgrep refuses a header with a stray closing line, a lost one or something above it. Run on 2026-12-23: the page takes the first two as they are, with the fields it finds, a stray line hides the column, and only the third has no header. The README of 0.3.0 says that such a TRDD is not on the board; that is true for trddgrep, not for the page.

## Acceptance

- [ ] the page shows such a TRDD as damaged, with the reason, or leaves it out as trddgrep does; the choice and its reason stand here
- [ ] both use one rule, or a test compares them on the damages of tests/write-verbs-locks.test.mjs
- [ ] the README says what each of them does

## Approval log

- 2026-12-23T21:21:27+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
