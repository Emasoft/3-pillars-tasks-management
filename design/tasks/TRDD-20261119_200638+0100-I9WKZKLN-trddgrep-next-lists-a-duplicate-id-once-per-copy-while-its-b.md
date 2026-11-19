---
trdd-id: I9WKZKLN
title: trddgrep next lists a duplicate id once per copy while its blocker check uses only the last copy
column: dev
status: tasked
created: 2026-11-19T20:06:38+0100
updated: 2026-11-19T20:37:16+0100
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
approval-datetime: 2026-11-19T20:06:38+0100
---

# trddgrep next lists a duplicate id once per copy while its blocker check uses only the last copy

## Issue
Measured 2026-11-19 on scratch corpora with dist/trddgrep.mjs (reports_dev/fast-worker/20261119_195352+0100-QWPRF6EA-research.md, Q2, corpus a1: one id with a tasks/ copy in todo and an archived/ copy in complete). `next` lists the tasks copy as a `todo` row ("unblocks 1"), while `why` and `show` print the archived copy as `complete`, and the card blocked by that id is READY. One id reads as todo and as complete in the same run. Source, by the research worker: `readyQueueFrom` lists every copy that passes the zone and column filter (src/lib/trdd-doctor.ts:1823-1824), while its blocker check `isDone` builds a Map over the inputs, so the last copy wins (src/lib/trdd-doctor.ts:1806-1810); the lookup by id is last-wins too (trddgrep.mjs:793/797). Within-corpus duplicate ids exist in real corpora (8 card ids on 2026-11-19, step-1 report of TRDD-QWPRF6EA).
## Task
Make `next` (and `blocked`, if it has the same split) show one row per id, built from the same copy the lookup and the blocker check use: the last in walk order (design/specs/kanbangrep/cross-corpus.md section 3). Test it with a tasks/archived pair and a same-zone pair. The kanbangrep parity card K60 (TRDD-XA6YE7IY) assumes this behaviour.
## Acceptance
- [ ] On a corpus where one id has two copies, `next` shows at most one row for it, from the copy that `show` prints, and a test pins it.

## Approval log

- 2026-11-19T20:06:38+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-11-19T20:13:09+0100 — column → todo by main-agent@3-pillars-tasks-management. prerequisite of K60 (TRDD-XA6YE7IY), per design/specs/kanbangrep/cross-corpus.md section 3
- 2026-11-19T20:37:06+0100 — column → verify_assumptions by main-agent@3-pillars-tasks-management. split measured on the card (QWPRF6EA research Q2); plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:37:09+0100 — column → plan by main-agent@3-pillars-tasks-management. split measured on the card (QWPRF6EA research Q2); plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:37:13+0100 — column → dispatch by main-agent@3-pillars-tasks-management. split measured on the card (QWPRF6EA research Q2); plan in ## Plan; dispatched to fast-worker haiku high in a worktree
- 2026-11-19T20:37:16+0100 — column → dev by main-agent@3-pillars-tasks-management. split measured on the card (QWPRF6EA research Q2); plan in ## Plan; dispatched to fast-worker haiku high in a worktree

## Plan (2026-11-19)

Main agent ~21:05: worker (haiku high) in worktree .claude/worktrees/w-I9WKZKLN on branch wt/I9WKZKLN. 1. New test file tests/next-duplicate-id.test.mjs: a tasks/archived pair and a same-zone pair of one id; next shows at most one row for the id, from the copy show prints; run first against the unbuilt dist (must fail); 2. in src/lib/trdd-doctor.ts readyQueueFrom keeps one entry per id, the last in walk order, the same copy isDone and the id lookup use; 3. check whether trddgrep blocked has the same split and report it (no edit of trddgrep.mjs: another worker owns it); 4. build, re-run the test file alone.
