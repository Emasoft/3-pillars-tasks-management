---
trdd-id: SYYDLBGN
title: a superseded blocker is stale for lint but still holds for move
column: complete
status: archived
created: 2026-12-07T13:51:56+0100
updated: 2026-12-26T09:17:31+0100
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
approval-datetime: 2026-12-07T13:51:56+0100
implementation-commits: [cc66ec1e]
---

# a superseded blocker is stale for lint but still holds for move

Found 2026-12-07 by the main agent while designing TRDD-UALRVLPL. The graph rule danglingBlocker (src/lib/trdd-graph.ts) treats a blocker in any TERMINAL_DONE column as stale, superseded included. The leave-blocked gate of advanceColumn and the doctor rule BLOCKER-RELEASED use SHIPPED, which excludes superseded (src/lib/trdd-vocabulary.ts: a superseded dependency was never satisfied). So a card blocked by a superseded card gets a lint error, and move refuses to let it leave blocked. One set must win; the owner of the vocabulary decides which, then the other callers follow.

## Acceptance

- [x] the graph and the leave gate of move agree on a superseded blocker, held by tests/blocked-by-done-refusal.test.mjs

## Notes

- 2026-12-26: the same change as TRDD-KTCVXKEP.

## Approval log

- 2026-12-07T13:51:56+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T09:17:31+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
