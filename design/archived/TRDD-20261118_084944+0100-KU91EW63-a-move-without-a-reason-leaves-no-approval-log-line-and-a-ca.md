---
trdd-id: KU91EW63
title: A move without a reason leaves no Approval log line and a card can skip columns
column: complete
status: archived
created: 2026-11-18T08:49:44+0100
updated: 2026-12-25T12:47:24+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: bugfix
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T08:49:44+0100
blocked-by: []
---

# A move without a reason leaves no Approval log line and a card can skip columns

## Issue

On 2026-11-18 `trddgrep move` took TRDD-4CMN5E0B from `design` straight to `dev` in one call, past the design reviews, `todo`, `verify_assumptions`, `plan` and `dispatch`, and wrote no line in the Approval log because no reason was given. The same day TRDD-4JWNJQEE went `dev`, `testing`, `ai_review`, `human_review` in three calls with no log line. The lines were written by hand afterwards. The tool that ran was the one on PATH, which is another implementation than this plugin's bundle; this plugin's own `move` was not tried.
A case by the main session itself, 2026-11-18: TRDD-2EE3BIQY was moved from `design` to `human_review` in one move with a reason, and the tool accepted it (exit 0), although the columns between the two were not walked.
- 2026-12-07, main agent, on a scratch card: the move of this plugin, 0.2.4 release and working branch alike, accepted todo to complete, backburner to todo, backburner to dev, design to dev and dev to todo in one call each, exit 0. What this line said of the log was wrong, see 2026-12-24 below. Issue 50 of this repository.
- 2026-12-24, main agent, one scratch card with the 0.2.4 release and with the build of 0.3.0: todo to dev without a reason and without an approver changed the column, exit 0, and wrote no line in the Approval log. The line of 2026-12-07 said that every move is logged; that was wrong. Both defects of this card are in this plugin. Issue 50 has the correction.

## Task

Check what this plugin's `trddgrep move` does in both cases, compare it with the transition table of the shipped rule, and either refuse a hop the table does not allow or record every move in the Approval log with or without a reason.

## Acceptance

- [x] Every move leaves a log line, and a hop outside the transition table is refused or needs an explicit override; tests hold both.

## Notes

