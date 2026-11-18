---
trdd-id: AC9ZU7TR
title: A cleared blocker leaves its probe fields on the card
column: todo
status: tasked
created: 2026-11-18T08:49:45+0100
updated: 2026-11-18T08:49:45+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:45+0100
---

# A cleared blocker leaves its probe fields on the card

## Issue

TRDD-4CMN5E0B was moved out of `blocked` with `--clear-blocker` on 2026-11-18. `blocked-by` became empty, but `blocker-probe` and `blocker-holds-if` still name the old blocker (TRDD-SODNXZNY). They are inert while `blocked-by` is empty (`trddgrep next` lists the card as workable), yet they state a wait that no longer exists.

## Task

Decide whether a move that clears the blocker also removes the probe fields, or whether lint flags a probe on a card with no blocker; then clean TRDD-4CMN5E0B through the tools.

## Acceptance

- [ ] No card with an empty `blocked-by` carries a blocker probe, or lint reports it.

## Approval log

- 2026-11-18T08:49:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
