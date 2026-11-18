---
trdd-id: ZWC6JFRQ
title: The gitignore does not cover eight classes of private files
column: backburner
status: tasked
created: 2026-11-18T08:49:45+0100
updated: 2026-11-18T08:58:36+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: infra
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:45+0100
---

# The gitignore does not cover eight classes of private files

## Issue

A janitor advisory of 2026-11-18 (ADVISORY-GITIGNORE-COVER) reports eight classes of private files that the `.gitignore` of this repository does not cover, among them `.env` and `.env.*`. The full list is in the janitor's findings ledger; it was not read by the main session.

## Task

Read the eight classes, add the patterns that fit this repository, and record for each one left out why it does not apply. No tracked file may become ignored by the change.

## Acceptance

- [ ] The advisory no longer fires, or each class left uncovered has its reason in this card.

## Approval log

- 2026-11-18T08:49:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:36+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
