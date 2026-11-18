---
trdd-id: ESDHYA2R
title: Two comments in kinds.ts still describe the janitor rung of the user design root
column: backburner
status: tasked
created: 2026-11-18T10:33:51+0100
updated: 2026-11-18T10:33:51+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:33:51+0100
---

# Two comments in kinds.ts still describe the janitor rung of the user design root

## Issue

Reported by a worker on 2026-11-18 (TRDD-QOTJU5XU), not read by the main session: `src/lib/pillar/kinds.ts` near lines 473 and 504 still says the USER root can be "the janitor DATA design dir". That rung was removed from `src/lib/pillar/user-design-root.ts` (commit 29a7301).

## Task

Read both places, correct the comments, rebuild the bundles if a comment is inside bundled text.

## Acceptance

- [ ] No comment under `src/` describes the janitor folder as a USER root.

## Approval log

- 2026-11-18T10:33:51+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
