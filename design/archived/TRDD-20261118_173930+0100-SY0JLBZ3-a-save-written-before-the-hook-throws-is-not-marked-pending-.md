---
trdd-id: SY0JLBZ3
title: a save written before the hook throws is not marked pending when the compaction is then refused
column: complete
status: archived
created: 2026-11-18T17:39:30+0100
updated: 2026-12-26T08:06:30+0100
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
approval-datetime: 2026-11-18T17:39:30+0100
implementation-commits: [7ff973b6]
---

# a save written before the hook throws is not marked pending when the compaction is then refused

## Issue
In the handoffs mod (`hooks/handoffs/register.ts`, catch handler at about line 404, after increment 4 of TRDD-0AL0B4Z0), a dispatch can save its handoff and then throw on a later debug line (TRDD-OJJB1BE8). The catch handler passes the compaction on through `passOnUnsaved`, which treats the dispatch as one with no save. If the compaction is then refused further down, the saved file is not marked pending, so when the same compaction comes back it gets a second file instead of an update of the first. No handoff is lost, but the rule "one file per pending compaction" is broken. Reported by the builder of increment 4 (report `reports_dev/mods-expert-developer-agent/20261118_172048+0100-0AL0B4Z0-handoffs-inc4.md`, issue 1); the main session read the catch handler and `passOnUnsaved` in the diff and found nothing there that marks a save of this dispatch pending.
## Task
Make the catch handler mark the save of its own dispatch pending when the compaction is refused further down, if that dispatch saved one before it threw; leave the other no-save paths as they are.
## Acceptance
- [x] A test in `hooks/tests/handoffs.test.ts`: a dispatch saves, a debug line after the save throws, the compaction is refused further down, and the same compaction dispatched again updates the first file and writes no second one.
- [x] A mutant that drops the new mark fails that test.

## Notes

- 2026-12-26: afterCaughtDispatch marks the save of the same compaction pending when it is refused further down. The checker dropped the mark in a copy and the test failed.

## Approval log

- 2026-11-18T17:39:30+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:06:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
