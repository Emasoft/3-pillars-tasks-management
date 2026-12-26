---
trdd-id: A1FYWD12
title: the guard does not see two contrived places of a zsh file substitution
column: backburner
status: tasked
created: 2026-12-26T15:54:24+0100
updated: 2026-12-26T15:54:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-26T15:54:24+0100
---

# the guard does not see two contrived places of a zsh file substitution

Found on 2026-12-26 by a list of 152 hostile commands (TRDD-X4DZSZ2E closed the rest). zsh writes the file in both, the guard sees no write, and no earlier version saw it:

- the substitution right after a semicolon inside an array, with no space between them
- the substitution as the default value of a parameter expansion inside an array

The lists are in reports_dev/design-guard, hostile.mjs and hostile2.mjs, on the machine of the owner.

## Acceptance

- [ ] both are read as writes, each with a row in hooks/tests/design-guard-logic.test.ts, and the comparison with real shells loses nothing

## Approval log

- 2026-12-26T15:54:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
