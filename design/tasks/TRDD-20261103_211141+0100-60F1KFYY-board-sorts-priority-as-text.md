---
trdd-id: 60F1KFYY
title: board sorts priority as text
column: todo
status: tasked
created: 2026-11-03T21:11:41+0100
updated: 2026-11-03T21:11:41+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T21:11:41+0100
---

# board sorts priority as text

trddgrep.mjs:915 `String(a.priority ?? 9).localeCompare(...)`: P10 sorts before P2 and unprioritised cards before P* (code read). Must land BEFORE C7 TRDD-P4EWBVJM freezes the byte-identical single-corpus board baseline.

## Done when
- [ ] numeric priority order with unprioritised last
- [ ] a test
- [ ] the janitor board regex re-checked against the new order

## Approval log

- 2026-11-03T21:11:41+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
