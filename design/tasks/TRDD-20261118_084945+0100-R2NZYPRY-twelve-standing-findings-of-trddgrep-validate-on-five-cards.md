---
trdd-id: R2NZYPRY
title: Twelve standing findings of trddgrep validate on five cards
column: backburner
status: tasked
created: 2026-11-18T08:49:45+0100
updated: 2026-11-18T08:58:35+0100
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

# Twelve standing findings of trddgrep validate on five cards

## Issue

Every `trddgrep validate` of this corpus on 2026-11-18 exits 1 with the same twelve rows, which name the cards 6B56F0OZ, G9VCF4CJ, H4MWHRP0, WSJZJBMS and XZ9YG6EU. The main session used the rows as a baseline (identical rows before and after an edit meant no new finding) and never worked them. A gate that always fails hides the next real finding.

## Task

Read the twelve rows, and for each either repair the card through the tools or record why the finding is wrong and fix the rule that raises it.

## Acceptance

- [ ] `trddgrep validate` exits 0 on this corpus, or each remaining row has a card of its own.

## Approval log

- 2026-11-18T08:49:45+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:35+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
