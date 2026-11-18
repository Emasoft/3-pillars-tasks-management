---
trdd-id: N1AFK0HX
title: Three more paths pass a compaction on while the pending mark of an older handoff stays
column: backburner
status: tasked
created: 2026-11-18T14:32:25+0100
updated: 2026-11-18T14:32:25+0100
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
approval-datetime: 2026-11-18T14:32:25+0100
---

# Three more paths pass a compaction on while the pending mark of an older handoff stays

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issues 3, 4 and 5). TRDD-TH0E6PR9 cleared the pending mark on ONE path: a save that failed on a trigger that is not skipped, when the compaction then went through. The same loss (the next compaction of the session is written over the file of a compaction that happened) is reachable on three more paths of `hooks/handoffs/register.ts`, none of them built or tested:

1. The catch handler (read by the main session, lines 341-351): it passes a compaction on with no save and does not touch the mark.
2. The switch `handoffs.save` turned off (line 288, read by the main session: `if (!(await isOn($, SAVE))) return next(e)`): a compaction goes through while a mark stays; with the switch on again, the next compaction is written over the pending file.
3. The answer for a session with no project folder (line 191 by the builder's report, not read by the main session): passed on with no save and no clearing. It needs a session whose root changes.

## Task

For each path: write the sequence as a test in `hooks/tests/handoffs.test.ts` (a refused compaction, then a dispatch on that path that goes through, then another compaction) and state what is on disk after it. Where a handoff of a compaction that happened is written over, clear the mark as `afterUnsavedDispatch` does, with a comment that says why. One rule for all the paths that pass a compaction on with no save is preferred to three copies.

## Acceptance

- [ ] The sequence through the catch handler is a test, and no handoff of a compaction that happened is written over in it.
- [ ] The sequence with the save switch turned off and on again is a test, with the same outcome.
- [ ] The no-project path is a test with the same outcome, or it is recorded here why it cannot be reached with a pending mark.

## Approval log

- 2026-11-18T14:32:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
