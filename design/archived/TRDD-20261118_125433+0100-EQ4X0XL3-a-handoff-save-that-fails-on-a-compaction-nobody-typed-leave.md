---
trdd-id: EQ4X0XL3
title: A handoff save that fails on a compaction nobody typed leaves no trace while the debug log is off
column: complete
status: archived
created: 2026-11-18T12:54:33+0100
updated: 2026-12-26T08:07:22+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:33+0100
implementation-commits: [7ff973b6]
---

# A handoff save that fails on a compaction nobody typed leaves no trace while the debug log is off

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 2), read in the code by the main session on 2026-11-18: `hooks/handoffs/register.ts`, function `debugLine`, raises every line of the mod only while the switch `handoffs.debug-log` is on, and that switch is off by default. On a trigger other than `manual` a failed save does not stop the compaction (by design), so with the default switches a handoff that could not be written is lost with no line anywhere. TRDD-0AL0B4Z0 (defaults D3 and D6) says such a compaction "goes on with a log line". The brief of increment 2, written by the main session, said "only when `handoffs.debug-log` is on"; the two texts disagree and the code follows the brief.

## Task

1. Decide what a person is told when a handoff could not be saved on an automatic compaction, with the debug log off: a line in Claude Code's debug output, a toast, a line in the next handoff, or nothing. The rule of the USER that a debug log is a switch, off unless asked for, and masked, stays.
2. Build it with a test for the default switches, and make TRDD-0AL0B4Z0 and the code say the same.

## Acceptance

- [x] The decision is recorded, with who made it.
- [x] A test with the default switches shows what is raised when a save fails on trigger `auto`.

## Notes

- 2026-12-26: decided by the main agent: the person gets one masked line when a handoff could not be saved and the compaction goes on, whoever started it. The debug log stays a switch that is off unless asked for.

## Approval log

- 2026-11-18T12:54:33+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:07:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
