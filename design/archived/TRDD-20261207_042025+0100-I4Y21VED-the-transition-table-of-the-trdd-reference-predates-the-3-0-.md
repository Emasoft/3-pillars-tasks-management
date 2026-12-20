---
trdd-id: I4Y21VED
title: The transition table of the TRDD reference predates the 3.0.0 columns
column: complete
status: archived
created: 2026-12-07T04:20:25+0100
updated: 2026-12-20T12:52:36+0100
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
approval-datetime: 2026-12-07T04:20:25+0100
last-design-revision: 2026-12-11T14:57:45+0100
---

# The transition table of the TRDD reference predates the 3.0.0 columns

The table under Transitioning a TRDD between columns and the lifecycle paths in rules/references/trdd-design-tasks-full.md go from backburner to todo to design to dispatch. The order of the 22 columns in rules/universal-kanban.md puts approval, design and its two reviews before todo, and verify_assumptions and plan after it. The shipped rules contradict each other, and a session that asks for the legal moves gets the old ones. The Overseer session also asks for one machine-readable table of legal moves: from, to, who may. TRDD-KU91EW63 needs the same table to refuse a skipped column.

## Acceptance

- [x] the reference and rules/universal-kanban.md name one order, and no text of the reference keeps the old one
- [x] one machine-readable table of legal moves is shipped, or the reason not to is recorded here

## Design

- Written by the main agent on 2026-12-11 (G85.3: no expert for this subject). The advisor saw the outline. The main agent read the written text after commit de3561f, together with the turn review, and corrected the exit from failed, the missing-record rule and the citations (G86.3). Draft until the corpus replay is read.
- Source: 3-pillars spec 4.0.0 (ai-maestro checkout, spec file commit a40fdce19), clauses 3P-KAN-04, 05, 06, 07, 08, 09, 18, 20, 21. "Decision" marks an edge with no source.
- Form (decision): the table is one JSON file, src/lib/column-transitions.json, which the tool will import (TRDD-KU91EW63). The same JSON is printed in a fenced block of rules/references/trdd-design-tasks-full.md, because the installer copies only .md files, and a test holds the two equal. No new verb: the refusal message names the legal next columns.
- Order: the lifecycle of 3P-KAN-04 from backburner to complete. After complete the path follows release-via: publish then published; or deploy, live, live_auditing; nothing when absent or none.
- Forward: legal when no required column lies strictly between the current column and the target, so an optional column may be entered or passed. A target that is not on the path of the card is refused. This is the rule the replay ran.
- Optional: design_human_review when min-approval-requirement is none (3P-KAN-18). human_review unless review-requirements includes human-review (3P-KAN-04, old reference table). live_auditing always (3P-KAN-04).
- Optional (decision): backburner and approval when approved is true, because both only mean waiting for approval.
- planned sits ahead of backburner (3P-KAN-20). completed counts as complete (decision).
- Backward: every backward move is legal. 3P-KAN-05 names testing to dev, ai_review to dev, and each design review to design; the rest is a decision, because a backward move claims no work that was not done.
- Entered from any column (decision): blocked, failed, superseded, cancelled. The spec says less: blocked is entered from any working column and needs blocked-by (3P-KAN-06), failed is retryable (3P-KAN-07), superseded is terminal (3P-KAN-08).
- Leaving blocked: to pre-block-column (3P-KAN-06) or earlier (decision). With no pre-block-column, no further than backburner (decision).
- Leaving failed (decision): to pre-fail-column, a new field written on entry into failed, or earlier. With no pre-fail-column, no further than backburner. A fixed ceiling such as dev would let backburner, failed, dev pass every gate with no override.
- Pre-3.0.0 cards (3P-KAN-21): the frontmatter does not say when a card entered its column, so an old card that needs a refused hop uses the override.
- Who may move: left out. 3P-KAN-09 puts it in the ai-maestro overlay, and this plugin reads no ai-maestro state.
- The recorded column is always the last lifecycle column the card held: going between blocked and failed carries it over (decision).
- set and edit refuse to write pre-block-column and pre-fail-column, because rewriting the record would be a skip with no override (decision).
- Known limit: approved, min-approval-requirement, review-requirements and release-via decide which columns are optional, and set can change them. The check reads the card as it is.
- A test pins the column order printed in rules/universal-kanban.md and in the reference to the data file.
- set blocked-by moves a card to blocked by calling advanceColumn (read in setTrddField, src/lib/trdd-store.ts), so the check and the record cover that path. Clearing blocked-by does not change the column.
- Schema, the keys of the JSON: order (list from planned to complete); after_complete (lists keyed by the release-via values publish and deploy); optional (column to condition: true, or a field with equals, or a field with lacks); from_any (blocked, failed, superseded, cancelled); return_to (blocked to pre-block-column, failed to pre-fail-column); missing_record (backburner); aliases (completed to complete).
- Override: --allow-skip needs --reason. It covers a skip, a target off the path, and leaving blocked or failed past the record. It never bypasses the completion, npt or derived-flag gates and does not replace --clear-blocker. The archive verb takes it too.
- Scope: the check stops a hop, not a walk; the order check itself asks for no work, so the columns can still be walked one by one. The older gates still apply and refuse some moves, such as complete with unticked boxes or open child cards. It breaks current behaviour (19 percent of moves between two logged columns, 39 percent if every card started in backburner; see Corpus replay), so the commit that adds it is marked breaking for the changelog.
- 2026-12-11 design review by the advisor asked for the replayed wording of the forward rule, a schema, the override scope, split cards and the scope line; all applied. For verify_assumptions: spot-read the design to todo and verify_assumptions to testing cards of the replay; confirm check-bundles catches a change of the JSON alone; confirm fix never rewrites an existing column (searched, not read).
- Leaving blocked or failed: cancelled and superseded are always allowed; complete and completed follow the record like any forward move. An archive without --as changes no column, so nothing is checked.

