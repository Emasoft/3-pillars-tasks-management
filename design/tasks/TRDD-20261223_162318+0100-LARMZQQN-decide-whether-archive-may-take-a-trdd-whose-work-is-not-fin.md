---
trdd-id: LARMZQQN
title: decide whether archive may take a TRDD whose work is not finished
column: backburner
status: tasked
created: 2026-12-23T16:23:18+0100
updated: 2026-12-23T16:25:29+0100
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

- The code quotes a ruling of the USER of 2026-09-24: an archived TRDD is photographed forever in the state it was when it was archived. The code adds that this is how a `failed` TRDD is archived. That it also covers a TRDD whose work is under way is the reading of a comment in the code, not a quoted word of the USER.
- The rule `trdd-design-tasks` lists the columns that may be archived: complete, completed, cancelled, superseded, published, live.
- None of the archived TRDDs of this project stands in an unfinished column: 248 complete, 11 cancelled, 7 superseded.
- To give up on a TRDD there is `move <id> cancelled`. It takes a reason but does not ask for one (run on 2026-12-23).

## Options

- A: archive refuses an unfinished TRDD and names `move <id> cancelled` or `move <id> superseded`. `failed` stays allowed. This is the proposal.
- B: it stays as it is, and the rule text says so.

## Acceptance

- [ ] the USER has chosen, in words quoted here
- [ ] tool, rule text and lint say the same, held by a test

## Approval log

- 2026-12-23T16:23:18+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
