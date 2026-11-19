---
trdd-id: 8N5M0PQV
title: the index path gives every copy of a duplicate id the blocker refs of all its copies
column: complete
status: archived
created: 2026-11-19T20:48:01+0100
updated: 2026-11-19T21:13:51+0100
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
approval-datetime: 2026-11-19T20:48:01+0100
implementation-commits: [60e174c]
---

# the index path gives every copy of a duplicate id the blocker refs of all its copies

## Issue
Found 2026-11-19 by the TRDD-I9WKZKLN worker (report reports_dev/cheap-worker/i9wk/20261119_204418+0100-report.md, probe files blocked-probe.txt and blocked-probe-noindex.txt). On the INDEX path only, blocker edges are keyed by id: src/lib/pillar/index-open.ts:112 builds each card's blockerRefs as refsBySrc.get(r.id), so every copy of a duplicate id gets the union of all copies' blocker refs. Probe: an archived copy with blocked-by [] showed "blocked by OPEN0001" in show and in why; with --no-index, show printed no blocked-by line. The walk keeps per-file refs.
Not probed: whether next can rank an id differently on the two paths (a same-zone pair where only the losing copy has an open blocker). Also unprobed: roots (trddgrep.mjs:998-1000) may count a same-zone duplicate twice in "holds up N".

## Task
Key the index edges by file, not by id, so each copy carries only its own refs, the way the walk does. Then check next and roots on both paths with the same duplicate pairs.

## Acceptance
- [x] On a corpus with one id in two copies of different blocked-by, show, why and next give the same answer with and without --no-index, and a test pins it, failing on the code before the fix.

## Approval log

- 2026-11-19T20:48:01+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:57:35+0100 — column → todo by main-agent@3-pillars-tasks-management. plan in ## Plan; dispatched to fast-worker haiku high in worktree w-8N5M0PQV
- 2026-11-19T20:57:36+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. plan in ## Plan; dispatched to fast-worker haiku high in worktree w-8N5M0PQV
- 2026-11-19T20:57:36+0100 — column → plan by main-agent@3-pillars-tasks-management. plan in ## Plan; dispatched to fast-worker haiku high in worktree w-8N5M0PQV
- 2026-11-19T20:57:37+0100 — column → dispatch by main-agent@3-pillars-tasks-management. plan in ## Plan; dispatched to fast-worker haiku high in worktree w-8N5M0PQV
- 2026-11-19T20:57:38+0100 — column → dev by main-agent@3-pillars-tasks-management. plan in ## Plan; dispatched to fast-worker haiku high in worktree w-8N5M0PQV
- 2026-11-19T21:13:49+0100 — column → testing by main-agent@3-pillars-tasks-management. 60e174c; single test files pass; main session read the diff, the fail-before text and both reports
- 2026-11-19T21:13:49+0100 — column → ai_review by main-agent@3-pillars-tasks-management. 60e174c; single test files pass; main session read the diff, the fail-before text and both reports
- 2026-11-19T21:13:51+0100 — COMPLETE by main-agent@3-pillars-tasks-management. acceptance box 1 met by 60e174c.

## Plan (2026-11-19)

Main agent ~21:05, read src/lib/pillar/index-open.ts whole and the edges DDL (index-db.ts:165, index-build.ts:207): edges already stores the source document's path, so no schema change. 1. Test first in the worktree w-8N5M0PQV (branch wt/8N5M0PQV): a corpus with one id in tasks/ (blocked by an open card) and archived/ (blocked-by []), and a same-zone pair where only the losing copy has the open blocker; show, why and next must agree with and without --no-index; it must fail before the fix. 2. cardsFromIndex selects e.path and keys the refs by path (one TRDD record per file), so each copy carries only its own refs, as the walk does; WHY comment. 3. Probe roots on both paths with the same corpora and report; no edit of trddgrep.mjs (the SD945Q0A merge owns it). 4. Build in the worktree, run the new test and the index test files alone. Dispatched to fast-worker, haiku high.

## Results (2026-11-19)

- 60e174c: cardsFromIndex keys blocker refs by the edge's source path. Before the fix on main: why on the archived copy differed (index blocked by OPEN0001, walk READY) and next differed (index 1 READY row, walk 2); show did NOT differ in that run, so this card's Issue overstated show, and the new test's show assertion guards nothing that failed. roots (the unprobed question): before, index 'holds up 2' vs walk 1 on a same-zone duplicate; after, 1 and 1. tests/index-duplicate-blockers.test.mjs 0/2 before, 2/2 after; related files pass (reports_dev/fast-worker/8n5m-main/). src .ts is not linted (no eslint config matches it).
