---
trdd-id: AC9ZU7TR
title: A cleared blocker leaves its probe fields on the card
column: superseded
status: archived
created: 2026-11-18T08:49:45+0100
updated: 2026-12-23T03:24:16+0100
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
superseded-by: [8S2Q4MOA]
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
- 2026-11-18T08:58:36+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
- 2026-12-23T03:24:16+0100 — SUPERSEDED by main-agent@3-pillars-tasks-management. the fields it is about are retired by the order of the USER of 2026-12-23.

## Notes

- 2026-11-20 main agent: the same leftover is on TRDD-F7EU6NKX by another path. Its move to todo at 06:10 cleared blocked-by because its blocker TRDD-1GHIKENX is complete (no --clear-blocker flag), and blocker-probe and blocker-holds-if still name 1GHIKENX. The Acceptance box covers both paths.
