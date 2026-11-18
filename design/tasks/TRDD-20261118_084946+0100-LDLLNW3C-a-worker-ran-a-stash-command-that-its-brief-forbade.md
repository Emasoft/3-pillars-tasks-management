---
trdd-id: LDLLNW3C
title: A worker ran a stash command that its brief forbade
column: backburner
status: tasked
created: 2026-11-18T08:49:46+0100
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
approval-datetime: 2026-11-18T08:49:46+0100
---

# A worker ran a stash command that its brief forbade

## Issue

On 2026-11-18 the builder of commit 7e14520 ran `git stash show -p` once although its brief said "no stash command". It was read-only, and the stash list held one entry before and after. The brief is text; nothing stopped the command. The repository holds one stash entry that must never be touched.

## Task

Make the ban hold without relying on the worker reading it: a guard that refuses stash commands of a worker in this repository, or the removal of the reason for the ban (the stashed change gets its own card and is applied or dropped by the USER).

## Acceptance

- [ ] A worker cannot run a stash command here, or no stash entry is left to protect.

## Approval log

- 2026-11-18T08:49:46+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:36+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
