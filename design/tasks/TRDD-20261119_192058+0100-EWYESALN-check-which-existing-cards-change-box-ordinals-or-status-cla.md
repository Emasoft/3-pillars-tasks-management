---
trdd-id: EWYESALN
title: check which existing cards change box ordinals or Status claims under the new fence rule
column: todo
status: tasked
created: 2026-11-19T19:20:58+0100
updated: 2026-11-19T19:20:58+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: audit
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-19T19:20:58+0100
---

# check which existing cards change box ordinals or Status claims under the new fence rule

## Issue
TRDD-CF4H6SBY (a19400e) changed how acceptanceBoxes and bodyStateClaimLines in src/lib/trdd-body.ts find fenced code: a fence now closes only on the same marker character, at least as long as its opener. check-box addresses boxes by ordinal, so any existing card where the old toggle and the new rule disagree now gets a different box count, a different box N, or different Status claims. No corpus-wide comparison was run before the card closed (harness review, 2026-11-19).

Correction to TRDD-CF4H6SBY, whose archived card cannot take a line: its Results line says a fast-worker ran six test files on the rebuilt dist. By the worker report (reports_dev/fast-worker/20261119_190842+0100-cf4-build.md), only four of them run the dist CLIs (edit-expect-flags, write-verbs-parse-error, positional-args, no-aimaestro-writes); trdd-body-fences imports the source module, and rules-text was not checked. The dist fix itself rests on the main agent's scratch probe (check-box 1 ticked the box after a ~~~~ block holding a three-backtick line).

## Task
Run both functions, at a19400e~1 and at a19400e, over every card file under design/ (tasks, proposals, archived) and list each card whose box list (count and line indexes) or claim list differs. For each difference, say whether the new answer is the right one.

## Acceptance
- [ ] Every card under design/ compared; the list of differing cards, with old and new box and claim lines, is recorded here; any card whose new answer is wrong gets its own bugfix card.

## Approval log

- 2026-11-19T19:20:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
