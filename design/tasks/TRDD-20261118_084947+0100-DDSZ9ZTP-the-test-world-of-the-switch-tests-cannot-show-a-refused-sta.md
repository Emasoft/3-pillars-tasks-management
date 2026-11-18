---
trdd-id: DDSZ9ZTP
title: The test world of the switch tests cannot show a refused stat
column: backburner
status: tasked
created: 2026-11-18T08:49:47+0100
updated: 2026-11-18T08:49:47+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:47+0100
---

# The test world of the switch tests cannot show a refused stat

## Issue

Since commit 7e14520 `hooks/tests/switch-world.ts` answers every `fs.stat` as a folder that lands on itself. `switches.test.ts` and `debug-log.test.ts` therefore cannot see how a save behaves when the stat is refused or resolves nowhere. Those cases are tested in `requirements-drafts.test.ts`, which has its own world.

## Task

Decide whether the shared world needs a way to refuse a stat (a field, as the other world has), and add one test that uses it if the debug log of a refused stat is worth holding.

## Acceptance

- [ ] The decision is recorded; if a field is added, one test uses it.

## Approval log

- 2026-11-18T08:49:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