- 2026-12-09 main agent: GitHub issue 50 (Emasoft/3-pillars-tasks-management) tracks this card: move accepts a hop that skips lifecycle columns, and no machine-readable table of legal transitions exists. Not yet tested on the plugin build by the main agent; close the issue after that test and a push.
- 2026-12-11 main agent: correction to the 2026-12-09 line above: the plugin build was tested on 2026-12-07 (see ## Issue), so only the push is still open for closing issue 50.
2026-12-13 decision by the main agent: backward moves stay legal, as rule 5 of the shipped table (TRDD-I4Y21VED) says. This overrides the earlier listing of dev to todo as a defect on this card.
- 2026-12-24 main agent: built in a clone, for the release after 0.3.0. 16 new tests passed before the last two edits; they and the 15 adapted test files have to run once the release of 0.3.0 is out, and the scan of the changed files has to finish: it ran into its limit twice on the loaded machine.
## Design

- Written by the main agent on 2026-12-11. The table it enforces is designed on TRDD-I4Y21VED.
- One pure refusal function in src/lib/trdd-store.ts beside completionGateRefusal and nptGateRefusal, run after them so their messages stay. Called by advanceColumn and archiveTrdd. promoteTrdd and refuseTrdd write one fixed column from proposals/, so they get no check (decision).
- A refused move exits non-zero, writes nothing and names the skipped columns. Override: --allow-skip with a mandatory --reason; the Approval log line names the skipped columns.
- Tests: flip the PIN test at tests/move-gate.test.mjs:178-182; other tests that skip columns walk them or pass --allow-skip. Add a log-line test for a move without --reason if none exists.
- Docs: the help text, and docs/trddgrep-contract-notes-for-consumers.md lines 42, 72 and 78.
- Read before the code brief: whether fixCorpus rewrites an existing column; validateTrddFieldEdits; the archive verb; the test files the research report lists as not read, among them rules-text.test.mjs and janitor-contracts.test.mjs.
- advanceColumn writes pre-fail-column on entry into failed; set and edit refuse that field and pre-block-column (TRDD-I4Y21VED).
- Split 2026-12-11 after the design review: writing pre-fail-column and its carry-over is TRDD-FMHX7E2W, and refusing set and edit on the record fields is TRDD-DOS2IZ6H. Both come first, so no intermediate state has a bypass. This card keeps the skip refusal and the override, with the scope stated on TRDD-I4Y21VED.
- 2026-12-11: refusing is the choice of the main agent. Issue 50 accepts either a refusal (or an override) or a rule that says a skip is allowed. Choosing to warn only would mean rewriting the acceptance box of this card.
- Warn only would also need the shipped rules to say a skip is allowed (the second outcome issue 50 accepts) and the design on TRDD-I4Y21VED revised, not only a new acceptance box. Refusal does not force work either; it makes a skip deliberate and logged. The archive verb needs --allow-skip added to its parser.

## Evidence

- 2026-12-25: move and archive follow the transition table of the shipped rules; every move writes a line in the Approval log. tests/column-order.test.mjs has 17 tests. A first run of all 54 test files that move or archive TRDDs failed in 12 of 924 tests, all of them test TRDDs that jumped over columns themselves; they start one legal step before now. The whole suite then passed on Linux and macOS (pull request 71). The rule stopped the main agent twice on the same day when it tried to walk a TRDD over three columns at once.
- 2026-12-25, tried by hand on scratch TRDDs with the build of the release branch: every hop reported in issue 50 is refused with exit 2, keeps its column and names the skipped columns (todo to complete, with a finished checklist; backburner to todo and to dev; design to dev and to human_review), and archive as completed from todo too. dev back to todo and dev to testing pass without a reason, and both leave a line in the Approval log. --allow-skip without --reason is refused; with one the line names what was skipped.
- 2026-12-25: released with 0.4.0 and tried with the installed copy: design to dev is refused with exit 2, names the skipped columns and changes nothing; a legal move without a reason leaves a line in the Approval log; --allow-skip with a reason is logged with the columns it skipped.

## Approval log

- 2026-11-18T08:49:44+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T08:58:35+0100 — column → backburner. Back to the entry column of the shipped rule (rules/trdd-design-tasks.md: a new card starts in backburner). The card was minted straight into todo on 2026-11-18 with no design step; open point 7 of TRDD-2EE3BIQY decides the column of an issue card.
- 2026-12-11T14:21:19+0100 — column → approval. Taking up issue 50; card is inside the main agent's mandate.
- 2026-12-11T14:21:20+0100 — column → design. Approved under the mandate; design of the legal-transition table starts.
- 2026-12-11T14:42:29+0100 — column → blocked. blocked-by set: a card waiting on others sits in blocked (golden rule 83, TRDD-8SX41SOY).
- 2026-12-11T14:42:30+0100 — column → blocked. Waits for the transition table of TRDD-I4Y21VED (G82, G83).
- 2026-12-22T21:21:55+0100 — column → design. its three blockers are complete; next after this release, because refusing skipped columns changes every project that uses move. Cleared blocked-by (all blockers terminal).
- 2026-12-24T16:44:02+0100 — column → design_ai_review. The design on this card and on TRDD-I4Y21VED was reviewed on 2026-12-11; read again by the main agent before the code.
- 2026-12-24T16:44:04+0100 — column → todo. No open point in the design; design_human_review does not apply, min-approval-requirement is none.
- 2026-12-24T16:44:07+0100 — column → verify_assumptions. Taken up while release 0.3.0 is being published.
- 2026-12-24T16:44:09+0100 — column → plan. Checked: what fix, archive and set depends-on do with the column, that the rebuild script copies all of src, and that a move without a reason is not logged.
- 2026-12-24T16:44:11+0100 — column → dispatch. Plan: one module that reads the table, one gate called by advanceColumn and archiveTrdd, --allow-skip on move and archive, a log line for every move, the rules text, the tests.
- 2026-12-24T16:44:14+0100 — column → dev. By the main agent, in a clone, so that the release tree stays as it is.
- 2026-12-25T03:39:23+0100 — column → testing by main-agent@3-pillars-tasks-management. built and tested; waits for the release after 0.3.0 and the answer on issue 50.
- 2026-12-25T12:47:22+0100 — column → ai_review. released with 0.4.0.
- 2026-12-25T12:47:24+0100 — COMPLETE by main-agent@3-pillars-tasks-management. every box is met; released with 0.4.0 on 2026-12-25.
