---
trdd-id: PNZNDW7K
title: two processes that open a new index at once can throw it away and nobody hears of it
column: backburner
status: tasked
created: 2026-12-27T00:22:18+0100
updated: 2026-12-27T00:22:18+0100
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

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. migrate in src/lib/pillar/index-db.ts reads the version before it takes the write lock, so the second process runs a step that is done, fails with table already exists, records a heal and removes the index. The recorded heal came in the trials of the reviewer with a forced lock (three of three); the removal and the two points below are read in the code, not run. index-verify looks for orphan rows in records and edges only, not in key_phrases. Past heals are printed by no verb but index-verify --repair, and an unreadable list of them counts as empty. The index is a cache, so no card is lost.

## Acceptance

- [ ] the version is read again inside the lock and a done step is passed over, held by a test with two processes
- [ ] an orphan row in key_phrases is damage, held by a test
- [ ] index-verify says when the index was last healed and why, and says so when the list cannot be read, held by a test

## Approval log

- 2026-12-27T00:22:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
