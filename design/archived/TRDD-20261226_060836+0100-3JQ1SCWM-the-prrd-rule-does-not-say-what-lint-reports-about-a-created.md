---
trdd-id: 3JQ1SCWM
title: the PRRD rule does not say what lint reports about a created stamp in the future
column: complete
status: archived
created: 2026-12-26T06:08:36+0100
updated: 2026-12-26T16:24:23+0100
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
approval-datetime: 2026-12-26T06:08:36+0100
implementation-commits: [4974a9f5]
---

# the PRRD rule does not say what lint reports about a created stamp in the future

Reported on 2026-12-26 by the workers of the small fixes, seen by the main agent. rules/prrd-design-rules.md line 87 lists what lint checks on the stamps. Since TRDD-4V38JD1B lint also reports a created later than now, and set and edit write created into updated in that case. The rule also does not name the finding on a highest-rule-number that is too low (TRDD-YYIJ5MIF).

## Acceptance

- [x] the PRRD rule or its reference names both findings and the value that updated gets

## Approval log

- 2026-12-26T06:08:36+0100 — MANDATE issued by main-agent@3-pillars-tasks-management (min-approval-requirement: none). Pre-approved: issuer authority >= required approver. No approval request was sent.
- 2026-12-26T16:24:23+0100 — COMPLETE by main-agent@3-pillars-tasks-management. done in 4974a9f5; the tests of the rule texts pass. Skipped design, design_ai_review, todo, verify_assumptions, plan, dispatch, dev, testing, ai_review (--allow-skip).
