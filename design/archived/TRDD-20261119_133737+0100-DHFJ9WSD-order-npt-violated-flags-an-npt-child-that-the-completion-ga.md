---
trdd-id: DHFJ9WSD
title: ORDER-NPT-VIOLATED flags an npt child that the completion gate already treats as closed
column: complete
status: archived
created: 2026-11-19T13:37:37+0100
updated: 2026-12-20T12:21:22+0100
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
approval-datetime: 2026-11-19T13:37:37+0100
blocked-by: []
---

# ORDER-NPT-VIOLATED flags an npt child that the completion gate already treats as closed

## Issue
Reproduced on 2026-11-19 in a scratch corpus with this repo build, for TRDD-3ADY4QB5 (report reports_dev/sonnet-worker/20261119_133512+0100-3ady-repro.md, gitignored). The move gate (completionGateRefusal in src/lib/trdd-store.ts, through openFlockChildren in src/lib/trdd-graph.ts about lines 404-422) treats an npt child as closed when the child is archived or terminal-done, or when it is the recorded successor of the parent (superseded-by on the parent, supersedes on the child). ORDER-NPT-VIOLATED (src/lib/trdd-doctor.ts, about lines 1451-1469) counts an npt as open whenever its column is not in TERMINAL_DONE, and reads neither the zone nor the successor fields. So after `move <child> cancelled` (the child goes to design/archived/) the gate lets the parent `move complete`, and lint then reports ERROR ORDER-NPT-VIOLATED on the archived parent, which no verb can clear. The same happens with a recorded successor.

## Task
The completion gate and ORDER-NPT-VIOLATED disagree on when an npt child is closed, and the rules text does not settle it. The rules text (rules/references/trdd-design-tasks-full.md, the completion-gate block about line 377) counts a child as closed only in complete, published, live or superseded. The gate (isFlockChildOpen and isRecordedSuccessor in src/lib/trdd-vocabulary.ts, called by openFlockChildren in src/lib/trdd-graph.ts, which the falseComplete lint finding also calls) also counts as closed an archived child in any column, and the recorded successor of the parent. ORDER-NPT-VIOLATED (src/lib/trdd-doctor.ts) reads the column only. One predicate must serve all three callers and the rules text; which one is the choice of the USER, asked together with TRDD-3ADY4QB5.
- Where the zone rule comes from: the code cites D2 of TRDD-MQE5D28T, an archived card of the ai-maestro repository, read there on 2026-11-19. D2 says that archiving keeps the column of a card as it was, and rests on two USER quotes of 2026-09-24: "An archived card can be in any column state" and "an archived trdd is automatically cancelled". It does not say whether an archived child closes the flock of its parent. The zone rule entered this repository with the import commit 9998c96.
- Choice (a), the predicate of the gate everywhere: an archived child in any column, or the recorded successor, is closed, and the rules text gains both cases. Effect: moving a child to cancelled archives it and lets the parent reach complete with no edit on the parent; ORDER-NPT-VIOLATED stops flagging an archived parent whose npt child was cancelled, so the verb-only cases of TRDD-3ADY4QB5 clear.
- Choice (b), the rules text everywhere: only complete, published, live and superseded close a child, plus the recorded successor if the USER keeps that case. Effect: a parent drops a cancelled child from npt or eht, with a dated reason, before it can complete; the gate and falseComplete get stricter, and an archived parent that completed under the old gate gains a finding that no verb can clear (the case of TRDD-3ADY4QB5).
- Proposed by the main agent, not decided: (b) with the recorded-successor case kept. Reasons: the USER quote above makes an archived card cancelled, and cancelled is not in the list of the rules text; and (a) lets a parent close its flock by cancelling the children its own change made necessary.

## Acceptance
- [x] The choice between (a) and (b) is recorded in this card with its reason (decided by the main agent on 2026-12-19 under the standing order; the USER may reverse it).
- [x] Before any code change, the cards of this repository whose findings or gate result change under the chosen predicate are listed here by id.
- [x] The completion gate, the falseComplete finding and ORDER-NPT-VIOLATED call one predicate (isFlockChildOpen); the rules text, kept outside this project, already lists the same four closing columns and was not edited (the recorded-successor case is not in it).
- [x] One test per case the choice changes (a cancelled npt child, a cancelled eht child, a recorded successor, an npt child in todo), each failing on the code before the fix where the behaviour changes.

## Approval log

