---
trdd-id: 7AKJPQI0
title: The resolver of real paths is written twice in the mods of this plugin
column: backburner
status: tasked
created: 2026-11-18T12:54:36+0100
updated: 2026-11-18T12:54:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: refactor
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:36+0100
---

# The resolver of real paths is written twice in the mods of this plugin

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 8), read by the main session: `realPathOf` in `hooks/handoffs/register.ts` is a copy of the helper of the same name in the requirements-drafts wiring, which does not export it. Both mods compare two resolved paths as exact text to tell the home folder from a project, so both must resolve the same way; two copies can drift.

## Task

Export one `realPathOf` from one module and use it in both wirings, with the tests of both mods run singly before and after.

## Acceptance

- [ ] One definition, two users, and the single test files of both mods pass.

## Approval log

- 2026-11-18T12:54:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
