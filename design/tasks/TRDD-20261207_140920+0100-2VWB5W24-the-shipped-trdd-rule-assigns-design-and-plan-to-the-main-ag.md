---
trdd-id: 2VWB5W24
title: the shipped TRDD rule assigns design and plan to the main agent or an expert agent with a review by another expert
column: backburner
status: tasked
created: 2026-12-07T14:09:20+0100
updated: 2026-12-07T20:15:06+0100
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
---

# the shipped TRDD rule assigns design and plan to the main agent or an expert agent with a review by another expert

Derived from TRDD-I6XT3XZG (owner order 2026-12-07, verbatim there). rules/trdd-design-tasks.md gets the order as a step; rules/references/universal-kanban-3p300-columns.md changes design_ai_review (today: reviewed by the main agent) and plan (today: no review) to match. The expert drafts in design_dev and the main agent alone copies accepted text into the card body. Tests in tests/rules-text.test.mjs.

## Notes

- 2026-12-07: the shipped rule text must also carry G88.1, the Haiku research step before design and before plan, as an explicit instruction to the main agent.
- 2026-12-07: G85.2 became G85.3 (owner order quoted on TRDD-I6XT3XZG): the shipped rule text must carry the clause "If no expert agent specialized in the task is available, the main agent writes the design and the implementation plan itself."
## Approval log

- 2026-12-07T14:09:20+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
