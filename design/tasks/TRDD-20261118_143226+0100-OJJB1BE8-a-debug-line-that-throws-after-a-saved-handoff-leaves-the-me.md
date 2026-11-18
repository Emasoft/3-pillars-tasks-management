---
trdd-id: OJJB1BE8
title: A debug line that throws after a saved handoff leaves the memory of the last save stale
column: backburner
status: tasked
created: 2026-11-18T14:32:26+0100
updated: 2026-11-18T14:32:26+0100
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
---

# A debug line that throws after a saved handoff leaves the memory of the last save stale

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issue 6), and read by the main session in `hooks/handoffs/register.ts` (lines 331-333): after a successful save the hook first raises its debug lines (`for (const outcome of saved.outcomes) await debugLine(...)`) and only then records the save in `lastSaved`. A debug line that throws there sends the hook to its catch handler with a handoff on disk that the memory does not name. The next dispatch of the same compaction may then not be recognised as the same one; the save also looks on disk for a complete file of the same key (`register.ts`: "a complete one was found above"), which may recognise it without the memory. Not run.

## Task

Record the save in `lastSaved` before the debug lines are raised, or show by a test that a throwing debug line cannot leave the memory behind the disk. A comment at the change says why the order matters.

## Acceptance

- [ ] A test has a debug line that throws after a successful save, and the next dispatch of that compaction writes no second file.

## Approval log

- 2026-11-18T14:32:26+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
