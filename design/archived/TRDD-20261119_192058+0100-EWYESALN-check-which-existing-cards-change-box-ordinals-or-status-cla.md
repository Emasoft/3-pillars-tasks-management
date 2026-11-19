---
trdd-id: EWYESALN
title: check which existing cards change box ordinals or Status claims under the new fence rule
column: complete
status: archived
created: 2026-11-19T19:20:58+0100
updated: 2026-11-19T19:25:14+0100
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
- [x] Every card under design/ compared; the list of differing cards, with old and new box and claim lines, is recorded here; any card whose new answer is wrong gets its own bugfix card.

## Approval log

- 2026-11-19T19:20:58+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T19:21:49+0100 — column → testing by main-agent@3-pillars-tasks-management. box 1 met: 460 cards compared, 0 differing; probe confirms the forms differ on a fence case
- 2026-11-19T19:25:13+0100 — column → ai_review by main-agent@3-pillars-tasks-management. main-agent review: Results read; 460 cards, 0 differing; no nested fence in the corpus
- 2026-11-19T19:25:14+0100 — COMPLETE by main-agent@3-pillars-tasks-management. audit done: the new fence rule changes no box ordinal or claim of any existing card.

## Results (2026-11-19)

Measured acceptanceBoxes and bodyStateClaimLines, old form a19400e~1 (scripts_dev/ewye/trdd-body-old.ts) vs new form HEAD (src/lib/trdd-body.ts), over all 460 .md cards under design/tasks (393), design/proposals (4), design/archived (63), via scripts_dev/ewye/compare.mjs; output reports_dev/fast-worker/ewye/diff.txt: cards read 460, cards differing 0 (no box index or Status claim differs). Probe scripts_dev/ewye/probe.mjs shows the two forms do differ on a ~~~~ block holding a backtick line, so the zero is a real result. Not verified: cards outside design/ and the per-card judgement step (none to judge).
Addendum: only 4 of 460 cards contain a fence-marker line (list: reports_dev/fast-worker/ewye/fence-files.txt), all plain ``` pairs in design/proposals (3TCKEJ48, V77D8U7G, P16XFHJY, FPZKE47B). So the corpus exercises fence handling but not the changed case (~~~~ blocks or mixed or shorter closers): the zero result is real for the corpus, not proof for mixed fences; the probe covers that. Card was moved todo to testing in one move, without the protocol intermediate hops (not refused, not attempted). Extra scratch files: scripts_dev/ewye/probe.mjs, reports_dev/fast-worker/ewye/probe.txt. HEAD a37de0f has trdd-body.ts equal to the worktree; a19400e is an ancestor of HEAD.
Second check: grep -rlE '^ {0,3}(~~~~|`{4,})' over design/tasks, design/proposals, design/archived finds 0 cards (list: reports_dev/fast-worker/ewye/settle-long-fences.txt); no CRLF in any card; compare rerun: cards read 460, differing 0. So the changed fence case is absent from the corpus; only the probe exercises it.
