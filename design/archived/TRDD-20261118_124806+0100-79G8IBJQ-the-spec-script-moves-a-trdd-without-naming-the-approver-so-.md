---
trdd-id: 79G8IBJQ
title: The spec script moves a TRDD without naming the approver so a move to a terminal column stops the run
column: complete
status: archived
created: 2026-11-18T12:48:06+0100
updated: 2026-11-18T13:52:17+0100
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

- [x] One move path, shown by a move to a terminal column that succeeds through it.
- [x] The rule for when an approver is required is stated from the tool's own help, or from its source where the help states none (wording widened on 2026-11-18, because the help states none).

## Approval log

- 2026-11-18T12:48:06+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T13:52:17+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes are met: the spec script moves with the approver and a reason, a move to complete went through it (spec 84), and the rule for the approver is written down from the source and compared with the copy of the tool on PATH.

## Work done (2026-11-18)

DONE by the main session. (1) The `@@MOVE` block of `scripts_dev/cards-apply-spec.sh` now takes the reason on the next line and calls `trddgrep move --approver main-agent@3-pillars-tasks-management --reason`, the same call as `scripts_dev/move-cards.sh`, with a comment that says why (`bash -n` exit 0, the changed lines read back). Its first use is the move of TRDD-RUDBD4TC to `complete` in spec 84, the spec that adds this line; box 1 is ticked only after the log of that move is read. (2) THE RULE, read in the source of this repository because the help of `trddgrep move` names `--approver` and does not say when it is required (the help lines of `move`, lines 55 to 65 of the plain help, were read to line 64 when this was written and to their end afterwards; a search of the whole help for "approver", "AID_AUTH" and "harness" finds nothing more): `src/scripts/trddgrep.mjs`, lines 2023 to 2040, resolves an identity for a move that records an approver, which is a move whose target column lives in the archived zone, a move to `refused`, and a move of a proposal to `planned`; any other move resolves one only when `--approver` is given. `src/lib/trdd-identity.ts` (`resolveCliIdentity`, read from line 142 to the end of the file) refuses to default the identity when neither the flag nor `AID_AUTH` is given on a machine whose agent registry has rows. That explains both observations: the move to `dev` recorded no approver and asked for none, the move to `complete` records one. The behaviour does not contradict the help; the help is silent, which has a TRDD of its own, titled "The help of trddgrep move does not say when an approver is required". Read in the source tree. Checked afterwards by the main session: the `trddgrep` on PATH runs the ai-maestro copy (`~/ai-maestro/scripts/trddgrep.mjs`, by its launcher `~/.local/bin/trddgrep`, read whole); lines 1463 to 1480 of that copy are byte-identical to the lines 2023 to 2040 read here, and its `lib/trdd-identity.ts` is byte-identical to `src/lib/trdd-identity.ts` of this repository. So the rule written here is the rule of the tool that refused the move. Box 2 is ticked on the source, since the help states no rule.
BOX 1: the move of TRDD-RUDBD4TC to `complete` went through the `@@MOVE` block of spec 84 (log line `[block 8 move RUDBD4TC complete] exit=0`, read by the main session; the TRDD is in `design/archived` and its Approval log holds the line with the approver and the reason).
