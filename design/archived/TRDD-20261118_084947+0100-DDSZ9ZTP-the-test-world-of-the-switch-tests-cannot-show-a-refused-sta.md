---
trdd-id: DDSZ9ZTP
title: The test world of the switch tests cannot show a refused stat
column: complete
status: archived
created: 2026-11-18T08:49:47+0100
updated: 2026-12-26T08:06:05+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:47+0100
implementation-commits: [7ff973b6]
---

# The test world of the switch tests cannot show a refused stat

## Issue

Since commit 7e14520 `hooks/tests/switch-world.ts` answers every `fs.stat` as a folder that lands on itself. `switches.test.ts` and `debug-log.test.ts` therefore cannot see how a save behaves when the stat is refused or resolves nowhere. Those cases are tested in `requirements-drafts.test.ts`, which has its own world.

## Task

Decide whether the shared world needs a way to refuse a stat (a field, as the other world has), and add one test that uses it if the debug log of a refused stat is worth holding.

## Acceptance

- [x] The decision is recorded; if a field is added, one test uses it.

## Notes

- 2026-12-26: decided by the main agent: the field is worth having. refuseStat in hooks/tests/switch-world.ts, used by one test of the debug log.

## Approval log

- 2026-11-18T08:49:47+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:06:05+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
