---
trdd-id: 96XGCWCZ
title: validate does not flag unblock-when on a card that is not blocked
column: backburner
status: tasked
created: 2026-11-29T04:56:18+0100
updated: 2026-11-29T08:15:18+0100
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
approval-datetime: 2026-11-29T04:56:18+0100
---

# validate does not flag unblock-when on a card that is not blocked

Found on 2026-11-29: TRDD-TC6JUP7D carried unblock-when: [decision: ...] while in todo, and trddgrep validate reported nothing. By the trdd rule, unblock-when only auto-restores a blocked card, so on any other column it is inert and misleads a reader. Decide whether lint should warn on unblock-when outside blocked, and whether the rule should name a column for a card waiting on a USER decision with no blocker card (3P-KAN-06 refuses blocked with an empty blocked-by).

## Approval log

- 2026-11-29T04:56:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
2026-11-29 — note by main-agent@3-pillars-tasks-management: filed as GitHub issue #28 (https://github.com/Emasoft/3-pillars-tasks-management/issues/28).
