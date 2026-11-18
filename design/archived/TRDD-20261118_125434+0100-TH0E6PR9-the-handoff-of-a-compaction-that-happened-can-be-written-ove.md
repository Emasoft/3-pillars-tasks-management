---
trdd-id: TH0E6PR9
title: The handoff of a compaction that happened can be written over after a failed save while an older handoff is pending
column: complete
status: archived
created: 2026-11-18T12:54:34+0100
updated: 2026-11-18T14:41:01+0100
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
implementation-commits: [ef5ce18]
---

# The handoff of a compaction that happened can be written over after a failed save while an older handoff is pending

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 4), not run. The wiring keeps, per session and in the memory of the module, the handoff saved last and whether its compaction was refused further down (`lastSaved` in `hooks/handoffs/register.ts`). When a dispatch whose save FAILS goes through (a trigger other than `manual`), the memory still names the older file as pending; the next compaction of the session then writes into that older file. Whether the older file belonged to a compaction that did happen in between decides whether something is lost. Also: the memory is gone after a reload of the plugin, after which a pending compaction gets one extra file.

The rule "one handoff file per pending compaction" is a default of the main session that the USER has not ruled on (open point on TRDD-0AL0B4Z0); this TRDD is about its failure path only.

## Task

1. Write the sequence as a test in `hooks/tests/handoffs.test.ts` (a refused compaction, then a dispatch whose write fails and that goes through, then another compaction) and state what is on disk after it.
2. If a handoff of a compaction that happened is written over, clear the pending mark when a dispatch goes through without a save, with a comment that says why.

## Acceptance

- [x] The test exists and shows the outcome of the sequence.
- [x] No handoff of a compaction that happened is written over in that sequence.

## Approval log

- 2026-11-18T12:54:34+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T14:41:01+0100 — COMPLETE by main-agent@3-pillars-tasks-management. Both boxes are met by commit ef5ce18: the sequence is a test, and no handoff of a compaction that happened is written over in it (34 pass, 0 fail on the committed tree). What it does not cover is TRDD-N1AFK0HX and TRDD-LJCSHLPO..

## Work done (2026-11-18)

DONE in commit ef5ce18 (increment 3 of TRDD-0AL0B4Z0, built by the mods-expert-developer agent, verified by the main session). The sequence is a test of `hooks/tests/handoffs.test.ts` ("a dispatch that goes through without a save ends the pending compaction..."). OUTCOME ON THE OLD WIRING, by the builder's run and not rerun by the main session: red, one file on disk where two were expected; the file of dispatch 1 was written again at dispatch 3, so the handoff of the compaction that went through at dispatch 2 was written over. FIX: `afterUnsavedDispatch` in `hooks/handoffs/logic.ts`; the branch of a failed save in `hooks/handoffs/register.ts` clears the pending mark when the compaction went through and leaves it when it was refused further down; the session id is read before `next(e)`, so nothing after `next(e)` can fail. ON DISK AFTER THE SEQUENCE NOW, asserted by the test: two files, the first byte-equal to what dispatch 1 wrote, the second with its own key, written once. A second test pins that a dispatch without a save that did NOT go through leaves the compaction pending. Run by the main session on the committed tree: `handoffs.test.ts` 34 pass 0 fail, `handoffs-logic.test.ts` 65 pass 0 fail. Mutants by the builder's report: the clearing removed is red in the sequence test; the mark cleared also when refused below is red in the pending test and in the rules test. NOT COVERED, each with its own TRDD: three more paths that pass a compaction on with the mark left (TRDD-N1AFK0HX); two debug lines for one dispatch when the session id cannot be read (TRDD-LJCSHLPO). The part of the issue about the memory being gone after a reload of the plugin (one extra file) is unchanged; it was not in the acceptance. Nothing ran live.
