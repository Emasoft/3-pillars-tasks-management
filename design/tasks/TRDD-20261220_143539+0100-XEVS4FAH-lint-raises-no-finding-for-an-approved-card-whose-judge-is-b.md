---
trdd-id: XEVS4FAH
title: lint raises no finding for an approved card whose judge is below its migrated approval requirement
column: todo
status: tasked
created: 2026-12-20T14:35:39+0100
updated: 2026-12-20T14:35:40+0100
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
approval-datetime: 2026-12-20T14:35:39+0100
---

# lint raises no finding for an approved card whose judge is below its migrated approval requirement

Observed 2026-12-20 on scratch legacy cards while probing TRDD-GJDICB30 gap 3: a card with approval-tier 3 (migrated to min-approval-requirement user) and approved true with approval-judge main-agent@proj gave lint warnings APPROVAL-NO-TOKEN and META-MISSING only, no APPROVAL-INCONSISTENT. Not yet read in the lint code whether the rule judges the judge against the requirement at all, or only for cards in some zone or column; the scratch cards sat in tasks in column todo. Owed: read the rule, probe a card in a working column, decide whether it is a defect.

## Approval log

- 2026-12-20T14:35:39+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-20T14:35:40+0100 — column → todo by main-agent@3-pillars-tasks-management. observed lint gap to check.
