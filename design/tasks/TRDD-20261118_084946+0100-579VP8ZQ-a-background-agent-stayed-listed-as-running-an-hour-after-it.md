---
trdd-id: 579VP8ZQ
title: A background agent stayed listed as running an hour after its report was written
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

# A background agent stayed listed as running an hour after its report was written

## Issue

On 2026-11-18 a mods-expert-developer agent that repaired a test world last wrote its report at 07:35. At 08:41 the list of agents still showed it as running, and no completion notice had arrived. The main session stopped it; its handback line ("DONE") arrived with the stop. In between, the result was on disk and the main session did not read it; the USER's interrupts of the main turn fell in the same hour, so how much of that hour the stale listing cost is not measured.

## Task

Find what held the agent open (a review round of the harness, the user's interrupt of the main turn, something else) and how the main session can tell a finished agent from a working one without reading its transcript.

## Notes

The harness belongs to another project. This card holds the evidence; a report to its owner is the USER's call.

## Acceptance

- [ ] The cause is named, or the card says what was checked; the working rule for the main session is written down.

## Approval log

- 2026-11-18T08:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
