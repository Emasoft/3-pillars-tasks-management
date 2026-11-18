---
trdd-id: E5UTGA3X
title: The tasks reading of the handoffs mod can pass its bound of 2 s on this board and then leaves TRDDs out of the handoff
column: backburner
status: tasked
created: 2026-11-18T13:34:13+0100
updated: 2026-11-18T13:48:10+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T13:34:13+0100
---

# The tasks reading of the handoffs mod can pass its bound of 2 s on this board and then leaves TRDDs out of the handoff

## Issue

From the live probes of TRDD-XHHL29MP (2026-11-18; report `reports_dev/sonnet-worker/20261118_132159+0100-XHHL29MP-chain-probes.md`, read whole by the main session; the three record files `bc-measure-raw/watcher-0{1,2,3}.json` read by the main session itself). The call pattern of `inWorkOf` of `hooks/handoffs/register.ts` (a listing, then one ranged read of 4096 bytes per file, one after the other), repeated by a throwaway plugin inside a real `session.compact` hook on a copy of `design/tasks` (346 files, on the local disk), took 190, 2324 and 1157 ms in three dispatches of one session. The bound `TASKS_MAX_MS` is 2000 ms: in the second dispatch the mod would have stopped at file 316 and left 30 files unread, so its handoff would have said the list is partial and a TRDD in work among the oldest 30 files would be missing. The host had a 1-minute load of 7.6 to 9.9 with other sessions running (lines of the same day on TRDD-XHHL29MP record load averages of 57 to 180 on this machine).

Not shown: the time on the live folder (an external volume), the time on a quiet host, whether the first dispatch was a cold cache. The board grows by tens of files a day, so the margin shrinks.

Related: TRDD-VLYRJJ78 (a TRDD in work past the cap of 500 files is left out), which loses TRDDs for the same reason by another bound.

## Task

1. Decide the change with the builder (the mods-expert-developer agent): reads in parallel batches instead of one after the other; or the files of the columns in work found without reading every file; or a larger bound with the cost for a person's own `/compact` stated. Each is measured with the same probe before it is taken.
2. Whatever is taken keeps the handoff honest: a list that is cut says so.

## Acceptance

- [ ] The reading of a board of this size stays under its bound in a probe under load, or the bound and what it costs are a recorded decision.
- [ ] A test of the mod covers the changed reading.

## Approval log

- 2026-11-18T13:34:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
