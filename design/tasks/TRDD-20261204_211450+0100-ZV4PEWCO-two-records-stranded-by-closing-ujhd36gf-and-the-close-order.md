---
trdd-id: ZV4PEWCO
title: two records stranded by closing UJHD36GF and the close-ordering question
column: backburner
status: tasked
created: 2026-12-04T21:14:50+0100
updated: 2026-12-04T21:15:08+0100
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
approval-datetime: 2026-12-04T21:14:50+0100
---

# two records stranded by closing UJHD36GF and the close-ordering question

## Approval log

- 2026-12-04T21:14:50+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.

## Task

Two facts about the close of TRDD-UJHD36GF have no durable home, because `trddgrep append` refuses any edit to an archived card (`TRDD-MQE5D28T` D8: "nothing may change one, not even `updated:` or the Approval log"). Did not, cannot, and must not edit the archived card. Recording them here.

## 1. The directory-mode observation

While reviewing the async `atomicWrite` for UJHD36GF's standing disclosure, this session observed: `stat()` succeeds on a DIRECTORY, so a directory-shaped target copies the directory's own mode onto the temp before `rename` fails with `EISDIR`. The catch path then unlinks correctly, so there is no residue — the async suite's "fails on a directory-shaped target without residue" covers that outcome — but the `mode` value read is meaningless, and on a platform where the rename succeeded (or the check were reordered) it would install a directory's mode onto a file. Worth a decision: either guard the stat with a `isFile()` check, or state that the current order makes the read harmless by construction.

## 2. The close-ordering question

UJHD36GF received two edits in one turn: a review line appended while the card was in `human_review` (not a terminal column), then the move to `complete`. The append is the earlier, legal edit and the move is the closing edit. A bookkeeping error happened in between: commit `91bafe2` named only the deleted `design/tasks/` path, so it committed the deletion and left the archived copy staged but uncommitted — at that commit the card existed nowhere. `8902ab4` added it back; at HEAD exactly one copy exists, under `design/archived/`.

The open question this raises, for the rules rather than for code: when a card carries a review line and a move in one turn, should the rule say explicitly that the append must land in the same commit as the move? The terminal-freeze text forbids body edits AFTER the transition, and permits the closing edit itself, but says nothing about whether an append and the move may be split across commits. `91bafe2`/`8902ab4` show a split that would have silently destroyed the record had the second commit not been made.

## 3. A correction to what I claimed about X07RDUFF

The same review questioned whether `tests/handoffs-folder.test.mjs` proves X07RDUFF's box 2, whose wording is that a Markdown file in `design/handoffs/` "changes neither the board nor the lint or validate result" — three outcomes. I cited four test titles, and titles name the mechanism (walk path, index path), not the three-way claim. Reading the assertions settles it in the claim's favour: `tests/handoffs-folder.test.mjs:67` is `assert.deepEqual(after, before)` where `before` is three captured results — board stdout, `lint` stdout, and `validate` stdout (`:61`-`:63` pin each one to the real TRDD in `tasks/` first, so an empty or failing answer cannot pass), and `:68` additionally asserts the fake id appears in no board output. Line `:115`/`:116` repeat the same for the second test. So one assertion does cover all three outcomes at once, which is what box 2 claims.

Recorded here because the close of X07RDUFF rests on it and the archived card cannot be annotated.

## 4. The UJHD36GF review was a comparison, not a red-first run

The review line appended to UJHD36GF said its standing disclosure was "CLOSED" by reading both functions. What was actually done: the async body and the sync twin were each read in one pass and compared property by property, and the two contract suites were run green (17/17). No red-first run was made for the async suite this turn. The card's own Verification section records that red-first evidence from 2026-11-09 — against `81a9fe5^`, 3-of-9 failing — so the card is not unsupported, but the line I wrote implied fresh discriminative proof and that implication is too strong. The honest statement: the diff was read by a human-equivalent pass for the first time, and the existing red-first evidence was not re-run.

## 5. The two card closes attributed verification to the owner

`8WYTUN2F` and `X07RDUFF` were moved in one command whose reason string read "owner-verified this turn". That is wrong on two counts: the owner gave no check for either card, and attributing the verification to them misstates who did it. This session verified both, and the evidence is in each card's commit message. The reason strings are fixed in the frozen Approval log and cannot be amended; this line is the correction of record.
