---
trdd-id: R9JZ777D
title: Workers add text to a one-line report when a review hook blocks them
column: todo
status: tasked
created: 2026-11-18T08:49:47+0100
updated: 2026-11-18T08:49:47+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:47+0100
---

# Workers add text to a one-line report when a review hook blocks them

## Issue

On 2026-11-18 workers that were told to answer with exactly one line added sentences about the findings of the review hook when it blocked their stop (twice for the worker that applies card specs, more for the builders). The report of a worker is read again on every later request of the main session, so each extra word is paid for again.

## Task

Find a wording of the report rule, or a setting of the review hook for one-command workers, under which the final message stays one line.

## Acceptance

- [ ] Three runs of the card-spec worker in a row end with exactly one line.

## Approval log

- 2026-11-18T08:49:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
