---
trdd-id: LJCSHLPO
title: A session id that cannot be read on a failed save raises two debug lines for one dispatch
column: complete
status: archived
created: 2026-11-18T14:32:28+0100
updated: 2026-12-26T08:06:44+0100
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
approval-datetime: 2026-11-18T14:32:28+0100
implementation-commits: [7ff973b6]
---

# A session id that cannot be read on a failed save raises two debug lines for one dispatch

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 12), and read by the main session in `hooks/handoffs/register.ts`: since TRDD-TH0E6PR9 the branch of a failed save reads `$.session.id()` before it passes the compaction on. When the save failed BECAUSE the session id cannot be read, that second read throws too; the hook then goes through its catch handler (which has its own budget), and one dispatch raises two debug lines: the failed save and the failed hook. The compaction is passed on once and nothing is refused (tested in `hooks/tests/handoffs.test.ts`, "a session id that cannot be read does not stop a compaction that is not a person's own").

## Task

Decide whether one line is wanted for that dispatch. If so, keep the session id read by the save (when it got that far) and skip the clearing when there is none, so the second read and the trip through the catch handler go away.

## Acceptance

- [x] The decision is recorded here, and the wiring and its test follow it.

## Notes

- 2026-12-26: decided by the main agent: one line. The branch of a failed save uses the session id that the save read, or knows that the read was refused, so it is asked once.

## Approval log

- 2026-11-18T14:32:28+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:06:44+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