## Corpus replay

- 2026-12-11. A worker replayed the column moves logged in 636 cards through these rules (script scripts_dev/p50-replay.mjs, gitignored; its report is under reports_dev/). Frontmatter values are those of today, not of the time of each move.
- 92 of 484 hops between two logged columns are refused. No first move of a card is among the 484. 52 end in complete (from dev 28, todo 16, testing 7, verify_assumptions 1), 13 are todo to dev, 7 are design to todo, 7 leave blocked past the column the replay could reconstruct, 13 are other forward skips.
- Within those 484 the 92 is an upper bound: a move made with no log line, followed by a logged one, counts as a skip. No refused hop was checked against git history.
- By the pair list, no refusal looks like a missing legal edge (judgement of the main agent; the cards behind the pairs were not read).
- No log holds the column a card was created in. If each card started in backburner, 204 of the 270 first logged moves skip (83 straight to complete, 45 to dev; 130 of those 270 cards have no other logged move), and 296 of 754 moves in all are refused. The true share is unknown.
- Today 18 cards are in blocked, each with a pre-block-column, and none is in failed. The missing-record rule therefore strands no card of this corpus.
- Result: the table stays as designed. The cost has two estimates, 19 and 39 percent; neither bounds the true share. At the higher one, passing the override may become routine.
- The LOCAL corpus of this repository has no card in blocked or failed (read 2026-12-11).

## Verification

- 2026-12-11, by a worker; its report is under reports_dev/. The main agent read the report and, for archive, the code.
- JSON import: check-bundles sees a changed JSON file only when one of the four build entries imports it. esbuild needs no flag. tsconfig.json has no resolveJsonModule and no type check was run with such an import.
- fix: read, not run. It never rewrites a real column name; it does re-spell a column value that parses as a timestamp.
- Replay hops: 7 of the 9 design to todo and verify_assumptions to testing hops were read and judged real skips (53GAE0MO is a judgement call). 2 design to todo hops were not found.
- archive: writes only the state asked with --as, from any column, with no order check (trdd-store.ts, finalColumn). It has no --allow-skip flag yet.
- Tests: about 28 existing move or archive calls would be refused by these rules, from reading fixtures; some line numbers are not pinned.
- 2026-12-11, main agent: read the Approval logs of QYWKYZM0 and 1V2Q1SZC. Both go from design to todo within a second with no design review, so both are real skips. So 7 of the 9 hops are checked, one of them (53GAE0MO) by judgement, and 2 were not found.
- 2026-12-11: built in a86fe4d. column-transitions and rules-text tests 16 of 16 pass, run by the main agent; installer 23 of 23 and check-bundles by the worker. ubs: 0 critical, 8 warnings, all in the new test file (sync fs and JSON.parse in a test).
- 2026-12-20 main agent: checked now, not from the old notes. src/lib/column-transitions.json exists (907 bytes, 2026-12-11). tests/column-transitions.test.mjs and tests/rules-text.test.mjs run alone: 16 tests, 16 pass, 0 fail (/tmp/3p-staff/i4y-tests.txt); the card says these pin the fenced JSON to the file and forbid the old backburner-to-todo order in rules/. Both files also passed in full run 3. Boxes 1 and 2 ticked on that. I did not re-read the rules text itself; the pin test is the evidence. Nothing imports the JSON until TRDD-KU91EW63, as the card says.

