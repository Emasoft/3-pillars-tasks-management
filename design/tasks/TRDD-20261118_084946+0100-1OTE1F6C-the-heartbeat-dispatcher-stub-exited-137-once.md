---
trdd-id: 1OTE1F6C
title: The heartbeat dispatcher stub exited 137 once
column: backburner
status: tasked
created: 2026-11-18T08:49:46+0100
updated: 2026-11-18T08:49:46+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:46+0100
---

# The heartbeat dispatcher stub exited 137 once

## Issue

On 2026-11-18 one run of the janitor's heartbeat dispatcher stub from this session ended with exit code 137 and no output (a kill signal by its code). A run a few minutes later exited 0. The machine was under load (a load average above 40 was read the same hour). The cause was not looked at, and no error output was kept.

## Task

If it happens again, keep the error output and the load, and record them here. Two in a row go to the USER as a broken heartbeat.

## Notes

The stub belongs to the janitor, another project. This card only holds the evidence.

## Acceptance

- [ ] A second occurrence is recorded with its output, or the card is closed after a period without one.

## Approval log

- 2026-11-18T08:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
