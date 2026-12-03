---
trdd-id: 96XGCWCZ
title: validate does not flag unblock-when on a card that is not blocked
column: complete
status: archived
created: 2026-11-29T04:56:18+0100
updated: 2026-12-03T07:34:25+0100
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
- 2026-12-03T07:34:25+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column backburner).

## Verification

2026-12-03: UNBLOCK-WHEN-INACTIVE is implemented in src/lib/trdd-doctor.ts and verified on the shipped bundle: a todo card with `unblock-when: [decision: ...]` gets WARN UNBLOCK-WHEN-INACTIVE from `trddgrep validate`. The second half of the issue (a column that both says "waits on a decision" and lets `decision:` predicates work) is a design question tracked by #13 / TRDD-7V9JS39O, still open.

## Acceptance

- [x] `trddgrep validate` warns on a non-empty `unblock-when:` outside `column: blocked` (verified on the shipped bundle, 2026-12-03).
