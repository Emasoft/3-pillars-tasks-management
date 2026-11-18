---
trdd-id: YLI825M0
title: The footprint plan of the requirements-drafts mod mixes two views and nothing here compares it
column: backburner
status: tasked
created: 2026-11-18T08:49:43+0100
updated: 2026-11-18T08:58:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:43+0100
---

# The footprint plan of the requirements-drafts mod mixes two views and nothing here compares it

## Issue

Since commit 7e14520 `hooks/requirements-drafts/footprint-plan.txt` holds a `hooks:` line for this mod only and two `calls:` lines pasted as `claude plugin validate` prints them for the whole hooks module (switches and debug log included). The script that compares a plan with that output is not in this repository, so the plan was never compared. That the two lines are what validate prints is by the builder's report.

## Task

Decide what the plan is for in this plugin (one plan per mod, or one for the hooks module), make the file say one thing, and add a check that runs here, or delete the claim that it is compared.

## Acceptance

- [ ] The plan holds one view, and a command in this repository compares it, or its header says nothing compares it.

## Approval log

- 2026-11-18T08:49:43+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:34+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
