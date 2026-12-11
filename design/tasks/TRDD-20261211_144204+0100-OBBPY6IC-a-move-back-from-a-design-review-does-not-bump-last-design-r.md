---
trdd-id: OBBPY6IC
title: a move back from a design review does not bump last-design-revision
column: backburner
status: tasked
created: 2026-12-11T14:42:04+0100
updated: 2026-12-11T14:42:04+0100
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
approval-datetime: 2026-12-11T14:42:04+0100
---

# a move back from a design review does not bump last-design-revision

Clause 3P-KAN-05 of the 3-pillars spec 4.0.0 says a return from design_ai_review or design_human_review to design MUST bump last-design-revision. A search of src on 2026-12-11 found that field only in the lint of trdd-doctor.ts, so move does not write it (found by search, not by running a move).

## Acceptance

- [ ] a move from either design review back to design bumps last-design-revision, held by a test

## Approval log

- 2026-12-11T14:42:04+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
