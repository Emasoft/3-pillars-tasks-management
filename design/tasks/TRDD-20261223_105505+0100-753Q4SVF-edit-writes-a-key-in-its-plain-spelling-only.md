---
trdd-id: 753Q4SVF
title: edit writes a key in its plain spelling only
column: backburner
status: tasked
created: 2026-12-23T10:55:05+0100
updated: 2026-12-23T10:55:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
key-phrases: [trdd-header-guard]
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T10:55:05+0100
parent-trdd: BIARK6KN
derived: true
derived-kind: eht
---

# edit writes a key in its plain spelling only

Found by the security review of TRDD-BIARK6KN on 2026-12-23, run on scratch cards (report kept private in reports_dev/code-reviewer). edit could turn depends-on into a quoted key with the same value. The reader saw no change, but the line writers no longer found the key: the TRDD stayed blocked when its dependency was completed, and set and fix refused the card. A merge key passed as well, and could lock a card.

## Acceptance

- [ ] a key line that edit adds is written plainly, and a merge key is refused
- [ ] a TRDD is released whatever the spelling or list form of its depends-on
- [ ] tests that failed before hold each

## Approval log

- 2026-12-23T10:55:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
