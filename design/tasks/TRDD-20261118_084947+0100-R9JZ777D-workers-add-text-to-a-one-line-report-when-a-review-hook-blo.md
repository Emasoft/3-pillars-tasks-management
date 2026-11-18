---
trdd-id: R9JZ777D
title: Workers add text to a one-line report when a review hook blocks them
column: backburner
status: tasked
created: 2026-11-18T08:49:47+0100
updated: 2026-11-18T09:11:22+0100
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
Further cases on 2026-11-18, after this card was minted: three more fast-worker runs (card specs 49, 50 and 51) each added text to the one-line report when the review hook blocked them, although each brief said the one line holds also then. Each gave the bare line as its last message.

## Task

Find a wording of the report rule, or a setting of the review hook for one-command workers, under which the final message stays one line.

## Acceptance

- [ ] Three runs of the card-spec worker in a row end with exactly one line.

## Approval log

- 2026-11-18T08:49:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:36+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
