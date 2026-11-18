---
trdd-id: OJJB1BE8
title: A debug line that throws after a saved handoff leaves the memory of the last save stale
column: complete
status: archived
created: 2026-11-18T14:32:26+0100
updated: 2026-11-18T17:43:18+0100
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
approval-datetime: 2026-11-18T14:32:26+0100
implementation-commits: [062b68a]
---

# A debug line that throws after a saved handoff leaves the memory of the last save stale

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 6), and read by the main session in `hooks/handoffs/register.ts` (lines 331-333): after a successful save the hook first raises its debug lines (`for (const outcome of saved.outcomes) await debugLine(...)`) and only then records the save in `lastSaved`. A debug line that throws there sends the hook to its catch handler with a handoff on disk that the memory does not name. The next dispatch of the same compaction may then not be recognised as the same one; the save also looks on disk for a complete file of the same key (`register.ts`: "a complete one was found above"), which may recognise it without the memory. Not run.

## Task

Record the save in `lastSaved` before the debug lines are raised, or show by a test that a throwing debug line cannot leave the memory behind the disk. A comment at the change says why the order matters.

## Acceptance

- [x] A test has a debug line that throws after a successful save, and the next dispatch of that compaction writes no second file.

## Approval log

- 2026-11-18T14:32:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T17:43:18+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the test is in 062b68a and the main session saw it pass.

## Result (2026-11-18)

Built in 062b68a (increment 4 of TRDD-0AL0B4Z0): the save is recorded in the session's memory before the debug lines are raised. The test "a debug line that throws after a save leaves the memory of that save right" in `hooks/tests/handoffs.test.ts` updates a pending file, refuses the first read of the debug switch once, and asserts on the write list that the same compaction dispatched again writes nothing. The builder's mutant that records the save after the lines fails it with a second file written (reported by the builder). The hook-failed debug line no longer says "it saved no handoff", since this path reaches it after a save. Checked by the main session: the diffs read whole and the seven hooks test files pass one at a time on 062b68a's tree.
