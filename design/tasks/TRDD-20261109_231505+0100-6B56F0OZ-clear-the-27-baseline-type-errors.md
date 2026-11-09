---
trdd-id: 6B56F0OZ
title: Clear the 27 baseline type errors
column: todo
status: tasked
created: 2026-11-09T23:15:05+0100
updated: 2026-11-09T23:16:15+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-09T23:15:05+0100
labels: [kanbangrep, kgrep-p]
---

# Clear the 27 baseline type errors

Plan: TRDD-0L8OPJFX, plan rev 3 (design/specs/proposals/20261105_033624+0100-kanbangrep-plan-rev3.md), section 9, card P09.
Template: T-FEAT (plan rev 3, section 8)
## Done when
- [ ] `npm run typecheck` reports 0 baseline errors and tests/typecheck-baseline.txt is empty (CLAUDE.md: done means every type error fixed)
## Steps
- (1) List the 27 entries by file and cause (scripts/typecheck.mjs names missing sibling modules and implicit any).
  Gate: each entry has a cause and a planned fix on the card.
- (2) Fix them file by file. An import of a module this repo never ported is removed with the dead code that uses it, never stubbed.
  Gate: after each file, typecheck prints `resolved` for its entries and no new error.
- (3) Empty the baseline.
  Gate: `npm run typecheck` exits 0 and npm test passes on Node 22 and 26.

## Approval log

- 2026-11-09T23:15:05+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
