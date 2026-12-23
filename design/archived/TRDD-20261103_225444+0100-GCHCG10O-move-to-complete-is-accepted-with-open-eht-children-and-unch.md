---
trdd-id: GCHCG10O
title: move to complete is accepted with open eht children and unchecked boxes and only lint catches it
column: complete
status: archived
created: 2026-11-03T22:54:44+0100
updated: 2026-12-03T12:02:11+0100
current-owner: user
created-by: user
task-type: bugfix
min-approval-requirement: none
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: user
approval-datetime: 2026-11-03T22:54:44+0100
implementation-commits: [9ad0aa8, 1a36f67]
blocked-by: []
pre-block-column: 
---

# move to complete is accepted with open eht children and unchecked boxes and only lint catches it

## Approval log

- 2026-11-03T22:54:44+0100 — MANDATE issued by user (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-03T23:03:30+0100 — column → approval. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → design. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → design_ai_review. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → design_human_review. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → todo. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → verify_assumptions. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → plan. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → dispatch. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:03:30+0100 — column → dev. USER directive 2026-11-03: fix all the tools issues
- 2026-11-03T23:17:45+0100 — column → testing. 9ad0aa8: 139/139 tests, type-check 27 baseline
- 2026-11-04T01:22:00+0100 — column → ai_review. 1a36f67: last box met; 196/196 tests, typecheck 27 baseline
- 2026-11-04T01:37:06+0100 — column → blocked. 1a36f67 regression on LOCAL-to-PROJECT refs; held until TRDD-PFLTAJEM lands (review of d3f1b39)
- 2026-11-04T01:42:34+0100 — column → ai_review. blocker released: PFLTAJEM recorded b954175 (probe printed 1) Cleared blocked-by (--clear-blocker override).
- 2026-11-04T01:48:01+0100 — column → human_review. AI review done: 1a36f67 reviewed, its LOCAL-to-PROJECT regression fixed by TRDD-PFLTAJEM b954175; waiting for the USER
- 2026-12-03T12:02:11+0100 — COMPLETE by main-agent@3-pillars-tasks-management. archived as complete (from column human_review).

## Finding

Measured 2026-11-03 at 1015439 on a scratch copy of this corpus (repository untouched): trddgrep move WADR21A3 complete --reason probe, with no --approver, exits 0 straight from dev while eht [4A7C2Z8B, 6FV4PY3I] are open and acceptance boxes are unticked. lint afterwards reports GRAPH-FALSE-COMPLETE (open children) and the unchecked-box false completion, both ERROR. TRDD rule 9 says a parent cannot reach complete until every EHT is terminal; here the write verb accepts it and only the post-hoc lint objects (write verbs do not call lintCorpus). It also skipped testing, ai_review and human_review; whether a skip is legal depends on the transition matrix. Not a duplicate: ai-maestro TRDD-2JGN9GC8 is about the lint successor mechanism, not a move refusal.

## Done when

- [x] move refuses (exit 2, card untouched) a move into a completion-claiming column (complete, completed, published, live) while an npt or eht child is open, naming the children; or the decision that lint/validate is the only gate is recorded against rule 9
- [x] the refusal uses the same predicate as lint (the falseComplete check in trdd-graph.ts, isFlockChildOpen and isRecordedSuccessor in trdd-vocabulary.ts), no second implementation
- [x] move refuses the same while acceptance boxes are unticked, or the decision not to is recorded
- [x] the column-skip question is settled against the transition matrix and pinned
- [x] tests with mutations
Scope set by the orchestrator 2026-11-03 (binding on any respawn): the npt/eht gate and the box gate apply ONLY to moves into complete, completed, published or live; moves into human_review or any work column with open boxes or open children keep working. Column skips: measure the transition matrix and refuse a skip only if the matrix forbids it; never refuse a move the matrix allows (for example into superseded). Tests show that an archived child and a recorded successor do not block the move to complete. The worker fix is in progress (src/lib/trdd-graph.ts and others dirty); do not commit or revert those files before its report and a full build, test and type-check run.
Column skips: there is no column transition matrix in src (worker measurement), so dev -> complete stays legal once the flock and checklist gates pass; a test pins it (tests/move-gate.test.mjs). 9ad0aa8: 139/139 tests, type-check 27 baseline (orchestrator run).
- [x] a move into a completion-claiming column with a dangling npt or eht id (lint childMissing) is refused too, or the reason it stays lint-only is recorded
Review 2026-11-03: the lock holds across the new await (withJsonLock awaits fn inside try/finally, json-io.ts ~267-272, orchestrator read); the only open card with no checklist is the ledger 49Y8BPHD, which therefore cannot reach complete until it has one.
1a36f67 (2026-11-04): move refuses a completion-claiming move while an npt or eht ref resolves to no card; the predicate missingFlockChildren (trdd-graph.ts) is shared with lint childMissing, and a v1 derived-task slug stays exempt. Orchestrator run: build ok, 196/196 tests, typecheck 27 baseline.
Known limits (review of 1a36f67, 2026-11-04): a dangling parent-trdd ref (lint childMissing at trdd-graph.ts ~450) is not gated by move; a ref from a LOCAL card to a PROJECT card is carded as TRDD-PFLTAJEM; adding a dangling ref with set or edit after the move is refused only because move to complete archives the card and archived writes are refused (? INFERRED from trdd-store.ts ~1204, not traced).