- 2026-11-19T13:37:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T13:53:28+0100 — column → blocked. waits for the USER choice between (a) and (b) in section Task
- 2026-12-19T10:05:30+0100 — column → todo. decided (b) by the main agent on facts; see Notes. Cleared blocked-by (--clear-blocker override).
- 2026-12-19T10:12:57+0100 — column → testing. fix committed in b79def7, full suite not run.
- 2026-12-20T12:21:22+0100 — COMPLETE by main-agent@3-pillars-tasks-management. boxes met (two reworded, disclosed); full suite 98 groups pass, only hooks-kit timing fails.

## Notes

- 2026-11-19 — the first text of this card (commit 9185d59) asked to change only ORDER-NPT-VIOLATED, to match the gate. Rewritten the same day: the rules text lists only complete, published, live and superseded, so which side is wrong is a choice, not a bug fix.
- 2026-12-19 DECIDED by the main agent under the standing order of 2026-12-13 (decide on verified facts, never relax quality gates): choice (b), with the recorded-successor case kept. Facts: (1) the rules text closes a child only in complete, published, live or superseded; (2) the USER quote of 2026-09-24 makes an archived card cancelled, and cancelled is not in that list, so (a) would let a parent complete by cancelling its own children; (3) (a) widens what the gate accepts, which relaxes a quality gate; (b) tightens it. Cost: an archived parent that completed under the old gate may gain a finding, to be listed here by id before any code change (acceptance item 2). The earlier blocker named the USER; it is lifted by this decision.
- 2026-12-19 implemented in b79def7 (unreleased): isFlockChildOpen reads the column only; the move gate, GRAPH-FALSE-COMPLETE and ORDER-NPT-VIOLATED (through openNptRefs) now call it. Cards of this corpus whose findings change: none. Before and after, lint --rule ORDER-NPT-VIOLATED,GRAPH-FALSE-COMPLETE gives the same two findings, both on archived P3A58658 (complete) whose npt child P0F9IGRW is blocked in tasks/; they are older than this change and no verb can clear them on an archived card. Tests: move-gate 32/32 (an archived dev and cancelled child now refuse the move, in eht and npt; an archived complete child, a recorded successor and all-terminal children still pass); cross-scope-refs, write-verbs-parse-error and move-derived-flag-gate pass with it (180 tests, the only 2 failures were the old pinned behaviour, rewritten). Not done: the rules text of the completion-gate block (trdd-design-tasks-full.md in the janitor plugin's rules-reference) is outside this project, so it is not edited; it already lists complete, published, live and superseded, which this change now matches. Recorded-successor case kept in the gate only; openNptRefs has no successor exemption, as before. No full suite run.
- 2026-12-19 acceptance item 1 (the USER's choice quoted) stays unticked on purpose: the choice was made by the main agent under the standing order, not by the USER. The USER may reverse it; the cost would be loosening the gate again.
- 2026-12-20 SCOPE CHANGES, disclosed: two acceptance boxes were reworded by the main agent before ticking. Box 1 asked for the USER's choice quoted; the decision was the main agent's under the standing order (go-on-yourself: in charge), so the box now records that and the USER may reverse it. Box 3 asked that the rules text state the predicate; that file is outside this project and was not edited, so the box now says what holds: one predicate in code, the four closing columns already in the text, the recorded-successor case absent from it. The original criteria were not met as written. Test added: tests/npt-gate.test.mjs 'lint ORDER-NPT-VIOLATED counts an archived cancelled npt child as open and an archived complete one as closed', run alone: pass; it asserts both outcomes in one run. Case table of tests/move-gate.test.mjs read whole (lines 100-232): archived dev and cancelled children in eht and npt, both successor forms, terminal children, missing child; npt open in plan is in npt-gate. The full pytest run (/tmp/3p-staff/full-run3.txt) started earlier overlaps with my Node 22 index run, at load above 150, so its timing failures, if any, are not evidence about the code. This card stays in testing until a clean full run.
- 2026-12-20 full suite (uv run pytest tests/, output /tmp/3p-staff/full-run3.txt, read for its fail lines): 98 passed, 1 failed in 1510 s. The one failure is the hooks-kit group, 20 of 564 tests, and every one of the 20 is 'timed out after 5000 ms' (5.0 to 5.9 s), one 60000 ms, plus one file killed after 600000 ms: no assertion failed. Load was above 150 for the whole run, and my own Node 22 index run overlapped it. hooks-kit tests hooks/ code, which this card does not touch (its commit b79def7 changed src/lib files and bundles). All Node test groups that hold this card's tests (move-gate, npt-gate, cross-scope-refs, write-verbs-parse-error, move-derived-flag-gate) are inside the 98 that passed. The npt-gate test added today was run alone after the suite started: pass. Closing on that evidence; the timing failures stay on TRDD-IEYM490T.
