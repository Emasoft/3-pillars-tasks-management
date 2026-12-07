---
trdd-id: QY8C91GH
title: set column cannot bypass the npt gate of move
column: dev
status: tasked
created: 2026-12-07T10:11:13+0100
updated: 2026-12-07T11:00:32+0100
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

## Design

- Correction by the main agent 2026-12-07, tested on a scratch copy: set <id> column dev is already refused (exit 2, "refusing to set column: directly ... Use move"). The real bypass is edit: edit <id> --at-line 4 --expect "column: backburner" --replace "column: dev" exits 0 and moves the card to dev with no npt check and no zone move. Plan: edit refuses a change to the column: line with the same message set gives, and a unit test holds it. The title still says set; the body is authoritative.
## Approval log

- 2026-12-07T10:11:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-07T11:00:28+0100 — column → approval. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:29+0100 — column → design. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:30+0100 — column → design_ai_review. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:30+0100 — column → todo. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:31+0100 — column → verify_assumptions. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:31+0100 — column → plan. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:32+0100 — column → dispatch. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
- 2026-12-07T11:00:32+0100 — column → dev. bypass reproduced on a scratch copy; plan on the card; go-on-yourself in force.
