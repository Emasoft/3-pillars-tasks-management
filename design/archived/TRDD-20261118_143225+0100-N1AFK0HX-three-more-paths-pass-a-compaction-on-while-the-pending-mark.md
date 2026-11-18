---
trdd-id: N1AFK0HX
title: Three more paths pass a compaction on while the pending mark of an older handoff stays
column: complete
status: archived
created: 2026-11-18T14:32:25+0100
updated: 2026-11-18T17:43:13+0100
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
implementation-commits: [062b68a]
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

- [x] The sequence through the catch handler is a test, and no handoff of a compaction that happened is written over in it.
- [x] The sequence with the save switch turned off and on again is a test, with the same outcome.
- [x] The no-project path is a test with the same outcome, or it is recorded here why it cannot be reached with a pending mark.

## Approval log

- 2026-11-18T14:32:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T17:43:13+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the three sequences are tests in 062b68a and the main session saw them pass.

## Result (2026-11-18)

Built in 062b68a (increment 4 of TRDD-0AL0B4Z0): every path that passes a compaction on with no save of its own (failed save, switch off, no project folder, catch handler, and the not-wanted branch) now goes through one rule, `passOnUnsaved` in `hooks/handoffs/register.ts`, which clears a pending mark when the compaction goes through. Tests in `hooks/tests/handoffs.test.ts`, describe "a compaction that was refused further down and comes back": the catch handler, the switch off and on, the no-project path (the kit changes the session root between dispatches; whether a live root can change is TRDD-IQZ5MOOG), and a subagent's compaction that leaves the session's mark alone. A mutant that puts a plain `next(e)` back on each path fails its own test (reported by the builder). The not-wanted branch is reached today only by a subagent, so no test can tell its revert apart. Checked by the main session: the diffs read whole and the seven hooks test files pass one at a time on 062b68a's tree. Left open as their own TRDDs: TRDD-SY0JLBZ3 (a save written before the throw is not marked pending), TRDD-5AXZ03WK (a catch handler that cannot finish leaves the mark), TRDD-J29UO1OT (the switch off still reads the session id).
