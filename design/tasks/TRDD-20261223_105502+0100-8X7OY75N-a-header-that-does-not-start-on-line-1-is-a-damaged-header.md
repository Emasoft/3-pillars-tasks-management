---
trdd-id: 8X7OY75N
title: a header that does not start on line 1 is a damaged header
column: backburner
status: tasked
created: 2026-12-23T10:55:02+0100
updated: 2026-12-23T10:55:02+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: security
key-phrases: [trdd-header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:02+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
---

# a header that does not start on line 1 is a damaged header

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). A blank line or a merge marker above the header makes the reader see no header at all. fix then wrote a second header above the real one, so the approval record became body text; edit could change column, created and created-by in two steps; and edit refused the honest repair. A byte order mark is read, but set, append, move and fix refuse the card without saying why.

## Acceptance

- [ ] fix, set, append and move leave such a card as it is and say how to repair it
- [ ] edit takes the stray line away and nothing else, and no guarded field can change on the way
- [ ] a card with a byte order mark is written like any other
- [ ] tests that failed before hold each

## Approval log

- 2026-12-23T10:55:02+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
