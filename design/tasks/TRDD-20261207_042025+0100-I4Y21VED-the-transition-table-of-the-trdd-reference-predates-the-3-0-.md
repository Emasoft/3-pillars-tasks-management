---
trdd-id: I4Y21VED
title: The transition table of the TRDD reference predates the 3.0.0 columns
column: backburner
status: tasked
created: 2026-12-07T04:20:25+0100
updated: 2026-12-07T04:20:25+0100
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
approval-datetime: 2026-12-07T04:20:25+0100
---

# The transition table of the TRDD reference predates the 3.0.0 columns

The table under Transitioning a TRDD between columns and the lifecycle paths in rules/references/trdd-design-tasks-full.md go from backburner to todo to design to dispatch. The order of the 22 columns in rules/universal-kanban.md puts approval, design and its two reviews before todo, and verify_assumptions and plan after it. The shipped rules contradict each other, and a session that asks for the legal moves gets the old ones. The Overseer session also asks for one machine-readable table of legal moves: from, to, who may. TRDD-KU91EW63 needs the same table to refuse a skipped column.

## Acceptance

- [ ] the reference and rules/universal-kanban.md name one order, and no text of the reference keeps the old one
- [ ] one machine-readable table of legal moves is shipped, or the reason not to is recorded here

## Approval log

- 2026-12-07T04:20:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
