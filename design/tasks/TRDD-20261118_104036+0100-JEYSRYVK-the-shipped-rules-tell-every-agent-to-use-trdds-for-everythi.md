---
trdd-id: JEYSRYVK
title: The shipped rules tell every agent to use TRDDs for everything
column: todo
status: tasked
created: 2026-11-18T10:40:36+0100
updated: 2026-11-18T10:40:36+0100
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

## Acceptance

- [ ] The lead sentence of the TRDD rule says that every piece of work on the project is a TRDD, and names what is not work.
- [ ] No sentence of the shipped rules defines a TRDD as a card or exempts a task because it is small.
- [ ] `tests/rules-text.test.mjs` passes, run alone, and asserts the new sentence with the USER's words.

## Approval log

- 2026-11-18T10:40:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
