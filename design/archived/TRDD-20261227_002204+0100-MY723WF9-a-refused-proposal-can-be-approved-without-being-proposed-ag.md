---
trdd-id: MY723WF9
title: a refused proposal can be approved without being proposed again
column: complete
status: archived
created: 2026-12-27T00:22:04+0100
updated: 2026-12-27T07:17:48+0100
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
approval-datetime: 2026-12-27T00:22:04+0100
---

# a refused proposal can be approved without being proposed again

Found by the review for TRDD-4RA6VW47 on 2026-12-27 and tried again by the main agent with release 0.5.0 in a scratch project. move <id> planned on a card with column refused writes approved true and moves it to tasks. The ruling of the USER of 2026-09-24 keeps a refused card in proposals, editable and to be proposed again.

## Design

- From refused the only way on is proposal; an approval of a refused card is refused and names that step. The Approval log keeps the refusal.

## Acceptance

- [x] refused to planned is refused with the step named, refused to proposal to planned works, held by a test

## Notes

2026-12-27: the order table (src/lib/column-order.ts and its json) still calls refused to planned legal; it is brought in line with this card, with its test.

## Approval log

- 2026-12-27T00:22:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-27T07:17:48+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in d9704ac1 and 313b3f1d, held by tests that pass; not in a release yet. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
