---
trdd-id: 2VWB5W24
title: the shipped TRDD rule assigns design and plan to the main agent or an expert agent with a review by another expert
column: complete
status: archived
created: 2026-12-07T14:09:20+0100
updated: 2026-12-26T05:48:12+0100
current-owner: main-agent@3-pillars-tasks-management
created-by: main-agent@3-pillars-tasks-management
task-type: docs
min-approval-requirement: none
scope: project
project-id: 3-pillars-tasks-management
assignee: main-agent@3-pillars-tasks-management
mandate: true
mandated-by: none
approved: true
approval-judge: main-agent@3-pillars-tasks-management
approval-datetime: 2026-12-07T14:09:20+0100
implementation-commits: [ccc10f95]
---

# the shipped TRDD rule assigns design and plan to the main agent or an expert agent with a review by another expert

Derived from TRDD-I6XT3XZG (owner order 2026-12-07, verbatim there). rules/trdd-design-tasks.md gets the order as a step; rules/references/universal-kanban-3p300-columns.md changes design_ai_review (today: reviewed by the main agent) and plan (today: no review) to match. The expert drafts in design_dev and the main agent alone copies accepted text into the card body. Tests in tests/rules-text.test.mjs.

## Notes

- 2026-12-07: the shipped rule text must also carry G88.1, the Haiku research step before design and before plan, as an explicit instruction to the main agent.
- 2026-12-07: G85.2 became G85.3 (owner order quoted on TRDD-I6XT3XZG): the shipped rule text must carry the clause "If no expert agent specialized in the task is available, the main agent writes the design and the implementation plan itself."
- 2026-12-26: step 20 of the TRDD rule carries the golden rules on who writes and who reviews, with the fallback and the research step; the columns reference and both tables agree.

## Acceptance

- [x] the shipped rule and the columns reference carry the order of 2026-12-07 with G85 to G88, held by tests/rules-text.test.mjs

## Approval log

- 2026-12-07T14:09:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T05:48:12+0100 — COMPLETE by main-agent@3-pillars-tasks-management. built and checked by a second agent in a copy, diff read by the main agent, tests of the touched files pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
