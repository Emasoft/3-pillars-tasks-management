---
trdd-id: LARMZQQN
title: decide whether archive may take a TRDD whose work is not finished
column: backburner
status: tasked
created: 2026-12-23T16:23:18+0100
updated: 2026-12-23T16:36:38+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: spike
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: user
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-23T16:23:18+0100
---

# decide whether archive may take a TRDD whose work is not finished

## Question for the USER

May `trddgrep archive <id>` put away a TRDD that stands in `todo`, `dev`, `testing` or `blocked`?

Today it may. Run on 2026-12-23, one call at a time: a TRDD in each of these columns, with an open acceptance box and no reason given, was archived with exit code 0. It keeps its column, and lint calls it clean. An archived TRDD never changes again.

## What is known

- A comment in the code (`archiveTrdd` in `src/lib/trdd-store.ts`) quotes a ruling of the USER of 2026-09-24: an archived TRDD is "photographed forever in the state it was when it was archived". These words name no column, so they can be read as covering an unfinished one, which speaks for option B. The comment gives a `failed` TRDD as its example, and a second one says that archiving a blocked TRDD is giving up on it. A search of `design/` and `reports/` for the ruling itself found nothing.
- The rule `trdd-design-tasks` lists the columns that may be archived: complete, completed, cancelled, superseded, published, live.
- None of the archived TRDDs of this project stands in an unfinished column: 248 complete, 11 cancelled, 7 superseded.
- To give up on a TRDD there is `move <id> cancelled`. It takes a reason but does not ask for one (run on 2026-12-23).
- A finished TRDD in design/tasks (column complete, one box open) can be moved to cancelled as well, with exit code 0 (run on 2026-12-23). Whether a finished TRDD may still be cancelled belongs to the same decision.

## Options

- A: archive refuses an unfinished TRDD and names `move <id> cancelled` or `move <id> superseded`. `failed` stays allowed. This is the proposal.
- B: it stays as it is, and the rule text says so.

## Acceptance

- [ ] the USER has chosen, in words quoted here
- [ ] tool, rule text and lint say the same, held by a test

## Approval log

- 2026-12-23T16:23:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
