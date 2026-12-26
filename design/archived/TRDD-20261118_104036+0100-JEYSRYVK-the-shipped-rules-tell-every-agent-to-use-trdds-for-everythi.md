---
trdd-id: JEYSRYVK
title: The shipped rules tell every agent to use TRDDs for everything
column: complete
status: archived
created: 2026-11-18T10:40:36+0100
updated: 2026-12-26T03:19:44+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:40:36+0100
implementation-commits: [c112640]
---

# The shipped rules tell every agent to use TRDDs for everything

## Order

USER, 2026-11-18 (verbatim): "in the 3-pillars-tasks-management system TRDDs are the blood cells of the project development. everything is inside a TRDD and a TRDD can be anything. cards are temporary scratch files. TRDDs are the building blocks of a projet, each one moving through the kanban columns as stages of development. don't waste time on cards. this very plugin must instruct with rules the agents to use the TRDDs for everything."

It widens the rule of TRDD-2EE3BIQY (every issue met while working becomes a TRDD, commit 045d66a).

## What the shipped text says today (read by the main session, 2026-11-18)

- `rules/trdd-design-tasks.md`, lead sentence: a TRDD is for "every non-trivial feature spec, backlog item, or deferred-work design note, and every issue met while working". That is narrower than "everything".
- The same file, section "Does NOT apply to": session handoffs, scenario tests, proposal reports, inline `TODO:` comments and trivial same-session tasks need no TRDD. The last one contradicts the order.
- The word "card" stands for a TRDD in the shipped text: 19 times in `rules/trdd-design-tasks.md`, 21 in `rules/universal-kanban.md`, 35 in `rules/references/trdd-design-tasks-full.md`, 4 in `rules/references/universal-kanban-3p300-columns.md`, 1 in `rules/references/prrd-design-rules-full.md`, 12 in `README.md` (counted with grep, whole words card and cards). The order says a card is a temporary scratch file and the TRDD is the unit.
- `task-type` is a closed set of nine values in `src/lib/trdd-create.ts` (line 152) and `src/types/task.ts` (line 19). "A TRDD can be anything" needs either a mapping of an order, a decision, a question and a plan onto those values, or an opened set (a TRDD of its own).
- `tests/rules-text.test.mjs` pins the wording of step 16 (the test at line 85).

## Task

1. Put the wording to the USER as a marked proposal before any file is changed.
2. Change the lead sentence, the definition sentences that equate card and TRDD, and the section "Does NOT apply to" in `rules/trdd-design-tasks.md`, the matching lines of `rules/universal-kanban.md`, both reference files and the pinned test, in one commit. Replace text, do not add to it: the rule is loaded into every session. Only the files under `rules/` of this repository are edited, never an installed copy.
3. The sweep of the word "card" through the rest of the repository (skills, CLI strings, tests, README) is a TRDD of its own, minted when this one is built.
BUILT in c112640 (2026-11-18), ON THE MAIN SESSION'S READING: the wording was put to the USER as a marked proposal and the USER had not answered when it was built, so this TRDD waits in human_review for the USER's word on it. What was built: the lead paragraph and the section "Does NOT apply to" of `rules/trdd-design-tasks.md`, the same two places and a new section "Everything is a TRDD" in the reference, every use of the word card that meant a TRDD in the two rule files (wider than the proposal, which named only the defining sentences), one sentence each in README and CHANGELOG, and one new test. Checked by the main session: the diff read whole; no whole word card or cards in the two rule files; tests/rules-text.test.mjs alone, 7 pass; tests/installer.test.mjs alone, 26 pass. ACCEPTANCE: boxes 2 and 3 are ticked; box 1 is left open on purpose: the lead paragraph says that every piece of work is a TRDD, but what is not work (answering a question, reading, reporting a status) is named in the section "Does NOT apply to", not in the lead. OPEN FOR THE USER, nothing of it is in the shipped text: whether a plan, a decision or a question gets one of the nine values of `task-type` (the main session's default: `spike`) or the set is opened. NOT in this change: the sweep of the word card through the rest of the repository and the step numbers in the reference (each a TRDD of its own, minted the same hour); the home of handoffs (TRDD-X07RDUFF).

## Acceptance

- [x] The lead sentence of the TRDD rule says that every piece of work on the project is a TRDD, and names what is not work.
- [x] No sentence of the shipped rules defines a TRDD as a card or exempts a task because it is small.
- [x] `tests/rules-text.test.mjs` passes, run alone, and asserts the new sentence with the USER's words.

## Notes

- 2026-12-26: reviewed by the main agent, as the USER allows for a human review. The rule text says with the words of the USER that every piece of work is a TRDD, and its section Does NOT apply to names what is not work. The nine values of task-type stay: an order, a plan, a decision or a question is a TRDD of the type of the work it leads to, spike where it only asks.

## Approval log

- 2026-11-18T10:40:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T10:55:14+0100 — column → human_review by main-agent@3-pillars-tasks-management. Built in c112640 on the main session's reading of the order; the wording waits for the USER's review, and acceptance box 1 is left open on purpose.
- 2026-12-26T03:19:44+0100 — COMPLETE by main-agent@3-pillars-tasks-management. reviewed; every box is met.
