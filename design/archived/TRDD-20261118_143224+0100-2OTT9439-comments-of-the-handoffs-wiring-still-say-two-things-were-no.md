---
trdd-id: 2OTT9439
title: Comments of the handoffs wiring still say two things were not shown by a run after runs showed them
column: complete
status: archived
created: 2026-11-18T14:32:24+0100
updated: 2026-11-18T17:43:27+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T14:32:24+0100
implementation-commits: [062b68a]
---

# Comments of the handoffs wiring still say two things were not shown by a run after runs showed them

## Issue

From the report of the builder of TRDD-0AL0B4Z0 increment 3 (issues 1 and 2). TRDD-XHHL29MP recorded runs (2026-11-18, Claude Code 2.1.327, throwaway plugins) in which (a) `next(e)` resolved to a skip when a mod further down or a classic PreCompact hook refused a manual /compact, and (b) a ranged `$.fs.read` answered inside a hook (ASCII only). Increment 3 rewrote the one comment over `compactionRefused` in `hooks/handoffs/logic.ts`. These still say "read in the types, not shown by a run": `hooks/handoffs/register.ts` near line 337 (read by the main session: "That next(e) resolves to a skip then is READ in the types and not shown by a run"), and by the builder's report also `register.ts` lines 15 and 119 and `hooks/tests/handoffs.test.ts` lines 644-645.

## Task

Reword each of those comments to what the runs of TRDD-XHHL29MP showed and what they did not (the reverse order of two mods, an automatic trigger with a block, a block through a JSON decision, a ranged read of text that is not ASCII), as the comment over `compactionRefused` now does. No change of behaviour. The builder of mod code is the mods-expert-developer agent.

## Acceptance

- [x] No comment of the handoffs mod or its tests says "not shown by a run" for a thing a recorded run showed.

## Approval log

- 2026-11-18T14:32:24+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T17:43:27+0100 — COMPLETE by main-agent@3-pillars-tasks-management. the comments are reworded in 062b68a and the main session swept them.

## Result (2026-11-18)

Reworded in 062b68a (increment 4 of TRDD-0AL0B4Z0): the header of `hooks/handoffs/register.ts`, the ranged read, the skip from further down, and the matching comment of `hooks/tests/handoffs.test.ts` now say what the probes of TRDD-XHHL29MP showed (a skip as an object whose only key is `skip`, for a manual /compact refused by a later mod or a classic PreCompact hook that exits 2; a ranged read of an ASCII file) and what they did not. Checked by the main session after the commit: `grep -n -i -E 'not shown by a run|read in the (generated )?types|not seen'` over `hooks/handoffs/*.ts` and `hooks/tests/handoffs*.ts` leaves 9 hits, and each names a thing TRDD-XHHL29MP lists as not seen (a precompute, a subagent's compaction, a write that fails, the reverse order of two mods, an automatic trigger, a JSON decision, git exit codes through `$.process.run`, and two that are about a card's column, not a run).
