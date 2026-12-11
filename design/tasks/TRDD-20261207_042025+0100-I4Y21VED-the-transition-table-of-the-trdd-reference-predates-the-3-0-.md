---
trdd-id: I4Y21VED
title: The transition table of the TRDD reference predates the 3.0.0 columns
column: design_ai_review
status: tasked
created: 2026-12-07T04:20:25+0100
updated: 2026-12-11T14:54:22+0100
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
---

# The transition table of the TRDD reference predates the 3.0.0 columns

The table under Transitioning a TRDD between columns and the lifecycle paths in rules/references/trdd-design-tasks-full.md go from backburner to todo to design to dispatch. The order of the 22 columns in rules/universal-kanban.md puts approval, design and its two reviews before todo, and verify_assumptions and plan after it. The shipped rules contradict each other, and a session that asks for the legal moves gets the old ones. The Overseer session also asks for one machine-readable table of legal moves: from, to, who may. TRDD-KU91EW63 needs the same table to refuse a skipped column.

## Acceptance

- [ ] the reference and rules/universal-kanban.md name one order, and no text of the reference keeps the old one
- [ ] one machine-readable table of legal moves is shipped, or the reason not to is recorded here

## Design

- Written by the main agent on 2026-12-11 (G85.3: no expert for this subject). The advisor saw the outline. The main agent read the written text after commit de3561f, together with the turn review, and corrected the exit from failed, the missing-record rule and the citations (G86.3). Draft until the corpus replay is read.
- Source: 3-pillars spec 4.0.0 (ai-maestro checkout, spec file commit a40fdce19), clauses 3P-KAN-04, 05, 06, 07, 08, 09, 18, 20, 21. "Decision" marks an edge with no source.
- Form (decision): one JSON data file under rules/references/, imported by the tool, so the shipped table and the enforced table are the same file.
- Order: the lifecycle of 3P-KAN-04 from backburner to complete. After complete the path follows release-via: publish then published; or deploy, live, live_auditing; nothing when absent or none.
- Forward: legal only to the next required column of the path of the card.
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

## Corpus replay

- 2026-12-11. A worker replayed the column moves logged in 636 cards through these rules (script scripts_dev/p50-replay.mjs, gitignored; its report is under reports_dev/). Frontmatter values are those of today, not of the time of each move.
- 92 of 484 logged hops are refused. 52 end in complete (from dev 28, todo 16, testing 7, verify_assumptions 1), 13 are todo to dev, 7 are design to todo, 7 leave blocked past the column the replay could reconstruct, 13 are other forward skips.
- The 92 is an upper bound: a move made with no log line, followed by a logged one, counts as a skip. No refused hop was checked against git history.
- By the pair list, no refusal looks like a missing legal edge (judgement of the main agent; the cards behind the pairs were not read).
- The report also assumes a first move from backburner on each card and finds 204 of 270 skipping. No log holds those moves, so that figure is not evidence about moves.
- Today 18 cards are in blocked, each with a pre-block-column, and none is in failed. The missing-record rule therefore strands no card of this corpus.
- Result: the table stays as designed. About one logged move in five would have needed the override.

## Approval log

- 2026-12-07T04:20:25+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-11T14:42:18+0100 — column → design. Design of the transition table starts; TRDD-KU91EW63 waits on it.
- 2026-12-11T14:54:22+0100 — column → design_ai_review. Design written, corpus replay read; review starts.
