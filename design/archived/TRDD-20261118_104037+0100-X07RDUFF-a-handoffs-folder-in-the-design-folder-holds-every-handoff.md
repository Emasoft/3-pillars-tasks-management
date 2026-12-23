---
trdd-id: X07RDUFF
title: A handoffs folder in the design folder holds every handoff
column: complete
status: archived
created: 2026-11-18T10:40:37+0100
updated: 2026-12-04T21:13:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: feature
min-approval-requirement: none
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-11-18T10:40:37+0100
implementation-commits: [88d4236]
---

# A handoffs folder in the design folder holds every handoff

## Order

USER, 2026-11-18 (verbatim): "also add a new subfolder to the design folder: ./design/handoffs/ . All handoffs must go there. ask the mods-expert-developer agrnt to create a mod that enforce the saving of an handoff before every compacting in that folder."

This TRDD is the folder and its rule. The mod is a TRDD of its own, minted with this one.

## What the shipped text says today

`rules/trdd-design-tasks.md` step 1 names the folders of a design root: `proposals/ tasks/ archived/` plus `requirements/` and `specs/`. Its section "Does NOT apply to" sends session handoffs to `docs_dev/`. `design/requirements-drafts/` was added by TRDD-4CMN5E0B and is the precedent for a folder that holds files which are no TRDDs.

## Task

1. Name `handoffs/` in step 1 of the rule and in the reference, and replace the `docs_dev/` sentence: every handoff of a session is saved in `<design root>/handoffs/`.
2. Check with the tools, not by reading alone, that a file in `design/handoffs/` is not taken for a TRDD by `trddgrep` (board, lint, validate, index), as was checked for `design/requirements-drafts/`.
3. Open, default taken until the USER says otherwise: a handoff is a plain Markdown file with a dated name that points to the TRDDs in work by id; it copies no state out of them, because the STATE block of each TRDD is the record.
BUILT in 88d4236 (2026-11-18): step 1 of the rule and the section Location of the reference name `handoffs/` with the USER's sentence; `tests/handoffs-folder.test.mjs` (4 tests, the built tool on temporary corpora) shows that in a PROJECT design root the board, a search, lint, validate, show and `next` answer the same with and without a plain handoff and a TRDD-shaped file in `design/handoffs/`, on the walk path and on the index path. The rule sentence is limited to what those tests prove; the LOCAL and USER roots and the other verbs are a TRDD of their own, minted the same hour. Run by the main session: that test file alone, 4 pass; tests/rules-text.test.mjs alone, 8 pass; the diff and the test file read whole. Both acceptance boxes are ticked. POINT 3 OF THE TASK STAYS OPEN WITH THE USER and nothing of it is in the shipped text: whether a handoff is a plain dated Markdown file that points to TRDDs (the main session's default) or is itself a TRDD. This TRDD waits in human_review for that answer. The mod that saves a handoff there before a compaction is TRDD-0AL0B4Z0.

## Acceptance

- [x] The rule and the reference name `design/handoffs/` as the one home of handoffs.
- [x] A test shows that a Markdown file in `design/handoffs/` changes neither the board nor the lint or validate result.

## Approval log

- 2026-11-18T10:40:37+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-18T11:01:41+0100 — column → human_review by main-agent@3-pillars-tasks-management. Built in 88d4236 with both acceptance boxes ticked; the form of a handoff (point 3 of the task) waits for the USER's answer.
- 2026-12-04T21:13:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. owner-verified this turn: every acceptance box checked and the claim re-measured at HEAD.