## Plan

1. Create src/lib/column-transitions.json with exactly: {"order":["planned","backburner","approval","design","design_ai_review","design_human_review","todo","verify_assumptions","plan","dispatch","dev","testing","ai_review","human_review","complete"],"after_complete":{"publish":["publish","published"],"deploy":["deploy","live","live_auditing"]},"optional":{"planned":true,"backburner":{"field":"approved","equals":"true"},"approval":{"field":"approved","equals":"true"},"design_human_review":{"field":"min-approval-requirement","equals":"none"},"human_review":{"field":"review-requirements","lacks":"human-review"},"live_auditing":true},"from_any":["blocked","failed","superseded","cancelled"],"return_to":{"blocked":"pre-block-column","failed":"pre-fail-column"},"missing_record":"backburner","aliases":{"completed":"complete"}}
2. rules/references/universal-kanban-3p300-columns.md: add a section Legal column moves with the rules of ## Design in plain words and the same JSON in a json fence. It says that move does not refuse a skip yet (TRDD-KU91EW63).
3. rules/references/trdd-design-tasks-full.md: rewrite the pipeline chains and the table under Transitioning a TRDD between columns to the 3.0.0 order, keeping each side effect, and point to the new section.
4. New test tests/column-transitions.test.mjs: the fenced JSON equals the file; order plus after_complete matches the chain in rules/universal-kanban.md and the DEFAULT_STATUSES order; no file under rules/ still has backburner followed by todo.
5. Checks: that test, tests/rules-text.test.mjs, check-bundles, ubs on the changed files. Enforcement is not part of this card.
- Plan written by the main agent (G85.3) and reviewed by the advisor on 2026-12-11 (G86.3): not ready to hand out. First the main agent writes the exact rules text, in one home (trdd-design-tasks-full.md if universal-kanban.md points there), with the evaluation rules spelled out; the test compares parsed JSON; consumer notes line 72 and the pending table request join this card. Nothing imports the JSON until TRDD-KU91EW63.
- 2026-12-11: exact rules text written by the main agent (draft in design_dev/I4Y21VED/). It replaces steps 2 and 3: the table goes in trdd-design-tasks-full.md, and universal-kanban.md points there, because the file it named holds no table. The test compares the parsed fence with the JSON file and pins every key.

## Approval log

- 2026-12-07T04:20:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T14:42:18+0100 — column → design. Design of the transition table starts; TRDD-KU91EW63 waits on it.
- 2026-12-11T14:54:22+0100 — column → design_ai_review. Design written, corpus replay read; review starts.
- 2026-12-11T14:57:40+0100 — column → design. Advisor design review asked for revisions.
- 2026-12-11T14:58:03+0100 — column → design_ai_review. Revisions from the advisor review applied.
- 2026-12-11T14:58:44+0100 — column → todo. Design reviewed by the advisor, revisions applied and read back by the main agent; design_human_review is optional here.
- 2026-12-11T14:58:48+0100 — column → verify_assumptions. Three open assumptions listed in the design go to a worker.
- 2026-12-11T15:34:38+0100 — column → plan. Assumptions checked and recorded.
- 2026-12-11T15:52:10+0100 — column → dispatch. Rules text and plan complete.
- 2026-12-11T15:52:12+0100 — column → dev. Handed to a worker.
- 2026-12-11T16:14:16+0100 — column → testing. Built in a86fe4d; tests pass.
- 2026-12-20T12:52:36+0100 — COMPLETE by main-agent@3-pillars-tasks-management. both boxes met: table file shipped, pinning tests 16 of 16 pass now and in run 3.
