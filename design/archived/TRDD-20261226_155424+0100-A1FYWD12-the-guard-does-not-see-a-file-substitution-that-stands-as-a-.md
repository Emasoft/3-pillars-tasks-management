---
trdd-id: A1FYWD12
title: the guard does not see a file substitution that stands as a default value inside an expansion
column: complete
status: archived
created: 2026-12-26T15:54:24+0100
updated: 2026-12-26T20:19:24+0100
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
implementation-commits: [387a542e]
---

# the guard does not see a file substitution that stands as a default value inside an expansion

Found on 2026-12-26 by a list of 152 hostile commands (TRDD-X4DZSZ2E closed the rest). zsh writes the file in both, the guard sees no write, and no earlier version saw it:

- the substitution right after a semicolon inside an array, with no space between them
- the substitution as the default value of a parameter expansion inside an array

The lists are in reports_dev/design-guard, hostile.mjs and hostile2.mjs, on the machine of the owner.

## Acceptance

- [x] both are read as writes, each with a row in hooks/tests/design-guard-logic.test.ts, and the comparison with real shells loses nothing

## Notes

2026-12-26, a correction: the second place is wider than the text above says. A file substitution as the default value of a parameter expansion is not seen in a plain word or an assignment either, and bash runs it too, in the form with the less-than sign. Neither the guard before TRDD-BIZ604LV nor c5574704 saw it. On the other side, five spellings that no shell writes with are now read as writes, all of them arrays or subscripts that hold a substitution of a card path.
2026-12-26, fixed in 387a542e and checked by the main agent: 284 hostile commands in four lists hold in both shells (reports_dev/design-guard, hostile to hostile4), 23 of them writes that were not seen before; 15 seeds of 2,000, 0 missed and 0 lost; the speed test passes. Left: an array that holds an escaped blank before a comment sign and a substitution is read as unsure, which refuses.

## Approval log

- 2026-12-26T15:54:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T20:19:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both forms are read as writes, each with a row, and nothing is lost. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
