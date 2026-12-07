---
trdd-id: QY8C91GH
title: set column cannot bypass the npt gate of move
column: backburner
status: tasked
created: 2026-12-07T10:11:13+0100
updated: 2026-12-07T10:11:25+0100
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
approval-datetime: 2026-12-07T10:11:13+0100
npt: []
relevant-rules: [82]
---

# set column cannot bypass the npt gate of move

Found 2026-12-07 while verifying TRDD-JFD6K4RP (golden rule 82): set <id> column dev goes through the edit path (src/lib/trdd-edit-guard.ts), which checks vocabulary and zone but not npt, so the move gate nptGateRefusal (src/lib/trdd-store.ts) can be bypassed. Fix: apply the same gate to column writes, or refuse set column and point to move.

## Approval log

- 2026-12-07T10:11:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
