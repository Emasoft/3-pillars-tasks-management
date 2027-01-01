---
trdd-id: E5UTGA3X
title: The tasks reading of the handoffs mod can pass its bound of 2 s on this board and then leaves TRDDs out of the handoff
column: complete
status: archived
created: 2026-11-18T13:34:13+0100
updated: 2026-12-27T05:10:30+0100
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

- [x] The reading of a board of this size stays under its bound in a probe under load, or the bound and what it costs are a recorded decision.
- [x] A test of the mod covers the changed reading.

## Approval log

- 2026-11-18T13:34:13+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T05:10:30+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built, tested and tried on this board. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).

## Design answer of the builder (2026-11-18)

From the report of the builder of increment 3 of TRDD-0AL0B4Z0: read in the mods docs and the generated types, nothing built and nothing run. (1) Ranged reads in parallel inside one hook, and a stated limit: not in the docs. The API chapter and the chapter "Limits" give per-call rules only (4 MiB per read, 10 s of a hook's own time); the types of Claude Code 2.1.327 (HookBudget) say the hook's clock stops while a `$` call is in flight, and nothing about calls in flight at once. (2) A listing returns sizes by both sources and modification times by the types only (TRDD-QKTN9DXR). (3) There is no search, glob or index call in `$.fs`; the only way to cut the number of calls is one `$.process.run`. PROPOSED, one change: one process call as a FILTER, then today's head read for its hits only. The call: `git grep --no-index -l -E '^column:[[:space:]]*(verify_assumptions|plan|dispatch|dev|testing|ai_review|human_review)[[:space:]]*$' -- design/tasks`, with the base as its working folder and a timeout; every flag and exit code of it is from the builder's memory, UNVERIFIED. Each hit that is a regular TRDD file of the `$.fs.list` listing gets the ranged head read as today, so a link is never read; a file that is no hit holds no such line and is not in work, so the cap of 500 files does not apply to it (this also answers TRDD-VLYRJJ78). When the call fails, rejects or its output is cut: today's bounded reading with its "partial" line. A LIVE PROBE has to measure, before the change is taken: the time of that call through `$.process.run` inside a session.compact hook on the copy of the board (346 files), in 3 dispatches or more under load, beside the current pattern in the same dispatches; its exit code with no match and with a missing folder; `isStdoutTruncated` for a long list of hits; that the hits include every file the reading of every head finds; untracked and gitignored files, and a base that is no repository; a file with Windows line ends; git absent. NOT DECIDED: the main session has not taken the proposal; the probe comes first (list of TRDD-XHHL29MP).

## Probe of the filter (2026-11-18)

Measured by the probe recorded on TRDD-XHHL29MP (section "Probes owed after increment 3"): the `git grep --no-index` filter took 22 to 39 ms against 247 to 296 ms for the current pattern on a warm copy of 361 entries in the temp folder, under a 1-minute load of 15 to 16, one session and four dispatches, the current pattern through a pasted copy of the mod's functions. Its hits are a superset of the files the head reads find (30 against 29, the extra one planted with a `column:` line in the body), so it can only be a prefilter before today's head read. Exit 1 means both no match and a missing folder, so `$.fs.exists` must come first (the mod already checks it); the pathspec must be relative to the working folder (an absolute one outside it gives 128). Not measured: the external volume, a cold cache, a quiet host, a hit list near the 4 MiB limit, git absent. The decision of the Task (take the filter, batch the reads, or a larger bound) is still open; this measurement favours the filter as a prefilter, with the cut-list line kept.

## Notes

2026-12-26, taken over from TRDD-XHHL29MP and TRDD-VLYRJJ78: two boards of this machine hold 561 files in design/tasks, more than the 500 that the reading takes; the handoff then says that its list is partial. The git grep filter measured on TRDD-XHHL29MP (22 to 39 ms against 247 to 296 ms) finds the cards in work past that cap too.
2026-12-26, decided by the main agent: the filter is taken, because it is about ten times faster in the probe and is the only way that finds a card in work past the cap. One git grep --no-index as a prefilter, then the head read of its hits alone; when git is absent, fails or its answer is cut, the bounded reading of today with its line that the list is partial. For the mods-expert-developer agent after TRDD-SIADVR8L, tests first, together with the comment of TRDD-IQZ5MOOG and TRDD-J29UO1OT.
2026-12-27: built in 95f2fffc and tried on the board of this project by the main agent: the filter names the two cards that trddgrep shows in work, among 154 files. By the report of the builder it took 0.01 to 0.02 s there; when git does not answer, this step waits at most about 4 s. The tests of the mod hold the filter, a card past the cap of 500, and the three ways back to the bounded reading.
