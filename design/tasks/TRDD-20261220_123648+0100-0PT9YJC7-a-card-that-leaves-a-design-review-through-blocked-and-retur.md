---
trdd-id: 0PT9YJC7
title: a card that leaves a design review through blocked and returns to design gets no last-design-revision stamp
column: backburner
status: tasked
created: 2026-12-20T12:36:48+0100
updated: 2026-12-20T12:36:48+0100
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
approval-datetime: 2026-12-20T12:36:48+0100
---

# a card that leaves a design review through blocked and returns to design gets no last-design-revision stamp

Split off from TRDD-OBBPY6IC on 2026-12-20. Clause 3P-KAN-05 of the 3-pillars spec 4.0.0 says a return from design_ai_review or design_human_review to design MUST bump last-design-revision. OBBPY6IC made a direct move do it (commit 9241018). A card can go review, then blocked, then design, and nothing makes move return a blocked card to its review column first, so that route writes no stamp. Read from the card note of 2026-12-19, not run. Task: reproduce it on a scratch card, then decide whether move stamps on leaving blocked for design when pre-block-column was a design review. Acceptance: a test that fails before the fix.

## Approval log

- 2026-12-20T12:36:48+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
