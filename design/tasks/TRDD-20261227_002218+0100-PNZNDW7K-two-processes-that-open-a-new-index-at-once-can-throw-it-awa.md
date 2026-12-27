---
trdd-id: PNZNDW7K
title: two processes that open a new index at once can throw it away and nobody hears of it
column: testing
status: tasked
created: 2026-12-27T00:22:18+0100
updated: 2026-12-27T13:42:25+0100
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
approval-datetime: 2026-12-27T00:22:18+0100
---

# two processes that open a new index at once can throw it away and nobody hears of it

Found by the review for TRDD-4RA6VW47 on 2026-12-27. READ in the code: migrate in src/lib/pillar/index-db.ts reads the version before it takes the write lock, so a second process can run a step that is done, fail with table already exists, record a heal and remove the index. The reviewer reports such a heal in three of three trials with a forced lock. The main agent could NOT bring it about on 0.5.0: two boards on a new index with its lock held for 2.5 s, 3.5 s and not at all gave no heal and no second index file. TRIED by the main agent: an orphan row in key_phrases, and index-verify says ok. READ: past heals are printed by no verb but index-verify --repair, and an unreadable list of them counts as empty. The index is a cache, so no card is lost.

## Acceptance

- [x] the version is read again inside the lock and a done step is passed over, held by a test with two processes
- [x] an orphan row in key_phrases is damage, held by a test
- [x] index-verify says when the index was last healed and why, and says so when the list cannot be read, held by a test

## Notes

Correction of the message of commit that brought these cards in and of the closing line of TRDD-4RA6VW47: they say that every finding was tried again before it got its card. For this card nothing had been tried by the main agent then. So the first box starts with a test that brings the fault about; when none can, the fix is still right by the code and the box says so.
2026-12-27, also here: recordHeal reads the list, adds and writes it without a lock, so of two processes that heal at once one entry can be lost. The clash of the two writers over one file name is fixed.

## Approval log

- 2026-12-27T00:22:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T13:19:11+0100 — column → testing by main-agent@3-pillars-tasks-management. built in 99da066c; waits for the full suite of the release. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev (--allow-skip).
