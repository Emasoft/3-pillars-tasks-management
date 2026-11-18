---
trdd-id: 2OKXDKWB
title: Comments in passing installer tests still describe the removed janitor gate
column: backburner
status: tasked
created: 2026-11-18T10:33:47+0100
updated: 2026-11-18T10:33:47+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:47+0100
---

# Comments in passing installer tests still describe the removed janitor gate

## Issue

Met on 2026-11-18 (commit b633b5c, TRDD-QOTJU5XU). By the worker's report and the diff context read by the main session: in `tests/installer.test.mjs` the header comment ("rewrite war with the 3.8.x janitor"), the comment of `mkHome` ("so the janitor gate is open"), the comment over `writeCfg` and one comment above a later test still describe a gate the installer no longer has. The brief of the rewrite barred touching passing tests, so they were left.

## Task

Reword each comment to what the code does now.

## Acceptance

- [ ] No comment of the file describes a gate, a presence test or a harness skip as existing.

## Approval log

- 2026-11-18T10:33:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
