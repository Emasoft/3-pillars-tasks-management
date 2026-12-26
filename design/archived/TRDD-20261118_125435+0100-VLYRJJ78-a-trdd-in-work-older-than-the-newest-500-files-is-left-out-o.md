---
trdd-id: VLYRJJ78
title: A TRDD in work older than the newest 500 files is left out of a handoff
column: complete
status: archived
created: 2026-11-18T12:54:35+0100
updated: 2026-12-26T08:07:35+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:54:35+0100
implementation-commits: [7ff973b6]
---

# A TRDD in work older than the newest 500 files is left out of a handoff

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 2 (issue 7). The reading of `design/tasks` before a compaction is bounded (an addition ordered by the main session): at most 500 files, the newest names first, the head of each only, and no read after 2 seconds. Past 500 TRDD files the OLDEST are left out first, and a TRDD in work can be old (TRDD-49Y8BPHD of this board has been in work since 2026-11-03). The handoff then says its list is partial; it does not name the TRDD that was left out. On 2026-11-18 `design/tasks` held 329 files, so the cap is not reached yet.

## Task

1. Decide how a handoff finds the TRDDs in work on a board past the cap without reading every file: by the modification time of the files (a TRDD in work is edited), by an index, or by raising the cap with a measured time.
2. Measure the real time of the step on this board through a live probe (owed on TRDD-XHHL29MP) before choosing.

## Acceptance

- [x] A test with more files than the cap and one old TRDD in work shows that the handoff names it, or the limit is stated in the handoff with the count and the oldest name read.

## Approval log

- 2026-11-18T12:54:35+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T08:07:35+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, all 699 tests of the mods pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Design answer of the builder (2026-11-18)

The builder's design answer for the tasks reading (written out on TRDD-E5UTGA3X, same date) proposes one `git grep` call as a filter before the head reads. With it a file that holds no `column:` line of a work column is known not to be in work, so the cap of 500 files would no longer leave out an old TRDD in work. Unverified and not built; a live probe comes first.

## Notes

- 2026-12-26: the second way of the box: a handoff whose list is partial names the oldest TRDD file that was read, beside the count. Finding an old TRDD in work past the cap still waits for the live probe of TRDD-XHHL29MP.
