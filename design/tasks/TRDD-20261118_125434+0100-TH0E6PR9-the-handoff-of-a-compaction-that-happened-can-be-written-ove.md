---
trdd-id: TH0E6PR9
title: The handoff of a compaction that happened can be written over after a failed save while an older handoff is pending
column: backburner
status: tasked
created: 2026-11-18T12:54:34+0100
updated: 2026-11-18T12:54:34+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:34+0100
---

# The handoff of a compaction that happened can be written over after a failed save while an older handoff is pending

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 4), not run. The wiring keeps, per session and in the memory of the module, the handoff saved last and whether its compaction was refused further down (`lastSaved` in `hooks/handoffs/register.ts`). When a dispatch whose save FAILS goes through (a trigger other than `manual`), the memory still names the older file as pending; the next compaction of the session then writes into that older file. Whether the older file belonged to a compaction that did happen in between decides whether something is lost. Also: the memory is gone after a reload of the plugin, after which a pending compaction gets one extra file.

The rule "one handoff file per pending compaction" is a default of the main session that the USER has not ruled on (open point on TRDD-0AL0B4Z0); this TRDD is about its failure path only.

## Task

1. Write the sequence as a test in `hooks/tests/handoffs.test.ts` (a refused compaction, then a dispatch whose write fails and that goes through, then another compaction) and state what is on disk after it.
2. If a handoff of a compaction that happened is written over, clear the pending mark when a dispatch goes through without a save, with a comment that says why.

## Acceptance

- [ ] The test exists and shows the outcome of the sequence.
- [ ] No handoff of a compaction that happened is written over in that sequence.

## Approval log

- 2026-11-18T12:54:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
