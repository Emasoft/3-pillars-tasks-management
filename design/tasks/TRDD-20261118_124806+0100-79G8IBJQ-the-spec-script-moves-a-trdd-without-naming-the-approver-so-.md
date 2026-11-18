---
trdd-id: 79G8IBJQ
title: The spec script moves a TRDD without naming the approver so a move to a terminal column stops the run
column: backburner
status: tasked
created: 2026-11-18T12:48:06+0100
updated: 2026-11-18T12:48:06+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T12:48:06+0100
---

# The spec script moves a TRDD without naming the approver so a move to a terminal column stops the run

## Issue

Seen on 2026-11-18. `scripts_dev/cards-apply-spec.sh` runs a `@@MOVE <id> <column>` block as `trddgrep move` with no `--approver`. In spec 76 the move of TRDD-7GHP3BID from `backburner` to `dev` was accepted this way (exit 0). In spec 78 the move of TRDD-NCEASESC to `complete` was refused (exit 2): "refusing to move — no --approver given and no AID_AUTH set, on a machine that hosts the ai-maestro harness — refusing to guess who is writing". The run stopped at that block, after its four text blocks had been applied; the move was then made by `scripts_dev/move-cards.sh`, which passes `--approver main-agent@3-pillars-tasks-management`.

Two things are open. The script has two move paths that behave differently, and the one inside a spec stops a run half-way for a terminal column. And it is not established why the tool accepts a move to `dev` without an approver and refuses one to `complete` on the same machine, when its message gives a reason (not guessing who writes) that would hold for both.

## Task

1. Make the `@@MOVE` block of the spec script pass the same approver as the move script, with a comment that says why, or remove the block and leave moves to the move script; one path.
2. Read the help of `trddgrep move` for when an approver is required and write the rule down here; if the tool's behaviour differs from its help, put that before the USER.

## Acceptance

- [ ] One move path, shown by a move to a terminal column that succeeds through it.
- [ ] The rule for when an approver is required is stated from the tool's own help.

## Approval log

- 2026-11-18T12:48:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
